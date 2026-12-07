import { z } from "zod";
import { isAllowedImageUrl } from "@/lib/image-hosts";

/** "" / null / undefined → null, ที่เหลือ trim */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `ยาวได้ไม่เกิน ${max} ตัวอักษร`)
    .nullish()
    .transform((v) => (v ? v : null));

export const requiredText = (max: number, label: string) =>
  z.string().trim().min(1, `กรุณากรอก${label}`).max(max, `${label}ยาวได้ไม่เกิน ${max} ตัวอักษร`);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "กรุณากรอก slug")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug ใช้ได้เฉพาะ a-z, 0-9 และ - (เช่น my-brand)");

/**
 * path ภายในเว็บที่ปลอดภัยสำหรับ href: ขึ้นต้นด้วย "/" ตัวเดียว และไม่มี "\\"
 * (เบราว์เซอร์แปลง "/\\evil.com" เป็น "//evil.com" = ลิงก์ออกนอกเว็บ)
 */
export function isSafeInternalPath(value: string): boolean {
  return /^\/(?![/\\])/.test(value) && !value.includes("\\");
}

export function isHttpUrl(value: string, httpsOnly = false): boolean {
  try {
    const url = new URL(value);
    return httpsOnly ? url.protocol === "https:" : url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** URL รูปที่ next/image แสดงได้ (path ภายใน หรือ https จากโดเมนใน image-hosts.ts) */
export const optionalImageUrl = z
  .string()
  .trim()
  .max(2048)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || isAllowedImageUrl(v), {
    message: "รูปต้องเป็นไฟล์ที่อัปโหลดผ่านระบบ หรือ URL https จากโดเมนที่อนุญาต (src/lib/image-hosts.ts)",
  });

export const optionalHttpUrl = z
  .string()
  .trim()
  .max(2048)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || isHttpUrl(v), { message: "URL ต้องขึ้นต้นด้วย http:// หรือ https://" });

/** id ของ FK ที่เลือกได้ว่าง: "", null → null */
export const optionalId = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0) {
      ctx.addIssue({ code: "custom", message: "ค่าไม่ถูกต้อง" });
      return z.NEVER;
    }
    return n;
  });

export const requiredId = (label: string) =>
  z.coerce.number({ error: `กรุณาเลือก${label}` }).int().positive(`กรุณาเลือก${label}`);

/** ราคา (บาท) รับเป็น string หรือ number → number 2 ตำแหน่ง */
export const moneySchema = z.coerce
  .number({ error: "กรุณากรอกตัวเลข" })
  .min(0, "ต้องไม่ติดลบ")
  .max(9_999_999_999, "ค่ามากเกินไป")
  .transform((v) => Math.round(v * 100) / 100);

export const optionalMoney = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v, ctx): number | null => {
    if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) return null;
    const parsed = moneySchema.safeParse(v);
    if (!parsed.success) {
      ctx.addIssue({ code: "custom", message: parsed.error.issues[0]?.message ?? "ค่าไม่ถูกต้อง" });
      return z.NEVER;
    }
    return parsed.data;
  });

/** วันที่จาก <input type="datetime-local"> หรือ ISO string */
export const optionalDate = z
  .union([z.string(), z.date()])
  .nullish()
  .transform((v, ctx) => {
    if (v === null || v === undefined || v === "") return null;
    const d = v instanceof Date ? v : new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "วันที่ไม่ถูกต้อง" });
      return z.NEVER;
    }
    return d;
  });

export const idSchema = z.coerce.number().int().positive();
