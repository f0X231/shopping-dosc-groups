import { z } from "zod";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { ROLES } from "@/lib/permissions";
import { requiredText } from "./common";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "กรุณากรอกอีเมล")
  .max(254)
  .pipe(z.email("รูปแบบอีเมลไม่ถูกต้อง"));

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`)
  .max(200, "รหัสผ่านยาวเกินไป");

const roleSchema = z.enum(ROLES, { error: "กรุณาเลือกบทบาท" });

export const createUserSchema = z.object({
  email: emailSchema,
  name: requiredText(120, "ชื่อ"),
  role: roleSchema,
  password: passwordSchema,
});

export const updateUserSchema = z.object({
  name: requiredText(120, "ชื่อ"),
  role: roleSchema,
  isActive: z.boolean(),
  /** เว้นว่าง = ไม่เปลี่ยนรหัสผ่าน */
  password: z.union([z.literal(""), passwordSchema]).optional(),
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "กรุณากรอกรหัสผ่านปัจจุบัน"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "รหัสผ่านใหม่ไม่ตรงกัน", path: ["confirmPassword"] });
