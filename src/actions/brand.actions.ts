"use server";

import { handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireRole } from "@/lib/auth";
import { getMainAdminId } from "@/lib/owners";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { revalidateBrands } from "@/lib/revalidate";
import { brandSchema } from "@/lib/validations/brand";
import type { ActionResult } from "@/types/action-result";

const UNIQUE_MESSAGE = "slug นี้ถูกใช้โดยแบรนด์อื่นแล้ว";

export async function createBrand(input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireRole(CAN.manageBrands);
  const parsed = brandSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const ownerId = await getMainAdminId(prisma);
    const { id } = await prisma.brand.create({ data: { ...parsed.data, ownerId }, select: { id: true } });
    revalidateBrands();
    return ok({ id });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

export async function updateBrand(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireRole(CAN.manageBrands);
  const brandId = parseId(id);
  if (brandId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = brandSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  try {
    await prisma.brand.update({ where: { id: brandId }, data: parsed.data });
    revalidateBrands();
    return ok({ id: brandId });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

/** สินค้า/บทความ/คูปองของแบรนด์จะถูกตั้ง brandId = null (SetNull) ไม่ถูกลบ */
export async function deleteBrand(id: number): Promise<ActionResult<null>> {
  await requireRole(CAN.manageBrands);
  const brandId = parseId(id);
  if (brandId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    await prisma.brand.delete({ where: { id: brandId } });
    revalidateBrands();
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}
