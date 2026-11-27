import { createHash } from "node:crypto";
import { after, type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /go/[productId]?a=[articleId]
 * บันทึก ClickLog แล้ว 302 ไปยัง affiliateUrl
 * - การเขียน log ทำใน after() เพื่อไม่ให้ผู้ใช้ต้องรอ DB write
 * - robots.ts ใส่ Disallow: /go/ และลิงก์ในหน้าเว็บควรมี rel="sponsored nofollow"
 */
export const dynamic = "force-dynamic";

const INT32_MAX = 2_147_483_647;
const BOT_UA_PATTERN = /bot|crawler|spider|preview|facebookexternalhit|headless/i;

function parsePositiveInt(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,10}$/.test(value)) return null;
  const n = Number(value);
  return n > 0 && n <= INT32_MAX ? n : null;
}

function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  const salt = process.env.CLICK_IP_SALT ?? "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> },
): Promise<NextResponse> {
  const { productId: rawProductId } = await params;
  const productId = parsePositiveInt(rawProductId);
  const fallback = new URL("/shopping", request.url);

  if (productId === null) return NextResponse.redirect(fallback, 302);

  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    select: { id: true, affiliateUrl: true },
  });

  if (!product) return NextResponse.redirect(fallback, 302);

  const articleId = parsePositiveInt(request.nextUrl.searchParams.get("a"));
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");

  const log = {
    productId: product.id,
    articleId,
    ipHash: hashIp(ip),
    userAgent: request.headers.get("user-agent")?.slice(0, 512) ?? null,
    referer: request.headers.get("referer")?.slice(0, 1024) ?? null,
    country: request.headers.get("x-vercel-ip-country")?.slice(0, 2) ?? null,
  };

  const response = NextResponse.redirect(product.affiliateUrl, 302);
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Referrer-Policy", "no-referrer-when-downgrade");

  // bot / link-preview ยัง redirect ตามปกติ แต่ไม่นับเป็นคลิก
  if (log.userAgent === null || BOT_UA_PATTERN.test(log.userAgent)) return response;

  after(async () => {
    try {
      // articleId อาจถูกปลอม/ถูกลบไปแล้ว → ตรวจก่อนเพื่อไม่ให้ FK พัง
      const articleExists =
        log.articleId !== null &&
        (await prisma.article.count({ where: { id: log.articleId } })) > 0;

      await prisma.$transaction([
        prisma.clickLog.create({
          data: { ...log, articleId: articleExists ? log.articleId : null },
        }),
        prisma.product.update({
          where: { id: log.productId },
          data: { clickCount: { increment: 1 } },
        }),
      ]);
    } catch (error) {
      console.error("[click-tracking] failed to log click", error);
    }
  });

  return response;
}
