import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CATEGORIES } from "@/lib/constants/categories";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { getCustomerPreferences } from "@/lib/queries/customer";
import { createRateLimiter } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** 1 ครั้ง / 30 วินาที / ลูกค้า (client ส่งทุก 60 วินาทีอยู่แล้ว — ชั้นนี้กันยิงถี่) */
const limiter = createRateLimiter({ max: 1, windowMs: 30_000 });
const MAX_BODY_BYTES = 16 * 1024;
const CATEGORY_SLUGS = new Set<string>(CATEGORIES.map((c) => c.slug));
const NO_STORE = { "Cache-Control": "private, no-store" };

const bodySchema = z.object({
  /** คะแนนที่เพิ่มขึ้นตั้งแต่ sync ครั้งก่อน (delta) ต่อหมวด */
  categories: z
    .record(z.string(), z.number().int().min(1).max(500))
    .refine((r) => Object.keys(r).length <= CATEGORY_SLUGS.size, "หมวดหมู่มากเกินไป")
    .default({}),
  /** สินค้าที่บันทึกไว้ตอนยังไม่ login (merge เข้าบัญชี) */
  wishlistAdd: z.array(z.number().int().positive().max(2_147_483_647)).max(200).default([]),
});

/** GET — Cold-start hydration: ดึงความสนใจ / wishlist / แท็กที่ติดตาม จาก DB */
export async function GET(): Promise<NextResponse> {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401, headers: NO_STORE });
  return NextResponse.json(await getCustomerPreferences(customer.id), { headers: NO_STORE });
}

/** POST — Batch sync: บวกคะแนนความสนใจ + merge wishlist (ใน transaction เดียว) */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401, headers: NO_STORE });

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ error: "ไม่อนุญาต" }, { status: 403, headers: NO_STORE });
  }

  const key = `customer:${customer.id}`;
  if (!limiter.consume(key)) {
    return NextResponse.json(
      { error: "ส่งข้อมูลถี่เกินไป" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limiter.retryAfter(key)) } },
    );
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return NextResponse.json({ error: "ข้อมูลใหญ่เกินไป" }, { status: 413, headers: NO_STORE });
  let json: unknown;
  try {
    json = JSON.parse(text || "{}");
  } catch {
    return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400, headers: NO_STORE });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "รูปแบบข้อมูลไม่ถูกต้อง" }, { status: 400, headers: NO_STORE });

  const deltas = Object.entries(parsed.data.categories).filter(([slug]) => CATEGORY_SLUGS.has(slug));
  const [categories, products] = await Promise.all([
    deltas.length > 0
      ? prisma.category.findMany({ where: { slug: { in: deltas.map(([s]) => s) } }, select: { id: true, slug: true } })
      : Promise.resolve([]),
    parsed.data.wishlistAdd.length > 0
      ? prisma.product.findMany({ where: { id: { in: parsed.data.wishlistAdd } }, select: { id: true } })
      : Promise.resolve([]),
  ]);
  const idBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  await prisma.$transaction([
    ...deltas.flatMap(([slug, delta]) => {
      const categoryId = idBySlug.get(slug);
      if (!categoryId) return [];
      return [
        prisma.customerInterest.upsert({
          where: { customerId_categoryId: { customerId: customer.id, categoryId } },
          create: { customerId: customer.id, categoryId, score: delta },
          update: { score: { increment: delta } },
        }),
      ];
    }),
    // skipDuplicates = ไม่สร้างแถวซ้ำแม้ส่งมาซ้ำ
    ...(products.length > 0
      ? [prisma.customerWishlist.createMany({ data: products.map((p) => ({ customerId: customer.id, productId: p.id })), skipDuplicates: true })]
      : []),
  ]);

  return NextResponse.json({ ok: true, categories: deltas.length, wishlistAdded: products.length }, { headers: NO_STORE });
}
