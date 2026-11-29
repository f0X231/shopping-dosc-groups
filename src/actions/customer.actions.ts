"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { CATEGORIES } from "@/lib/constants/categories";
import { BCRYPT_ROUNDS, getCurrentCustomer, signIn, signOut } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { createRateLimiter } from "@/lib/rate-limit";
import {
  customerPasswordSchema,
  profileSchema,
  registerSchema,
  safeCustomerRedirect,
} from "@/lib/validations/customer";
import type { ActionResult } from "@/types/action-result";

const loginLimiter = createRateLimiter({ max: 5, windowMs: 15 * 60 * 1000 });
const registerLimiter = createRateLimiter({ max: 10, windowMs: 60 * 60 * 1000 });

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "local";
}

export interface AuthFormState {
  error: string | null;
  fieldErrors?: Record<string, string[] | undefined>;
  email?: string;
  name?: string;
}

/** signIn ของ Auth.js โยน redirect เมื่อสำเร็จ (ต้องปล่อยผ่าน) และโยน AuthError เมื่อไม่สำเร็จ */
async function signInWithCredentials(email: string, password: string, redirectTo: string): Promise<string | null> {
  try {
    await signIn("credentials", { email, password, redirectTo });
    return null;
  } catch (error) {
    if (error instanceof AuthError) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
    throw error;
  }
}

export async function loginCustomerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const redirectTo = safeCustomerRedirect(formData.get("callbackUrl"), "/shopping");
  if (!email || !password) return { error: "กรุณากรอกอีเมลและรหัสผ่าน", email };

  const keys = [`ip:${await clientIp()}`, `email:${email}`];
  if (keys.some((k) => loginLimiter.isLimited(k))) {
    return { error: "พยายามเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอ 15 นาที", email };
  }

  const error = await signInWithCredentials(email, password, redirectTo);
  // มาถึงตรงนี้ = ไม่สำเร็จ (สำเร็จจะ redirect ไปแล้ว)
  keys.forEach((k) => loginLimiter.consume(k));
  return { error: error ?? "เข้าสู่ระบบไม่สำเร็จ", email };
}

export async function registerCustomerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = {
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };
  const echo = { email: String(input.email ?? ""), name: String(input.name ?? "") };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const result = validationError(parsed.error);
    return { error: result.ok ? null : result.error, fieldErrors: result.ok ? undefined : result.fieldErrors, ...echo };
  }
  if (!registerLimiter.consume(`ip:${await clientIp()}`)) {
    return { error: "สมัครสมาชิกถี่เกินไป กรุณาลองใหม่ภายหลัง", ...echo };
  }

  const { name, email, password } = parsed.data;
  const existing = await prisma.customer.findUnique({ where: { email }, select: { passwordHash: true, googleId: true } });
  if (existing) {
    return {
      error: existing.googleId && !existing.passwordHash ? "อีเมลนี้สมัครด้วย Google แล้ว — กรุณาเข้าสู่ระบบด้วย Google" : "อีเมลนี้มีบัญชีอยู่แล้ว",
      ...echo,
    };
  }

  await prisma.customer.create({ data: { name, email, passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS) } });
  const error = await signInWithCredentials(email, password, safeCustomerRedirect(formData.get("callbackUrl"), "/shopping/account/interests?welcome=1"));
  return { error: error ?? "สมัครสำเร็จ แต่เข้าสู่ระบบอัตโนมัติไม่ได้ กรุณาเข้าสู่ระบบอีกครั้ง", ...echo };
}

export async function googleSignInAction(formData: FormData): Promise<void> {
  await signIn("google", { redirectTo: safeCustomerRedirect(formData.get("callbackUrl"), "/shopping") });
}

export async function logoutCustomerAction(): Promise<void> {
  await signOut({ redirectTo: "/shopping" });
}

// ---------------------------------------------------------------------------
//  บัญชีของฉัน — ทุก action ตรวจ session จาก DB ก่อนเสมอ
// ---------------------------------------------------------------------------

const NOT_LOGGED_IN: ActionResult<never> = { ok: false, error: "กรุณาเข้าสู่ระบบ" };

