"use server";

import type { Prisma } from "@/generated/prisma/client";
import { ActionError, handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireRole } from "@/lib/auth";
import { resolveProductOwnerId } from "@/lib/owners";
import { CAN } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { recomputeProductSummary } from "@/lib/product-offers";
import { revalidateProducts } from "@/lib/revalidate";
import { type OfferData, type ProductData, productSchema } from "@/lib/validations/product";
import type { ActionResult } from "@/types/action-result";

const UNIQUE_MESSAGE = "มีสินค้าที่ใช้ SKU นี้บนแพลตฟอร์มเดียวกันอยู่แล้ว";

const money = (v: number | null) => (v === null ? null : v.toFixed(2));

function offerFields(o: OfferData) {
  return {
    platform: o.platform,
    storeName: o.storeName,
    price: o.price.toFixed(2),
    originalPrice: money(o.originalPrice),
    affiliateUrl: o.affiliateUrl,
    isActive: o.isActive,
  };
}

/** ฟิลด์ของ Product ที่แอดมินแก้ได้ตรง (ราคา/ลิงก์/แพลตฟอร์มมาจาก offer) */
function productFields(data: ProductData) {
  return {
    name: data.name,
    description: data.description,
    imageUrl: data.imageUrl,
    sku: data.sku,
    brandId: data.brandId,
    categoryId: data.categoryId,
    isActive: data.isActive,
  };
}

/** ค่าสรุปตั้งต้นตอนสร้าง (recomputeProductSummary คำนวณซ้ำให้ตรงอีกครั้ง) */
function initialSummary(offers: OfferData[]) {
  const best = [...offers].filter((o) => o.isActive).sort((a, b) => a.price - b.price)[0] ?? offers[0];
  if (!best) throw new ActionError("ต้องมีร้านค้าอย่างน้อย 1 ร้าน");
  return { price: best.price.toFixed(2), originalPrice: money(best.originalPrice), affiliateUrl: best.affiliateUrl, platform: best.platform };
}

/**
 * Sync offers แบบ diff: แก้ตาม id เดิม / สร้างใหม่ / ลบที่ถูกเอาออก
 * (ไม่ลบทิ้งทั้งหมดแล้วสร้างใหม่ — id ของ offer ต้องคงที่เพื่อให้ ClickLog.offerId ยังชี้ร้านเดิม)
 * คืน true ถ้าราคาเปลี่ยน
 */
async function syncOffers(tx: Prisma.TransactionClient, productId: number, offers: OfferData[]): Promise<boolean> {
  const existing = await tx.productOffer.findMany({
    where: { productId },
    select: { id: true, price: true, originalPrice: true },
  });
  const existingById = new Map(existing.map((o) => [o.id, o]));
  const keepIds = new Set<number>();
  let priceChanged = false;

  for (const offer of offers) {
    const current = offer.id ? existingById.get(offer.id) : undefined;
    if (current) {
      keepIds.add(current.id);
      if (current.price.toNumber() !== offer.price || (current.originalPrice?.toNumber() ?? null) !== offer.originalPrice) {
        priceChanged = true;
      }
      await tx.productOffer.update({ where: { id: current.id }, data: offerFields(offer) });
    } else {
      priceChanged = true;
      await tx.productOffer.create({ data: { ...offerFields(offer), productId } });
    }
  }

  const removed = existing.filter((o) => !keepIds.has(o.id)).map((o) => o.id);
  if (removed.length > 0) {
    priceChanged = true;
    await tx.productOffer.deleteMany({ where: { id: { in: removed } } }); // ClickLog.offerId → null
  }

  await recomputeProductSummary(tx, productId);
  return priceChanged;
}

/** ทุก role เพิ่มสินค้าได้ (WRITER ต้องเพิ่มสินค้าที่จะรีวิว) */
export async function createProduct(input: unknown): Promise<ActionResult<{ id: number }>> {
  const user = await requireRole(CAN.createProduct);
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    const id = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          ...productFields(data),
          ...initialSummary(data.offers),
          priceUpdatedAt: new Date(),
          authorId: user.id,
          updatedById: user.id,
          ownerId: await resolveProductOwnerId(tx, data.brandId),
        },
        select: { id: true },
      });
      // สินค้าใหม่: offer ทั้งหมดเป็นของใหม่ (ไม่เชื่อ id ที่ client ส่งมา)
      await syncOffers(tx, product.id, data.offers.map((o) => ({ ...o, id: null })));
      return product.id;
    });
    revalidateProducts();
    return ok({ id });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

/** แก้ราคา/ลิงก์กระทบทุกบทความที่ใช้สินค้านี้ → เฉพาะ EDITOR/ADMIN */
export async function updateProduct(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  const user = await requireRole(CAN.manageProducts);
  const productId = parseId(id);
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    const exists = await prisma.product.count({ where: { id: productId } });
    if (!exists) return { ok: false, error: "ไม่พบสินค้านี้" };

    await prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id: productId }, data: { ...productFields(data), updatedById: user.id } });
      const priceChanged = await syncOffers(tx, productId, data.offers);
      if (priceChanged) await tx.product.update({ where: { id: productId }, data: { priceUpdatedAt: new Date() } });
    });
    revalidateProducts();
    return ok({ id: productId });
  } catch (error) {
    return handleActionError(error, UNIQUE_MESSAGE);
  }
}

/** ลบได้เฉพาะสินค้าที่ไม่ได้อยู่ในบทความ — ถ้ายังถูกใช้ ให้ปิดการใช้งานแทน */
export async function deleteProduct(id: number): Promise<ActionResult<null>> {
  await requireRole(CAN.manageProducts);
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
  const user = await requireRole(CAN.manageProducts);
  const productId = parseId(id);
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const current = await prisma.product.findUnique({ where: { id: productId }, select: { isActive: true } });
    if (!current) return { ok: false, error: "ไม่พบสินค้านี้" };
    await prisma.product.update({ where: { id: productId }, data: { isActive: !current.isActive, updatedById: user.id } });
    revalidateProducts();
    return ok({ isActive: !current.isActive });
  } catch (error) {
    return handleActionError(error);
  }
}
