/**
 * Session cookie ของทีมงาน — JWE (เข้ารหัส A256GCM ด้วย jose) เก็บ userId + role
 * ไม่มี "server-only" เพราะ src/proxy.ts ต้อง import ไปตรวจ token ด้วย
 *
 * หมายเหตุ: role ใน cookie ใช้แค่กรองหยาบใน proxy — การตัดสินสิทธิ์จริงอ่าน role/isActive
 * จาก DB ทุก request (src/lib/auth.ts) เพื่อให้การระงับบัญชี/เปลี่ยน role มีผลทันที
 */
import { EncryptJWT, jwtDecrypt } from "jose";
import type { Role } from "@/generated/prisma/enums";

export const ADMIN_SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 วัน

const ISSUER = "shopping-dosc-groups";
const AUDIENCE = "cms";
const MIN_SECRET_LENGTH = 32;
const ROLES: readonly string[] = ["ADMIN", "EDITOR", "WRITER"];

export interface SessionPayload {
  userId: number;
  role: Role;
}

let cachedKey: { secret: string; key: Uint8Array } | null = null;

/** SESSION_SECRET → key 256 บิต (SHA-256) สำหรับ A256GCM */
async function secretKey(): Promise<Uint8Array | null> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  if (cachedKey?.secret === secret) return cachedKey.key;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  cachedKey = { secret, key: new Uint8Array(digest) };
  return cachedKey.key;
}

export function isSessionConfigured(): boolean {
  const secret = process.env.SESSION_SECRET;
  return Boolean(secret && secret.length >= MIN_SECRET_LENGTH);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  const key = await secretKey();
  if (!key) throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  return new EncryptJWT({ role: payload.role })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setSubject(String(payload.userId))
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .encrypt(key);
}

/** ถอดรหัส + ตรวจอายุ/issuer — คืน null ถ้า token ไม่ถูกต้อง */
export async function readSessionToken(token: string | undefined): Promise<SessionPayload | null> {
  const key = await secretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtDecrypt(token, key, { issuer: ISSUER, audience: AUDIENCE });
    const userId = Number(payload.sub);
    const role = payload.role;
    if (!Number.isInteger(userId) || userId <= 0 || typeof role !== "string" || !ROLES.includes(role)) return null;
    return { userId, role: role as Role };
  } catch {
    return null;
  }
}