export async function updateCustomerProfile(input: unknown): Promise<ActionResult<null>> {
  const me = await getCurrentCustomer();
  if (!me) return NOT_LOGGED_IN;
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    await prisma.customer.update({ where: { id: me.id }, data: parsed.data });
    revalidatePath("/shopping/account/profile");
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function changeCustomerPassword(input: unknown): Promise<ActionResult<null>> {
  const me = await getCurrentCustomer();
  if (!me) return NOT_LOGGED_IN;
  const parsed = customerPasswordSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  try {
    const current = await prisma.customer.findUnique({ where: { id: me.id }, select: { passwordHash: true } });
    // บัญชี Google ที่ยังไม่มีรหัสผ่าน → ตั้งได้เลย / บัญชีที่มีรหัสแล้ว → ต้องยืนยันรหัสเดิม
    if (current?.passwordHash && !(await bcrypt.compare(parsed.data.currentPassword, current.passwordHash))) {
      return { ok: false, error: "รหัสผ่านปัจจุบันไม่ถูกต้อง", fieldErrors: { currentPassword: ["รหัสผ่านปัจจุบันไม่ถูกต้อง"] } };
    }
    await prisma.customer.update({
      where: { id: me.id },
      data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, BCRYPT_ROUNDS) },
    });
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

/** เลือกหมวดหมู่ที่สนใจ (isSelected) — คะแนนจากพฤติกรรมเดิมยังอยู่ */
export async function saveInterests(categorySlugs: unknown): Promise<ActionResult<null>> {
  const me = await getCurrentCustomer();
  if (!me) return NOT_LOGGED_IN;
  const valid = new Set<string>(CATEGORIES.map((c) => c.slug));
  const slugs = Array.isArray(categorySlugs) ? [...new Set(categorySlugs.filter((s): s is string => typeof s === "string" && valid.has(s)))] : [];

  try {
    const categories = await prisma.category.findMany({ where: { slug: { in: slugs } }, select: { id: true } });
    const ids = categories.map((c) => c.id);
    await prisma.$transaction([
      prisma.customerInterest.updateMany({ where: { customerId: me.id, categoryId: { notIn: ids } }, data: { isSelected: false } }),
      ...ids.map((categoryId) =>
        prisma.customerInterest.upsert({
          where: { customerId_categoryId: { customerId: me.id, categoryId } },
          create: { customerId: me.id, categoryId, isSelected: true, score: 1 },
          update: { isSelected: true },
        }),
      ),
    ]);
    revalidatePath("/shopping/account/interests");
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleTagFollow(tagId: unknown): Promise<ActionResult<{ following: boolean }>> {
  const me = await getCurrentCustomer();
  if (!me) return NOT_LOGGED_IN;
  const id = parseId(tagId);
  if (id === null) return { ok: false, error: "แท็กไม่ถูกต้อง" };
  try {
    const key = { customerId_tagId: { customerId: me.id, tagId: id } };
    const existing = await prisma.customerTagFollow.findUnique({ where: key, select: { tagId: true } });
    if (existing) await prisma.customerTagFollow.delete({ where: key });
    else await prisma.customerTagFollow.create({ data: { customerId: me.id, tagId: id } });
    revalidatePath("/shopping/account/interests");
    return ok({ following: !existing });
  } catch (error) {
    return handleActionError(error);
  }
}

/** เพิ่ม/ลบสินค้าที่บันทึก (กดเองโดยตรง → บันทึกทันที ไม่รอ batch sync) */
export async function setWishlist(productId: unknown, wishlisted: unknown): Promise<ActionResult<{ wishlisted: boolean }>> {
  const me = await getCurrentCustomer();
  if (!me) return NOT_LOGGED_IN;
  const id = parseId(productId);
  if (id === null || typeof wishlisted !== "boolean") return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  try {
    if (wishlisted) {
      // createMany + skipDuplicates = ไม่สร้างแถวซ้ำ และไม่ error ถ้ามีอยู่แล้ว
      await prisma.customerWishlist.createMany({ data: [{ customerId: me.id, productId: id }], skipDuplicates: true });
    } else {
      await prisma.customerWishlist.deleteMany({ where: { customerId: me.id, productId: id } });
    }
    revalidatePath("/shopping/account/wishlist");
    return ok({ wishlisted });
  } catch (error) {
    return handleActionError(error, "ไม่พบสินค้านี้");
  }
}
