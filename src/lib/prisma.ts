import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const LOCAL_HOSTS = new Set(["", "localhost", "127.0.0.1", "[::1]"]);

/**
 * อ่านและตรวจ DATABASE_URL — ไม่มีค่า fallback โดยตั้งใจ (ห้ามใส่ค่าของ URL ใน error: มีรหัสผ่าน)
 * - ค่าผิดรูปแบบ (เช่น วางเครื่องหมายคำพูดหรือคำสั่ง psql ติดมา) pg จะไปต่อที่ host ชื่อ "base" → หยุดที่นี่แทน
 * - บน Vercel ไม่มี PostgreSQL ในเครื่อง → localhost = ตั้งค่า env ผิดแน่นอน
 */
function readDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) throw new Error("Missing environment variable: DATABASE_URL");

  const url = URL.canParse(raw) ? new URL(raw) : null;
  if (!url || !["postgresql:", "postgres:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL ไม่ถูกต้อง — ต้องขึ้นต้นด้วย postgresql:// (ไม่มีเครื่องหมายคำพูดหรือคำสั่ง psql ติดมา)");
  }
  if (process.env.VERCEL && LOCAL_HOSTS.has(url.hostname) && !url.searchParams.has("host")) {
    throw new Error(
      `DATABASE_URL บน Vercel (${process.env.VERCEL_ENV ?? "unknown"}) ชี้ไปที่เครื่อง local — ` +
        "แก้เป็น connection string ของ Neon ใน Settings → Environment Variables ให้ตรง environment นี้ แล้ว Redeploy",
    );
  }

  // pg 8 ถือว่า sslmode=require (ค่าที่ Neon ให้มา) เท่ากับ verify-full แต่ pg 9 จะเลิกตรวจ certificate
  // → ระบุ verify-full ให้ชัด: ตรวจ certificate เสมอ และไม่มี warning ใน log
  if (url.searchParams.has("uselibpqcompat")) return raw;
  return raw.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: readDatabaseUrl() }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// กันไม่ให้ hot-reload ใน dev สร้าง connection pool ซ้ำ
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
