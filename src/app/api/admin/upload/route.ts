import { type NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { detectImageKind, isUploadPurpose, MAX_UPLOAD_BYTES, processImage, type ProcessedImage } from "@/lib/media/image";
import { createMediaKey, getStorage } from "@/lib/media/storage";
import { can } from "@/lib/permissions";
import { isSameOriginRequest } from "@/lib/request-origin";

export const dynamic = "force-dynamic";

export interface UploadResponse {
  url: string;
  width: number;
  height: number;
}

function error(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/**
 * POST /api/admin/upload (multipart/form-data: file, purpose?)
 * ตรวจ session + role → ขนาด ≤ 5MB → magic bytes → sharp แปลงเป็น WebP → เก็บผ่าน StorageDriver
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return error("กรุณาเข้าสู่ระบบ", 401);
  if (!can(user.role, "uploadMedia")) return error("คุณไม่มีสิทธิ์อัปโหลดไฟล์", 403);

  // กัน CSRF: ต้องมาจากโดเมนเดียวกัน (cookie เป็น SameSite=lax อยู่แล้ว — ชั้นนี้กันซ้ำ)
  if (!isSameOriginRequest(request)) return error("ไม่อนุญาต", 403);

  // ตัดทิ้งเร็วก่อนอ่าน body ถ้าใหญ่เกิน (เผื่อ overhead ของ multipart 64KB)
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_UPLOAD_BYTES + 64 * 1024) return error("ไฟล์ใหญ่เกิน 5MB", 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("รูปแบบข้อมูลไม่ถูกต้อง", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return error("ไม่พบไฟล์", 400);
  if (file.size === 0) return error("ไฟล์ว่างเปล่า", 400);
  if (file.size > MAX_UPLOAD_BYTES) return error("ไฟล์ใหญ่เกิน 5MB", 413);

  const purposeValue = form.get("purpose");
  const purpose = isUploadPurpose(purposeValue) ? purposeValue : "content";

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!detectImageKind(buffer)) return error("รองรับเฉพาะไฟล์ JPEG, PNG, WebP, GIF หรือ AVIF", 415);

  let image: ProcessedImage;
  try {
    image = await processImage(buffer, purpose);
  } catch (e) {
    console.error("[upload] image processing failed", e);
    return error("ประมวลผลรูปไม่สำเร็จ — ไฟล์อาจเสียหายหรือใหญ่เกินไป", 422);
  }

  try {
    const { url } = await getStorage().put(createMediaKey("webp"), image.data, "image/webp");
    const body: UploadResponse = { url, width: image.width, height: image.height };
    return NextResponse.json(body, { status: 201 });
  } catch (e) {
    // config ไม่ครบ / key ผิด / storage ล่ม — รายละเอียดอยู่ใน log ของ server เท่านั้น
    console.error("[upload] storage failed", e);
    return error("บันทึกรูปไปยังที่เก็บไฟล์ไม่สำเร็จ — กรุณาลองใหม่ หรือแจ้งผู้ดูแลระบบ", 502);
  }
}
