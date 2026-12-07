import type { ConversionStatus, Platform } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

/** ออเดอร์ 1 รายการที่ normalize แล้ว (จาก CSV หรือ Webhook) ก่อนบันทึกลง AffiliateConversion */
export interface ConversionRecord {
  platform: Platform;
  externalOrderId: string;
  /** Sub-ID ดิบจาก Marketplace — ถอดรหัสหา clickLogId / articleId */
  subId: string | null;
  /** ระบุตรง (webhook ของเราเอง) — ใช้ก่อน Sub-ID */
  clickLogId: bigint | null;
  productId: number | null;
  articleId: number | null;
  /** "1234.50" */
  orderAmount: string;
  commissionAmount: string;
  status: ConversionStatus;
  orderedAt: Date;
  settledAt: Date | null;
  rawPayload: Prisma.InputJsonValue | null;
}

export interface RowError {
  /** เลขแถวในไฟล์ (นับ header เป็นแถว 1) หรือ index ใน webhook (เริ่ม 0) */
  row: number;
  orderId: string | null;
  message: string;
}

export interface ImportSummary {
  totalRows: number;
  /** จำนวนออเดอร์ (หลังรวมแถวรายสินค้าของออเดอร์เดียวกัน) */
  orders: number;
  created: number;
  updated: number;
  unchanged: number;
  /** ออเดอร์ที่ผูกกับคลิกได้ (ถอด Sub-ID แล้วพบ ClickLog) */
  attributed: number;
  errors: RowError[];
}

/** ผลตอบกลับของ POST /api/admin/conversions/import */
export type ImportResponse = { ok: true; summary: ImportSummary } | { ok: false; error: string };
