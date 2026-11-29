import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import type { ActionResult } from "@/types/action-result";

/** error ที่ตั้งใจแสดงให้แอดมินเห็น (throw ได้จากใน transaction) */
export class ActionError extends Error {}

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/**
 * fieldErrors มีทั้ง key ระดับบน ("offers") และ path เต็มของช่องที่ซ้อนอยู่ ("offers.0.price")
 * เพื่อให้ฟอร์มที่มีรายการซ้อน (เช่น offers) ชี้ error ได้ถึงแถว
 */
export function validationError(error: z.ZodError): ActionResult<never> {
  const flat = z.flattenError(error);
  const fieldErrors: Record<string, string[] | undefined> = { ...(flat.fieldErrors as Record<string, string[] | undefined>) };
  for (const issue of error.issues) {
    if (issue.path.length < 2) continue;
    const key = issue.path.map(String).join(".");
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }
  return {
    ok: false,
    error: flat.formErrors[0] ?? "ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบช่องที่มีข้อความสีแดง",
    fieldErrors,
  };
}

/** แปลง error เป็นข้อความที่อ่านเข้าใจ — ไม่ส่งรายละเอียดภายในไปที่ client */
export function handleActionError(error: unknown, uniqueMessage = "ข้อมูลนี้มีอยู่แล้วในระบบ"): ActionResult<never> {
  unstable_rethrow(error); // ปล่อย redirect()/notFound() ของ Next ผ่านไป
  if (error instanceof ActionError) return { ok: false, error: error.message };
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { ok: false, error: uniqueMessage };
    if (error.code === "P2025") return { ok: false, error: "ไม่พบข้อมูลนี้ (อาจถูกลบไปแล้ว)" };
    if (error.code === "P2003") return { ok: false, error: "ข้อมูลที่อ้างอิงไม่มีอยู่ในระบบ" };
  }
  console.error("[action] unexpected error", error);
  return { ok: false, error: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง" };
}

/** id จาก client — คืน null ถ้าไม่ใช่จำนวนเต็มบวก */
export function parseId(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_147_483_647 ? value : null;
}
