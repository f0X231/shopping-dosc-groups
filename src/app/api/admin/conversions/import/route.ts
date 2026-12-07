import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { MAX_CSV_BYTES } from "@/lib/conversions/csv";
import { importConversionCsv } from "@/lib/conversions/import-csv";
import type { ImportResponse } from "@/lib/conversions/types";
import { can } from "@/lib/permissions";
import { revalidateConversions } from "@/lib/revalidate";
import { importPlatformSchema } from "@/lib/validations/conversion";

export const dynamic = "force-dynamic";

function fail(error: string, status: number): NextResponse<ImportResponse> {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * POST /api/admin/conversions/import (multipart/form-data: file, platform)
 * นำเข้ารายงาน Conversion (.csv) จาก Shopee / Lazada / TikTok Shop — ADMIN, EDITOR
 * ใช้ route handler (ไม่ใช่ Server Action) เพราะไฟล์ใหญ่ได้ถึง 5MB และตรวจขนาดได้ก่อนอ่าน body
 */
export async function POST(request: NextRequest): Promise<NextResponse<ImportResponse>> {
  const user = await getCurrentUser();
  if (!user) return fail("กรุณาเข้าสู่ระบบ", 401);
  if (!can(user.role, "manageConversions")) return fail("คุณไม่มีสิทธิ์นำเข้ายอดขาย", 403);

  // กัน CSRF: ต้องมาจากโดเมนเดียวกัน
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return fail("ไม่อนุญาต", 403);

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_CSV_BYTES + 64 * 1024) return fail("ไฟล์ใหญ่เกิน 5MB", 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("รูปแบบข้อมูลไม่ถูกต้อง", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("กรุณาเลือกไฟล์ .csv", 400);
  if (file.size === 0) return fail("ไฟล์ว่างเปล่า", 400);
  if (file.size > MAX_CSV_BYTES) return fail("ไฟล์ใหญ่เกิน 5MB", 413);
  if (!/\.csv$/i.test(file.name) && !/csv|text\/plain/i.test(file.type)) return fail("รองรับเฉพาะไฟล์ .csv", 415);

  const platform = importPlatformSchema.safeParse(form.get("platform"));
  if (!platform.success) return fail("กรุณาเลือกแพลตฟอร์ม", 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return fail("ไฟล์ต้องเป็น UTF-8 (ใน Excel เลือก Save As → CSV UTF-8)", 415);
  }

  try {
    const result = await importConversionCsv(text, platform.data);
    if (!result.ok) return fail(result.error, 422);
    revalidateConversions();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[conversion-import] failed", error);
    return fail("นำเข้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", 500);
  }
}
