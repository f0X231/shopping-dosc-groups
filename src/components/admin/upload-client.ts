"use client";

export type UploadPurpose = "content" | "cover" | "product" | "logo" | "banner";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif";

export interface UploadedImage {
  url: string;
  width: number;
  height: number;
}

/**
 * อัปโหลดรูปไป /api/admin/upload — ใช้ XMLHttpRequest เพื่อรายงาน % ความคืบหน้า
 * (fetch ยังไม่รองรับ upload progress)
 */
export function uploadImage(
  file: File,
  purpose: UploadPurpose,
  onProgress?: (percent: number) => void,
): Promise<UploadedImage> {
  if (file.size > MAX_UPLOAD_BYTES) return Promise.reject(new Error("ไฟล์ใหญ่เกิน 5MB"));
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("กรุณาเลือกไฟล์รูปภาพ"));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const body: unknown = xhr.response;
      if (xhr.status === 201 && typeof body === "object" && body !== null && "url" in body) {
        resolve(body as UploadedImage);
        return;
      }
      const message =
        typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
          ? body.error
          : xhr.status === 401
            ? "หมดเวลาเข้าสู่ระบบ กรุณา login ใหม่"
            : xhr.status === 413
              ? "ไฟล์ใหญ่เกินที่เซิร์ฟเวอร์รับได้ — ลดขนาดรูปแล้วลองใหม่" // host ตัดก่อนถึง route (เช่น Vercel 4.5MB)
              : "อัปโหลดไม่สำเร็จ";
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("เชื่อมต่อไม่ได้ กรุณาลองใหม่"));

    const form = new FormData();
    form.append("file", file);
    form.append("purpose", purpose);
    xhr.send(form);
  });
}
