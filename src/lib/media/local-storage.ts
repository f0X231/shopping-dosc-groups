import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import type { StorageDriver } from "./storage";

/**
 * โฟลเดอร์เก็บไฟล์อัปโหลด (ค่าเริ่มต้น ./uploads — อยู่ใน .gitignore)
 * ไม่ใช้ public/ เพราะ `next start` เสิร์ฟเฉพาะไฟล์ใน public/ ที่มีอยู่ตอน build
 * ไฟล์ที่อัปโหลดทีหลังจึงเสิร์ฟผ่าน route src/app/uploads/[...path]/route.ts แทน
 */
export function uploadRoot(): string {
  // turbopackIgnore: path มาจาก env ตอน runtime — ไม่ต้องให้ bundler trace ไฟล์ในโฟลเดอร์นี้
  return resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR ?? "uploads");
}

/** แปลง key → path จริง และยืนยันว่าอยู่ใต้ uploadRoot (กัน path traversal) */
export function resolveUploadPath(key: string): string | null {
  const root = uploadRoot();
  const full = resolve(/*turbopackIgnore: true*/ join(root, key));
  return full.startsWith(root + sep) ? full : null;
}

export class LocalStorage implements StorageDriver {
  readonly name = "local";

  async put(key: string, data: Buffer): Promise<{ url: string }> {
    const path = resolveUploadPath(key);
    if (!path) throw new Error("invalid media key");
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data, { flag: "wx" }); // wx = ไม่เขียนทับไฟล์เดิม
    return { url: `/uploads/${key}` };
  }
}

export async function readLocalUpload(key: string): Promise<Buffer | null> {
  const path = resolveUploadPath(key);
  if (!path) return null;
  try {
    return await readFile(path);
  } catch {
    return null;
  }
}
