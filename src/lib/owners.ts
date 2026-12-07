import "server-only";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Multi-Partner foundation — ใครเป็น "เจ้าของ" สินค้า/แบรนด์
 * ตอนนี้ทุกอย่างเป็นของเว็บ (ADMIN หลัก) เมื่อเปิดให้ร้านค้าภายนอกเข้ามา จะตั้ง ownerId เป็นบัญชี Partner แทน
 * ownerId ถูกคัดลอกไปที่ AffiliateConversion.ownerId ตอนเกิดออเดอร์ (ใช้ partnerShareRate คำนวณส่วนแบ่ง)
 */

/** ADMIN หลัก = ADMIN ที่เปิดใช้งานและถูกสร้างก่อนสุด (ตรงกับ data migration) */
export async function getMainAdminId(db: Prisma.TransactionClient): Promise<number | null> {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: [{ isActive: "desc" }, { id: "asc" }],
    select: { id: true },
  });
  return admin?.id ?? null;
}

/** เจ้าของของสินค้าใหม่: ตามเจ้าของแบรนด์ → ไม่มีแบรนด์/แบรนด์ไม่มีเจ้าของ → ADMIN หลัก */
export async function resolveProductOwnerId(db: Prisma.TransactionClient, brandId: number | null | undefined): Promise<number | null> {
  if (brandId) {
    const brand = await db.brand.findUnique({ where: { id: brandId }, select: { ownerId: true } });
    if (brand?.ownerId) return brand.ownerId;
  }
  return getMainAdminId(db);
}
