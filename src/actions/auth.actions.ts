"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { handleActionError, ok, validationError } from "@/lib/action-utils";
import {
  clearFailedLogins,
  createUserSession,
  destroyUserSession,
  isLoginRateLimited,
  recordFailedLogin,
  requireRole,
} from "@/lib/auth";
import { getDummyHash, hashPassword, verifyPassword } from "@/lib/password";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { isSessionConfigured } from "@/lib/session";
import { changeOwnPasswordSchema, emailSchema } from "@/lib/validations/user";
import type { ActionResult } from "@/types/action-result";

export interface LoginState {
  error: string | null;
  email: string;
}

/** ปลายทางหลัง login ต้องเป็น path ใต้ /admin เท่านั้น (กัน open redirect) */
function safeNext(value: FormDataEntryValue | null): string {
  if (typeof value === "string" && /^\/admin(\/[\w\-/[\]]*)?$/.test(value) && value !== "/admin/login") return value;
  return "/admin/dashboard";
}

const INVALID = "อีเมลหรือรหัสผ่านไม่ถูกต้อง";

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const password = formData.get("password");
  const emailInput = typeof rawEmail === "string" ? rawEmail : "";

  if (!isSessionConfigured()) {
    return { error: "ยังไม่ได้ตั้งค่า SESSION_SECRET (อย่างน้อย 32 ตัวอักษร) ในไฟล์ .env", email: emailInput };
  }

  const parsedEmail = emailSchema.safeParse(emailInput);
  if (!parsedEmail.success || typeof password !== "string" || password.length === 0) {
    return { error: INVALID, email: emailInput };
  }
  const email = parsedEmail.data;

  const headerStore = await headers();
  const ip = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headerStore.get("x-real-ip") ?? "local";
  // นับแยกตาม IP และตามอีเมล (กันเดารหัสบัญชีเดียวจากหลาย IP)
  const keys = [`ip:${ip}`, `email:${email}`];
  if (keys.some(isLoginRateLimited)) {
    return { error: "พยายามเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอ 15 นาที", email: emailInput };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, isActive: true, passwordHash: true },
  });
  // ตรวจ hash เสมอ (แม้ไม่พบอีเมล) เพื่อให้เวลาตอบสนองเท่ากัน
  const valid = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));

  if (!user || !valid) {
    keys.forEach(recordFailedLogin);
    return { error: INVALID, email: emailInput };
  }
  if (!user.isActive) {
    return { error: "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ", email: emailInput };
  }

  keys.forEach(clearFailedLogins);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createUserSession(user);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await destroyUserSession();
  redirect("/admin/login");
}

export async function changeOwnPassword(input: unknown): Promise<ActionResult<null>> {
  const me = await requireRole(CAN.accessCms);
  const parsed = changeOwnPasswordSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const user = await prisma.user.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
      return { ok: false, error: "รหัสผ่านปัจจุบันไม่ถูกต้อง", fieldErrors: { currentPassword: ["รหัสผ่านปัจจุบันไม่ถูกต้อง"] } };
    }
    await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(parsed.data.newPassword) } });
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}
