/**
 * Product.price / originalPrice / affiliateUrl / platform เป็น "ค่าสรุป" จาก offer ที่ถูกที่สุด
 * (denormalized เพื่อให้ catalog เรียง/กรองราคาด้วย index ของ products ได้โดยไม่ต้อง join)
 *
 * เรียก recomputeProductSummary() ทุกครั้งหลังแก้ offer — ใน transaction เดียวกัน
 * ไม่มี "server-only" เพราะ prisma/seed.ts ใช้ด้วย
 */
import type { Prisma } from "@/generated/prisma/client";

export async function recomputeProductSummary(db: Prisma.TransactionClient, productId: number): Promise<void> {
  const best = await db.productOffer.findFirst({
    where: { productId, isActive: true },
    orderBy: [{ price: "asc" }, { id: "asc" }],
  });

  // offer ที่ถูกที่สุดมีได้ 1 รายการต่อสินค้า
  await db.productOffer.updateMany({
    where: { productId, isBestPrice: true, ...(best ? { id: { not: best.id } } : {}) },
    data: { isBestPrice: false },
  });
  if (!best) return; // ไม่มี offer ที่เปิดอยู่ → คงค่าสรุปเดิม (หน้าเว็บกรอง offers ที่ active อยู่แล้ว)

  if (!best.isBestPrice) {
    await db.productOffer.update({ where: { id: best.id }, data: { isBestPrice: true } });
  }
  await db.product.update({
    where: { id: productId },
    data: {
      price: best.price,
      originalPrice: best.originalPrice,
      affiliateUrl: best.affiliateUrl,
      platform: best.platform,
    },
  });
}
