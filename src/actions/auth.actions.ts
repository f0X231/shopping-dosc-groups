"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearFailedLogins,
  createAdminSession,
  destroyAdminSession,
  isAdminPasswordConfigured,
  isLoginRateLimited,
  recordFailedLogin,
  verifyAdminPassword,
} from "@/lib/auth";
import { isSessionConfigured } from "@/lib/session";

export interface LoginState {
  error: string | null;
}

/** ปลายทางหลัง login ต้องเป็น path ใต้ /admin เท่านั้น (กัน open redirect) */
function safeNext(value: FormDataEntryValue | null): string {
  if (typeof value === "string" && /^\/admin(\/[\w\-/[\]]*)?$/.test(value) && value !== "/admin/login") return value;
  return "/admin/dashboard";
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!isAdminPasswordConfigured() || !isSessionConfigured()) {
    return { error: "ยังไม่ได้ตั้งค่า ADMIN_PASSWORD (≥ 12 ตัว) และ SESSION_SECRET (≥ 32 ตัว) ในไฟล์ .env" };
  }

  const headerStore = await headers();
  const ip = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ?? headerStore.get("x-real-ip") ?? "local";
  if (isLoginRateLimited(ip)) {
    return { error: "พยายามเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอ 15 นาที" };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !verifyAdminPassword(password)) {
    recordFailedLogin(ip);
    return { error: "รหัสผ่านไม่ถูกต้อง" };
  }

  clearFailedLogins(ip);
  await createAdminSession();
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}
