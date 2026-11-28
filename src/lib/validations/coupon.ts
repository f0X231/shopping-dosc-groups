import { z } from "zod";
import { optionalDate, optionalHttpUrl, optionalId, optionalMoney, optionalText, requiredText } from "./common";
import { PLATFORMS } from "./product";

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "กรุณากรอกโค้ด")
      .max(64)
      .regex(/^[A-Z0-9_-]+$/, "โค้ดใช้ได้เฉพาะ A-Z, 0-9, _ และ -"),
    title: requiredText(255, "ชื่อคูปอง"),
    description: optionalText(2000),
    discountType: z.enum(["PERCENT", "FIXED_AMOUNT", "FREE_SHIPPING"], { error: "กรุณาเลือกประเภทส่วนลด" }),
    discountValue: optionalMoney,
    minSpend: optionalMoney,
    maxDiscount: optionalMoney,
    platform: z.enum(PLATFORMS, { error: "กรุณาเลือกแพลตฟอร์ม" }),
    url: optionalHttpUrl,
    startsAt: optionalDate,
    expiresAt: optionalDate.refine((d) => d !== null, "กรุณาระบุวันหมดอายุ"),
    isActive: z.boolean(),
    brandId: optionalId,
  })
  .superRefine((c, ctx) => {
    if (c.discountType !== "FREE_SHIPPING" && (c.discountValue === null || c.discountValue <= 0)) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "กรุณากรอกมูลค่าส่วนลด" });
    }
    if (c.discountType === "PERCENT" && c.discountValue !== null && c.discountValue > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "ส่วนลดเปอร์เซ็นต์ต้องไม่เกิน 100" });
    }
    if (c.startsAt && c.expiresAt && c.expiresAt <= c.startsAt) {
      ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "วันหมดอายุต้องหลังวันเริ่ม" });
    }
  });

export type CouponInput = z.input<typeof couponSchema>;
