"use server";

import type { z } from "zod";
import { handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateProducts } from "@/lib/revalidate";
import { productSchema } from "@/lib/validations/product";
import type { ActionResult } from "@/types/action-result";

const UNIQUE_MESSAGE = "มีสินค้าที่ใช้ SKU นี้บนแพลตฟอร์มเดียวกันอยู่แล้ว";

function productFields(data: z.output<typeof productSchema>, priceChanged: boolean) {
  return {
    ...data,
    price: data.price.toFixed(2),
    originalPrice: data.originalPrice?.toFixed(2) ?? null,
    ...(priceChanged ? { priceUpdatedAt: new Date() } : {}),
  };
}

export async function createProduct(input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const { id } = await prisma.product.create({ data: productFields(parsed.data, true), select: { id: true } });
    revalidateProducts();
    return ok({ id });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

export async function updateProduct(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireAdmin();
  const productId = parseId(id);
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const before = await prisma.product.findUnique({
      where: { id: productId },
      select: { price: true, originalPrice: true },
    });
    if (!before) return { ok: false, error: "ไม่พบสินค้านี้" };

    const priceChanged =
      before.price.toNumber() !== parsed.data.price ||
      (before.originalPrice?.toNumber() ?? null) !== parsed.data.originalPrice;

    await prisma.product.update({ where: { id: productId }, data: productFields(parsed.data, priceChanged) });
    revalidateProducts();
    return ok({ id: productId });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

/** ลบได้เฉพาะสินค้าที่ไม่ได้อยู่ในบทความ — ถ้ายังถูกใช้ ให้ปิดการใช้งานแทน */
export async function deleteProduct(id: number): Promise<ActionResult<null>> {
  await requireAdmin();
  const productId = parseId(id);
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const usage = await prisma.articleProduct.findMany({
      where: { productId },
      select: { article: { select: { id: true, title: true } } },
      take: 5,
    });
    if (usage.length > 0) {
      const titles = usage.map((u) => `#${u.article.id} ${u.article.title}`).join("\n");
      return {
        ok: false,
        error: `สินค้านี้ยังอยู่ในบทความ:\n${titles}\n\nให้ลบการ์ดสินค้าออกจากบทความก่อน หรือกด "ปิดใช้งาน" แทนการลบ`,
      };
    }
    await prisma.product.delete({ where: { id: productId } });
    revalidateProducts();
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleProductActive(id: number): Promise<ActionResult<{ isActive: boolean }>> {
  await requireAdmin();
  const productId = parseId(id);
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const current = await prisma.product.findUnique({ where: { id: productId }, select: { isActive: true } });
    if (!current) return { ok: false, error: "ไม่พบสินค้านี้" };
    await prisma.product.update({ where: { id: productId }, data: { isActive: !current.isActive } });
    revalidateProducts();
    return ok({ isActive: !current.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
