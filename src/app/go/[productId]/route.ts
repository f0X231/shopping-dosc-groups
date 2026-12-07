import { createHash } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { appendAffiliateSubId } from "@/lib/conversions/sub-id";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, CATALOG_PATH } from "@/lib/seo";
import { isHttpUrl } from "@/lib/validations/common";

/**
 * GET /go/[productId]?a=[articleId]&offer=[offerId]
 * บันทึก ClickLog แล้ว 302 ไปยัง affiliateUrl ของร้านที่เลือก พร้อมแนบ Sub-ID "c{clickLogId}-a{articleId}"
 * - offer ระบุมา → ต้องเป็น offer ของสินค้านี้และยังเปิดอยู่ ไม่งั้นใช้ร้านที่ถูกที่สุด
 * - ไม่ระบุ offer → ร้านที่ถูกที่สุด ณ ตอนคลิก
 * - redirect ได้เฉพาะ URL จาก DB เท่านั้น (ไม่มี open redirect)
 * - ClickLog ถูกสร้าง "ก่อน" redirect (Phase 8) เพื่อให้ได้ id ไปใส่ใน Sub-ID — Marketplace ส่ง Sub-ID
 *   กลับมาในรายงาน Conversion แล้ว ingestConversions() ใช้ผูกออเดอร์กับคลิก/บทความ/สินค้า
 * - bot / การ log ล้มเหลว → redirect ไปลิงก์เดิมโดยไม่มี Sub-ID (ห้ามทำให้ผู้ใช้ไปร้านไม่ได้)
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
  // ห้ามใช้ request.url: บน standalone server host ของ request.url = host ที่ bind (http://0.0.0.0:PORT)
  // ไม่ใช่โดเมนจริง (Next แปลง Location แบบ relative เป็น absolute ด้วย host เดียวกัน) → ใช้ NEXT_PUBLIC_SITE_URL
  const fallback = absoluteUrl(CATALOG_PATH);

  if (productId === null) return redirectTo(fallback);

  const requestedOfferId = parsePositiveInt(request.nextUrl.searchParams.get("offer"));
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    select: {
      id: true,
      offers: {
        where: { isActive: true },
        orderBy: [{ price: "asc" }, { id: "asc" }],
        select: { id: true, affiliateUrl: true, platform: true },
      },
    },
  });

  const offer = product?.offers.find((o) => o.id === requestedOfferId) ?? product?.offers[0];
  if (!product || !offer) return redirectTo(fallback);
  // ป้องกันชั้นที่ 2: CMS บังคับ https ตอนบันทึกแล้ว แต่ข้อมูลที่แก้ตรงใน DB อาจเป็น javascript:/data: ฯลฯ
  if (!isHttpUrl(offer.affiliateUrl)) {
    console.error(`[click-tracking] offer ${offer.id} has a non-http(s) affiliateUrl — refusing to redirect`);
    return redirectTo(fallback);
  }

  const userAgent = request.headers.get("user-agent")?.slice(0, 512) ?? null;
  // bot / link-preview ยัง redirect ตามปกติ แต่ไม่นับเป็นคลิก (และไม่มี Sub-ID)
  if (userAgent === null || BOT_UA_PATTERN.test(userAgent)) return redirectTo(offer.affiliateUrl);

  const requestedArticleId = parsePositiveInt(request.nextUrl.searchParams.get("a"));
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");

  let clickLogId: bigint | null = null;
  let articleId: number | null = null;
  try {
    // articleId อาจถูกปลอม/ถูกลบไปแล้ว → ตรวจก่อนเพื่อไม่ให้ FK พัง
    articleId =
      requestedArticleId !== null && (await prisma.article.count({ where: { id: requestedArticleId } })) > 0
        ? requestedArticleId
        : null;

    const [clickLog] = await prisma.$transaction([
      prisma.clickLog.create({
        data: {
          productId: product.id,
          offerId: offer.id,
          articleId,
          ipHash: hashIp(ip),
          userAgent,
          referer: request.headers.get("referer")?.slice(0, 1024) ?? null,
          country: request.headers.get("x-vercel-ip-country")?.slice(0, 2) ?? null,
        },
        select: { id: true },
      }),
      prisma.product.update({ where: { id: product.id }, data: { clickCount: { increment: 1 } } }),
    ]);
    clickLogId = clickLog.id;
  } catch (error) {
    console.error("[click-tracking] failed to log click", error);
  }

  return redirectTo(appendAffiliateSubId(offer.affiliateUrl, offer.platform, clickLogId, articleId));
}

/** 302 ไปยัง URL เต็ม (ร้านค้า หรือหน้าเว็บเรา) */
function redirectTo(url: string): NextResponse {
  const response = new NextResponse(null, { status: 302, headers: { Location: url } });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
