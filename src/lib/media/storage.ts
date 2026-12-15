import "server-only";
import { randomUUID } from "node:crypto";
import { LocalStorage } from "./local-storage";
import { S3Storage } from "./s3-storage";

/**
 * ที่เก็บไฟล์ — เลือกด้วย STORAGE_DRIVER ใน .env
 *   local (ค่าเริ่มต้น) → ไฟล์ในเครื่อง (UPLOAD_DIR) เสิร์ฟผ่าน /uploads/[...path]
 *   s3                 → S3-Compatible: Supabase Storage / Cloudflare R2 / AWS S3 (ดู s3-storage.ts)
 */
export interface StorageDriver {
  readonly name: string;
  /** เก็บไฟล์แล้วคืน URL ที่ใช้ใน <Image src> ได้ */
  put(key: string, data: Buffer, contentType: string): Promise<{ url: string }>;
}

let driver: StorageDriver | null = null;

export function getStorage(): StorageDriver {
  if (driver) return driver;
  const name = (process.env.STORAGE_DRIVER ?? "local").toLowerCase();
  if (name === "local") driver = new LocalStorage();
  else if (name === "s3" || name === "r2") driver = new S3Storage();
  else throw new Error(`STORAGE_DRIVER ไม่รองรับ: ${name} (ใช้ได้: local, s3)`);
  return driver;
}

/** key รูปแบบ YYYY/MM/<uuid>.webp */
export function createMediaKey(extension: "webp"): string {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${yyyy}/${mm}/${randomUUID()}.${extension}`;
}

/** key ที่ระบบสร้างเท่านั้น — ใช้ตรวจ path ก่อนอ่านไฟล์ (กัน path traversal) */
export const MEDIA_KEY_PATTERN = /^\d{4}\/\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
