// npm run start — รัน production server แบบ standalone (ใช้ RAM น้อยกว่า `next start`)
// 1) โหลด .env* จาก root ของโปรเจกต์ (ค่าที่ตั้งใน environment จริงมาก่อนเสมอ — loadEnvFile ไม่เขียนทับ)
// 2) แปลง UPLOAD_DIR เป็น absolute path: server.js ของ standalone chdir ไปที่ .next/standalone
//    ถ้าปล่อยเป็น relative ("uploads") ไฟล์จะไปอยู่ใน .next/standalone/uploads และหายทุกครั้งที่ build ใหม่
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
process.env.NODE_ENV = "production";
// Auth.js (ลูกค้า): route handler ของ standalone เห็น request.url เป็น host ที่ bind (http://0.0.0.0:PORT)
// → callback ของ Google / redirect หลัง login จะผิดโดเมน ถ้าไม่ระบุ AUTH_URL — ใช้โดเมนจริงของเว็บเป็นค่าเริ่มต้น
if (!process.env.AUTH_URL && process.env.NEXT_PUBLIC_SITE_URL) process.env.AUTH_URL = process.env.NEXT_PUBLIC_SITE_URL;
process.env.UPLOAD_DIR = resolve(root, process.env.UPLOAD_DIR || "uploads");

const server = resolve(root, ".next/standalone/server.js");
if (!existsSync(server)) {
  console.error("ไม่พบ .next/standalone/server.js — รัน `npm run build` ก่อน");
  process.exit(1);
}
await import(pathToFileURL(server).href);
