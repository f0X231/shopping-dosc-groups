import { z } from "zod";
import { isHttpUrl, moneySchema, optionalId, optionalImageUrl, optionalMoney, optionalText, requiredText } from "./common";

export const PLATFORMS = ["SHOPEE", "LAZADA", "TIKTOK_SHOP", "AMAZON", "OFFICIAL_STORE", "OTHER"] as const;
export const MAX_OFFERS = 10;

/** ตัวเลือกร้านค้า 1 ร้าน — id มีเมื่อแก้ offer เดิม (เก็บ id ไว้เพื่อไม่ให้ประวัติคลิกหลุด) */
export const offerSchema = z
  .object({
    id: z.number().int().positive().nullish(),
    platform: z.enum(PLATFORMS, { error: "กรุณาเลือกแพลตฟอร์ม" }),
    storeName: optionalText(120),
    price: moneySchema,
    originalPrice: optionalMoney,
    affiliateUrl: z
      .string()
      .trim()
      .min(1, "กรุณากรอกลิงก์ Affiliate")
      .max(2048)
      .refine((v) => isHttpUrl(v, true), "ลิงก์ Affiliate ต้องขึ้นต้นด้วย https://"),
    isActive: z.boolean(),
  })
  .refine((o) => o.originalPrice === null || o.originalPrice >= o.price, {
    message: "ราคาปกติต้องมากกว่าหรือเท่ากับราคาขาย",
    path: ["originalPrice"],
  });

export type OfferData = z.output<typeof offerSchema>;

export const productSchema = z.object({
  name: requiredText(255, "ชื่อสินค้า"),
  description: optionalText(5000),
  imageUrl: optionalImageUrl,
  sku: optionalText(120),
  brandId: optionalId,
  categoryId: optionalId,
  isActive: z.boolean(),
  offers: z
    .array(offerSchema)
    .min(1, "ต้องมีร้านค้าอย่างน้อย 1 ร้าน")
    .max(MAX_OFFERS, `เพิ่มร้านค้าได้ไม่เกิน ${MAX_OFFERS} ร้าน`)
    .refine((offers) => offers.some((o) => o.isActive), "ต้องเปิดใช้งานอย่างน้อย 1 ร้าน"),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;
