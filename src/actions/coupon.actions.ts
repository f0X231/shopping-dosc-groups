"use server";

import type { z } from "zod";
import { handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { revalidateCoupons } from "@/lib/revalidate";
import { couponSchema } from "@/lib/validations/coupon";
import type { ActionResult } from "@/types/action-result";

const UNIQUE_MESSAGE = "มีโค้ดนี้บนแพลตฟอร์มเดียวกันอยู่แล้ว";

function couponFields(data: z.output<typeof couponSchema>) {
  const money = (v: number | null) => (v === null ? null : v.toFixed(2));
  if (!data.expiresAt) throw new Error("expiresAt is required"); // schema รับประกันแล้ว
  return {
    ...data,
    expiresAt: data.expiresAt,
    discountValue: data.discountType === "FREE_SHIPPING" ? null : money(data.discountValue),
    minSpend: money(data.minSpend),
    maxDiscount: money(data.maxDiscount),
  };
}

export async function createCoupon(input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireRole(CAN.manageCoupons);
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { id } = await prisma.coupon.create({ data: couponFields(parsed.data), select: { id: true } });
    revalidateCoupons();
    return ok({ id });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

export async function updateCoupon(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireRole(CAN.manageCoupons);
  const couponId = parseId(id);
  if (couponId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    await prisma.coupon.update({ where: { id: couponId }, data: couponFields(parsed.data) });
    revalidateCoupons();
    return ok({ id: couponId });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

export async function deleteCoupon(id: number): Promise<ActionResult<null>> {
  await requireRole(CAN.manageCoupons);
  const couponId = parseId(id);
  if (couponId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    await prisma.coupon.delete({ where: { id: couponId } });
    revalidateCoupons();
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleCouponActive(id: number): Promise<ActionResult<{ isActive: boolean }>> {
  await requireRole(CAN.manageCoupons);
  const couponId = parseId(id);
  if (couponId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const current = await prisma.coupon.findUnique({ where: { id: couponId }, select: { isActive: true } });
    if (!current) return { ok: false, error: "ไม่พบคูปองนี้" };
    await prisma.coupon.update({ where: { id: couponId }, data: { isActive: !current.isActive } });
    revalidateCoupons();
    return ok({ isActive: !current.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
