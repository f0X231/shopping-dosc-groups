import { createHash, timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { ingestConversions } from "@/lib/conversions/ingest";
import { revalidateConversions } from "@/lib/revalidate";
import { parseWebhookPayload } from "@/lib/validations/conversion";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 1024 * 1024;

/**
 * POST /api/webhooks/conversion — รับออเดอร์แบบ real-time (Postback จาก Marketplace / ตัวกลาง / ระบบของเรา)
 *
 * Header: x-webhook-secret: <CONVERSION_WEBHOOK_SECRET>
 * Body (JSON): ออเดอร์เดียว, array หรือ { "conversions": [...] } สูงสุด 500 รายการ
 *   { "platform": "SHOPEE", "orderId": "2512070001", "subId": "c1523-a1000004",
 *     "orderAmount": 1290, "commission": 77.4, "status": "completed",
 *     "orderedAt": "2026-12-07T10:15:00+07:00", "settledAt": "2026-12-20T00:00:00+07:00" }
 *
 * upsert ตาม [platform, orderId] — ส่งซ้ำได้ (idempotent), PENDING → APPROVED อัปเดตสถานะ/ยอดล่าสุด
 * ตอบ 200 แม้บางรายการผิด (ดู errors) เพื่อไม่ให้ผู้ส่ง retry ทั้ง batch; ผิดทุกรายการ → 422
 */
function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** เทียบ secret แบบ constant-time (hash ก่อนเพื่อให้ความยาวเท่ากันเสมอ) */
function secretMatches(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const secret = process.env.CONVERSION_WEBHOOK_SECRET;
  if (!secret || secret.length < 16) {
    console.error("[conversion-webhook] CONVERSION_WEBHOOK_SECRET is not set (or shorter than 16 chars)");
    return json({ ok: false, error: "webhook is not configured" }, 503);
  }
  if (!secretMatches(request.headers.get("x-webhook-secret"), secret)) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) return json({ ok: false, error: "payload too large" }, 413);

  let body: unknown;
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) return json({ ok: false, error: "payload too large" }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "invalid JSON" }, 400);
  }

  const parsed = parseWebhookPayload(body);
  if (!parsed) return json({ ok: false, error: "body must be an order object, an array, or { conversions: [...] } (1-500 items)" }, 400);
  if (parsed.records.length === 0) return json({ ok: false, error: "no valid conversions", errors: parsed.errors }, 422);

  try {
    const result = await ingestConversions(parsed.records);
    revalidateConversions();
    return json({ ok: true, ...result, errors: parsed.errors }, 200);
  } catch (error) {
    console.error("[conversion-webhook] failed to ingest", error);
    return json({ ok: false, error: "internal error" }, 500);
  }
}
