import { z } from "zod";
import { optionalText, requiredText } from "./common";

export const CUSTOMER_MIN_PASSWORD = 8;

export const customerEmail = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "กรุณากรอกอีเมล")
  .max(254)
  .pipe(z.email("รูปแบบอีเมลไม่ถูกต้อง"));

const customerPassword = z
  .string()
  .min(CUSTOMER_MIN_PASSWORD, `รหัสผ่านต้องมีอย่างน้อย ${CUSTOMER_MIN_PASSWORD} ตัวอักษร`)
  .max(72, "รหัสผ่านยาวเกินไป (สูงสุด 72 ตัวอักษร)"); // bcrypt ใช้แค่ 72 bytes แรก

export const registerSchema = z
  .object({
    name: requiredText(120, "ชื่อ"),
    email: customerEmail,
    password: customerPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "รหัสผ่านไม่ตรงกัน", path: ["confirmPassword"] });

export const profileSchema = z.object({
  name: requiredText(120, "ชื่อ"),
  phone: optionalText(20).refine((v) => v === null || /^[0-9+\-\s()]{6,20}$/.test(v), "เบอร์โทรศัพท์ไม่ถูกต้อง"),
  isSubscribed: z.boolean(),
});

export const customerPasswordSchema = z
  .object({
    /** ว่างได้ถ้าบัญชีสมัครผ่าน Google และยังไม่เคยตั้งรหัสผ่าน */
    currentPassword: z.string().max(200),
    newPassword: customerPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "รหัสผ่านใหม่ไม่ตรงกัน", path: ["confirmPassword"] });

/** callbackUrl ต้องเป็น path ใต้ /shopping (กัน open redirect) */
export function safeCustomerRedirect(value: unknown, fallback = "/shopping/account/profile"): string {
  if (typeof value !== "string") return fallback;
  return /^\/shopping(\/[\w\-./%?=&#]*)?$/.test(value) && !value.startsWith("//") && !value.includes("..") ? value : fallback;
}
