/**
 * ตารางสิทธิ์ (RBAC) — ไฟล์นี้ใช้ได้ทั้ง server และ client (ซ่อนปุ่มที่ไม่มีสิทธิ์)
 * แต่การตัดสินสิทธิ์จริงอยู่ฝั่ง server เสมอ (requireRole + เงื่อนไขใน action)
 */
import type { Role } from "@/generated/prisma/enums";

export const ROLES = ["ADMIN", "EDITOR", "WRITER"] as const satisfies readonly Role[];

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "ผู้ดูแลระบบ",
  EDITOR: "บรรณาธิการ",
  WRITER: "นักเขียน",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  ADMIN: "ทำได้ทุกอย่าง รวมถึงจัดการบัญชีทีมงาน",
  EDITOR: "ตรวจแก้และเผยแพร่บทความทุกชิ้น จัดการสินค้า แบรนด์ คูปอง และยอดขาย",
  WRITER: "เขียน/แก้ไขฉบับร่างของตัวเอง และเพิ่มสินค้าใหม่ได้",
};

const ALL: readonly Role[] = ROLES;
const EDITORS: readonly Role[] = ["ADMIN", "EDITOR"];
const ADMINS: readonly Role[] = ["ADMIN"];

/** กลุ่ม role ที่ใช้กับ requireRole() */
export const CAN = {
  accessCms: ALL,
  writeArticle: ALL,
  /** เผยแพร่/ซ่อน, ปักหมุด, ลบบทความ, แก้บทความของคนอื่น */
  publishArticle: EDITORS,
  createProduct: ALL,
  manageProducts: EDITORS,
  manageBrands: EDITORS,
  manageCoupons: EDITORS,
  uploadMedia: ALL,
  /** ยอดขายจริง: ดู /admin/conversions, นำเข้า CSV, เปลี่ยนสถานะ, ตัวเลขรายได้บน dashboard */
  manageConversions: EDITORS,
  manageUsers: ADMINS,
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof CAN;

export function can(role: Role, permission: Permission): boolean {
  return CAN[permission].includes(role);
}

/**
 * WRITER แก้ได้เฉพาะบทความของตัวเองที่ยังเป็นฉบับร่าง
 * (บทความที่เผยแพร่แล้วต้องให้ EDITOR แก้ เพื่อไม่ให้การบันทึกของ WRITER ดึงบทความลงจากหน้าเว็บ)
 */
export function canEditArticle(
  user: { id: number; role: Role },
  article: { authorId: number | null; published: boolean },
): boolean {
  if (can(user.role, "publishArticle")) return true;
  return article.authorId === user.id && !article.published;
}
