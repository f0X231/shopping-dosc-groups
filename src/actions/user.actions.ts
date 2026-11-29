"use server";

import { revalidatePath } from "next/cache";
import { handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireRole } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createUserSchema, updateUserSchema } from "@/lib/validations/user";
import type { ActionResult } from "@/types/action-result";

const UNIQUE_MESSAGE = "อีเมลนี้มีบัญชีอยู่แล้ว";

export async function createUser(input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireRole(CAN.manageUsers);
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { password, ...data } = parsed.data;
    const { id } = await prisma.user.create({
      data: { ...data, passwordHash: await hashPassword(password) },
      select: { id: true },
    });
    revalidatePath("/admin/users");
    return ok({ id });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

/**
 * แก้ชื่อ / role / สถานะ / รหัสผ่าน
 * ป้องกันการล็อกตัวเองออก: ลดสิทธิ์หรือระงับบัญชีตัวเองไม่ได้ และต้องเหลือ ADMIN ที่ใช้งานได้อย่างน้อย 1 คน
 */
export async function updateUser(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole(CAN.manageUsers);
  const userId = parseId(id);
  if (userId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { password, ...data } = parsed.data;

  if (userId === me.id && (data.role !== "ADMIN" || !data.isActive)) {
    return { ok: false, error: "ไม่สามารถลดสิทธิ์หรือระงับบัญชีของตัวเองได้" };
  }

  try {
    const removesAdmin = data.role !== "ADMIN" || !data.isActive;
    if (removesAdmin) {
      const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
      if (target?.role === "ADMIN" && target.isActive) {
        const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
        if (activeAdmins <= 1) return { ok: false, error: "ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 บัญชี" };
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { ...data, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
    });
    revalidatePath("/admin/users");
    return ok({ id: userId });
  } catch (error) {
    return handleActionError(error);
  }
}

/** สลับระงับ/เปิดใช้บัญชี — บัญชีที่ถูกระงับจะหลุดจากระบบทันที (getCurrentUser ตรวจ isActive ทุก request) */
export async function toggleUserActive(id: number): Promise<ActionResult<{ isActive: boolean }>> {
  const me = await requireRole(CAN.manageUsers);
  const userId = parseId(id);
  if (userId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  if (userId === me.id) return { ok: false, error: "ไม่สามารถระงับบัญชีของตัวเองได้" };

  try {
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
    if (!target) return { ok: false, error: "ไม่พบบัญชีนี้" };
    if (target.isActive && target.role === "ADMIN") {
      const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
      if (activeAdmins <= 1) return { ok: false, error: "ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 บัญชี" };
    }
    await prisma.user.update({ where: { id: userId }, data: { isActive: !target.isActive } });
    revalidatePath("/admin/users");
    return ok({ isActive: !target.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
