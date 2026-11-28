import { z } from "zod";
import { isHttpUrl, moneySchema, optionalId, optionalImageUrl, optionalMoney, optionalText, requiredText } from "./common";

export const PLATFORMS = ["SHOPEE", "LAZADA", "TIKTOK_SHOP", "AMAZON", "OFFICIAL_STORE", "OTHER"] as const;

export const productSchema = z
  .object({
    name: requiredText(255, "ชื่อสินค้า"),
    description: optionalText(5000),
    imageUrl: optionalImageUrl,
    price: moneySchema,
    originalPrice: optionalMoney,
    affiliateUrl: z
      .string()
      .trim()
      .min(1, "กรุณากรอกลิงก์ Affiliate")
      .max(2048)
      .refine((v) => isHttpUrl(v, true), "ลิงก์ Affiliate ต้องขึ้นต้นด้วย https://"),
    platform: z.enum(PLATFORMS, { error: "กรุณาเลือกแพลตฟอร์ม" }),
    sku: optionalText(120),
    brandId: optionalId,
    categoryId: optionalId,
    isActive: z.boolean(),
  })
  .refine((p) => p.originalPrice === null || p.originalPrice >= p.price, {
    message: "ราคาปกติต้องมากกว่าหรือเท่ากับราคาขาย",
    path: ["originalPrice"],
  });

export type ProductInput = z.input<typeof productSchema>;
