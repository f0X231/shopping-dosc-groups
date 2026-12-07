"use server";

import { handleActionError, ok, parseId } from "@/lib/action-utils";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { revalidateConversions } from "@/lib/revalidate";
import { conversionStatusSchema } from "@/lib/validations/conversion";
import type { ActionResult } from "@/types/action-result";

/**
 * ยอดขายจริง — นำเข้าผ่าน /api/admin/conversions/import (CSV) หรือ /api/webhooks/conversion
 * action ในไฟล์นี้ใช้แก้ไขด้วยมือ (เช่น Marketplace ยืนยันทางอีเมลแต่ยังไม่ออกรายงาน)
 * ทุกการแก้ไขบันทึกไว้ใน rawPayload.manualChanges เพื่อตรวจสอบย้อนหลัง
 */

export async function updateConversionStatus(id: number, status: unknown): Promise<ActionResult<{ id: number }>> {
  const user = await requireRole(CAN.manageConversions);
  const conversionId = parseId(id);
  if (conversionId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = conversionStatusSchema.safeParse(status);
  if (!parsed.success) return { ok: false, error: "สถานะไม่ถูกต้อง" };

  try {
    const current = await prisma.affiliateConversion.findUnique({
      where: { id: conversionId },
      select: { status: true, settledAt: true, rawPayload: true },
    });
    if (!current) return { ok: false, error: "ไม่พบออเดอร์นี้ (อาจถูกลบไปแล้ว)" };
    if (current.status === parsed.data) return ok({ id: conversionId });

    const payload =
      current.rawPayload !== null && typeof current.rawPayload === "object" && !Array.isArray(current.rawPayload)
        ? current.rawPayload
        : { original: current.rawPayload };
    const history = Array.isArray(payload.manualChanges) ? payload.manualChanges : [];

    await prisma.affiliateConversion.update({
      where: { id: conversionId },
      data: {
        status: parsed.data,
        settledAt: parsed.data === "PENDING" ? null : (current.settledAt ?? new Date()),
        rawPayload: {
          ...payload,
          manualChanges: [
            ...history,
            { from: current.status, to: parsed.data, byUserId: user.id, at: new Date().toISOString() },
          ],
        },
      },
    });
    revalidateConversions();
    return ok({ id: conversionId });
  } catch (error) {
    return handleActionError(error);
  }
}

/** ลบออเดอร์ที่นำเข้าผิด (เช่น ทดสอบด้วยไฟล์ตัวอย่าง) — ADMIN/EDITOR */
export async function deleteConversion(id: number): Promise<ActionResult> {
  await requireRole(CAN.manageConversions);
  const conversionId = parseId(id);
  if (conversionId === null) return { ok: false, error: "id ไม่ถูกต้อง" };

  try {
    await prisma.affiliateConversion.delete({ where: { id: conversionId } });
    revalidateConversions();
    return ok(undefined);
  } catch (error) {
    return handleActionError(error);
  }
}
