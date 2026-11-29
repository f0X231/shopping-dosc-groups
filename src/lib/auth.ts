import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { ADMIN_SESSION_COOKIE, createSessionToken, readSessionToken, SESSION_MAX_AGE_SECONDS } from "@/lib/session";

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

/**
 * ผู้ใช้ที่ login อยู่ (หรือ null) — อ่าน role/isActive จาก DB ทุก request
 * cache() = query ครั้งเดียวต่อ request แม้เรียกหลายที่
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const session = await readSessionToken(store.get(ADMIN_SESSION_COOKIE)?.value);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
  if (!user?.isActive) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
});

/**
 * ใช้ในทุก page / layout / Server Action ของหลังบ้าน
 * - ยังไม่ login / บัญชีถูกระงับ → /admin/login
 * - role ไม่อยู่ใน allowedRoles → /admin/dashboard?denied=1
 * redirect() throw จึงไม่ทำงานต่อหลังบรรทัดนี้
 */
export async function requireRole(allowedRoles: readonly Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!allowedRoles.includes(user.role)) redirect("/admin/dashboard?denied=1");
  return user;
}

export async function createUserSession(user: { id: number; role: Role }): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_SESSION_COOKIE, await createSessionToken({ userId: user.id, role: user.role }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroyUserSession(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_SESSION_COOKIE);
}

// ---------------------------------------------------------------------------
//  Rate limit การ login (in-memory ต่อ instance — พอสำหรับ monolith ตัวเดียว)
// ---------------------------------------------------------------------------

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; resetAt: number }>();

export function isLoginRateLimited(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < Date.now()) return false;
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  else entry.count += 1;
}

export function clearFailedLogins(key: string): void {
  attempts.delete(key);
}
