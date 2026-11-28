/**
 * Session token ของแอดมิน (JWT HS256 ผ่าน jose) — ไม่มี "server-only"
 * เพราะ src/proxy.ts ต้อง import ไปตรวจ token ด้วย
 */
import { jwtVerify, SignJWT } from "jose";

export const ADMIN_SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 วัน

const ISSUER = "shopping-dosc-groups";
const AUDIENCE = "admin";
const MIN_SECRET_LENGTH = 32;

function secretKey(): Uint8Array | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return null;
  return new TextEncoder().encode(secret);
}

export function isSessionConfigured(): boolean {
  return secretKey() !== null;
}

export async function signSessionToken(): Promise<string> {
  const key = secretKey();
  if (!key) throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key);
}

/** true เมื่อ token ถูกเซ็นด้วย secret ปัจจุบันและยังไม่หมดอายุ */
export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const key = secretKey();
  if (!token || !key) return false;
  try {
    const { payload } = await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}
