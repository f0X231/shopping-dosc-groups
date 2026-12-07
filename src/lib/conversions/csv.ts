import type { ConversionStatus, Platform } from "@/generated/prisma/enums";
import {
  neutralizeFormula,
  normalizeKey,
  normalizePlatform,
  normalizeStatus,
  ORDER_ID_PATTERN,
  parseDateTime,
  parseMoney,
} from "./normalize";
import type { ConversionRecord, RowError } from "./types";

/**
 * อ่านไฟล์รายงาน Conversion (CSV) จาก Shopee Affiliate / Lazada Affiliate / TikTok Shop / ไฟล์ Template ของเรา
 * - Column Mapping ยืดหยุ่น: เทียบชื่อคอลัมน์แบบไม่สนตัวพิมพ์/ช่องว่าง/ขีด และรองรับชื่อภาษาไทย
 * - รายงานแบบ "รายสินค้า" (หลายแถวต่อออเดอร์) → รวมเป็นออเดอร์เดียว (รวมยอด, สถานะที่ระมัดระวังที่สุด)
 * ไฟล์นี้ไม่แตะ DB — บันทึกจริงที่ ingestConversions()
 */

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
export const MAX_CSV_ROWS = 20_000;

// ---------------------------------------------------------------------------
//  CSV parser (RFC 4180: quote, "" escape, ขึ้นบรรทัดใหม่ใน quote, CRLF, BOM, ตัวคั่น , ; หรือ tab)
// ---------------------------------------------------------------------------

function detectDelimiter(text: string): string {
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const counts = [",", ";", "\t"].map((d) => [d, firstLine.split(d).length] as const);
  return counts.reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0];
}

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, "");
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && field === "") inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // ตัดบรรทัดว่างทิ้ง
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

// ---------------------------------------------------------------------------
//  Column mapping
// ---------------------------------------------------------------------------

type Field = "orderId" | "orderAmount" | "commission" | "status" | "orderedAt" | "settledAt" | "platform";

/** ลำดับใน array = ลำดับความสำคัญ (คอลัมน์ที่ตรงชื่อแรกสุดชนะ) */
const COLUMN_ALIASES: Record<Field, readonly string[]> = {
  orderId: [
    "order id", "orderid", "order_id", "order number", "order no", "order ref", "external order id",
    "เลขที่คำสั่งซื้อ", "รหัสคำสั่งซื้อ", "หมายเลขคำสั่งซื้อ",
  ],
  orderAmount: [
    "order amount", "purchase value", "order value", "gmv", "sales amount", "sale amount", "total amount",
    "actual amount", "amount", "ยอดสั่งซื้อ", "มูลค่าคำสั่งซื้อ", "ยอดขาย",
  ],
  commission: [
    "net commission", "commission", "commission amount", "payout", "total commission", "total order commission",
    "estimated commission", "est commission", "estimated payout", "affiliate commission",
    "ค่าคอมมิชชัน", "ค่าคอมมิชชั่น", "คอมมิชชัน", "คอมมิชชั่น",
  ],
  status: [
    "status", "order status", "conversion status", "validation status", "สถานะ", "สถานะคำสั่งซื้อ",
  ],
  orderedAt: [
    "order time", "order date", "purchase time", "purchase date", "ordered at", "conversion time", "transaction time",
    "order created time", "วันที่สั่งซื้อ", "เวลาสั่งซื้อ",
  ],
  settledAt: [
    "complete time", "completed time", "completed at", "settled at", "settlement time", "validation time",
    "approved time", "approved at", "paid time", "วันที่อนุมัติ", "วันที่สำเร็จ",
  ],
  platform: ["platform", "marketplace", "แพลตฟอร์ม"],
};

const REQUIRED: readonly Field[] = ["orderId", "commission", "orderedAt"];

export const FIELD_LABEL: Record<Field | "subId", string> = {
  orderId: "Order ID",
  subId: "Sub ID",
  orderAmount: "Order Amount / Purchase Value",
  commission: "Commission / Payout",
  status: "Status",
  orderedAt: "Order Time",
  settledAt: "Complete Time",
  platform: "Platform",
};

/** sub_id, sub_id1..5, aff_sub, aff_sub2..5, utm_content */
function isSubIdColumn(key: string): boolean {
  return /^(subid|affsub)\d?$/.test(key) || key === "utmcontent";
}

export interface ColumnMap {
  fields: Partial<Record<Field, number>>;
  subIds: number[];
}

export function mapColumns(headers: string[]): { map: ColumnMap; missing: Field[] } {
  const keys = headers.map(normalizeKey);
  const fields: Partial<Record<Field, number>> = {};
  for (const field of Object.keys(COLUMN_ALIASES) as Field[]) {
    for (const alias of COLUMN_ALIASES[field]) {
      const index = keys.indexOf(normalizeKey(alias));
      if (index !== -1) {
        fields[field] = index;
        break;
      }
    }
  }
  const subIds = keys.flatMap((key, index) => (isSubIdColumn(key) ? [index] : []));
  const missing = REQUIRED.filter((field) => fields[field] === undefined);
  return { map: { fields, subIds }, missing };
}

// ---------------------------------------------------------------------------
//  rows → ConversionRecord (รวมแถวของออเดอร์เดียวกัน)
// ---------------------------------------------------------------------------

interface ParsedRow {
  row: number;
  platform: Platform;
  orderId: string;
  subId: string | null;
  orderAmount: number;
  commission: number;
  status: ConversionStatus;
  orderedAt: Date;
  settledAt: Date | null;
  raw: Record<string, string>;
}

export interface CsvParseResult {
  totalRows: number;
  records: ConversionRecord[];
  errors: RowError[];
  /** ข้อผิดพลาดระดับไฟล์ (ไม่มีคอลัมน์ที่จำเป็น / ไฟล์ว่าง / แถวเกิน) — มีค่า = ไม่นำเข้าอะไรเลย */
  fatal: string | null;
}

const MAX_RAW_ROWS_PER_ORDER = 20;

export function csvToConversionRecords(text: string, defaultPlatform: Platform): CsvParseResult {
  const [headers, ...body] = parseCsv(text);
  if (!headers || body.length === 0) return { totalRows: 0, records: [], errors: [], fatal: "ไฟล์ว่าง หรือมีแต่หัวตาราง" };
  if (body.length > MAX_CSV_ROWS) {
    return { totalRows: body.length, records: [], errors: [], fatal: `ไฟล์มี ${body.length} แถว — นำเข้าได้ไม่เกิน ${MAX_CSV_ROWS} แถวต่อครั้ง` };
  }

  const { map, missing } = mapColumns(headers);
  if (missing.length > 0) {
    return {
      totalRows: body.length,
      records: [],
      errors: [],
      fatal: `ไม่พบคอลัมน์ที่จำเป็น: ${missing.map((f) => FIELD_LABEL[f]).join(", ")} — ดูชื่อคอลัมน์ที่รองรับในไฟล์ตัวอย่าง`,
    };
  }

  const errors: RowError[] = [];
  const parsed: ParsedRow[] = [];
  const cell = (cells: string[], field: Field): string => {
    const index = map.fields[field];
    return index === undefined ? "" : (cells[index] ?? "").trim();
  };

  body.forEach((cells, i) => {
    const row = i + 2; // แถว 1 = header
    const orderId = cell(cells, "orderId");
    const fail = (message: string) => errors.push({ row, orderId: orderId || null, message });

    if (!orderId) return fail("ไม่มี Order ID");
    if (orderId.length > 128) return fail("Order ID ยาวเกิน 128 ตัวอักษร");
    if (!ORDER_ID_PATTERN.test(orderId)) return fail("Order ID ต้องขึ้นต้นด้วยตัวอักษรหรือตัวเลข");

    const platformText = cell(cells, "platform");
    const platform = platformText ? normalizePlatform(platformText) : defaultPlatform;
    if (!platform) return fail(`ไม่รู้จักแพลตฟอร์ม "${platformText}"`);

    const commission = parseMoney(cell(cells, "commission"));
    if (commission === null) return fail(`ค่าคอมมิชชันไม่ถูกต้อง "${cell(cells, "commission")}"`);

    const amountText = cell(cells, "orderAmount");
    const orderAmount = amountText ? parseMoney(amountText) : "0.00";
    if (orderAmount === null) return fail(`ยอดสั่งซื้อไม่ถูกต้อง "${amountText}"`);

    const statusText = cell(cells, "status");
    const status = statusText ? normalizeStatus(statusText) : "PENDING";
    if (!status) return fail(`ไม่รู้จักสถานะ "${statusText}" (ใช้ได้ เช่น Pending, Completed, Cancelled)`);

    const orderedAt = parseDateTime(cell(cells, "orderedAt"));
    if (!orderedAt) return fail(`วันเวลาสั่งซื้อไม่ถูกต้อง "${cell(cells, "orderedAt")}"`);

    const settledText = cell(cells, "settledAt");
    const settledAt = settledText ? parseDateTime(settledText) : null;

    const subId = map.subIds.map((index) => (cells[index] ?? "").trim()).filter(Boolean).join("-") || null;

    const raw: Record<string, string> = {};
    headers.forEach((header, index) => {
      const value = (cells[index] ?? "").trim();
      // เก็บข้อมูลดิบไว้ตรวจสอบ — กันสูตร (=, +, -, @) ไว้ก่อน เผื่อมีการ export ภายหลัง
      if (value) raw[neutralizeFormula(header.trim().slice(0, 64))] = neutralizeFormula(value.slice(0, 500));
    });

    parsed.push({
      row,
      platform,
      orderId,
      subId,
      orderAmount: Number(orderAmount),
      commission: Number(commission),
      status,
      orderedAt,
      settledAt,
      raw,
    });
  });

  return { totalRows: body.length, records: groupByOrder(parsed), errors, fatal: null };
}

/**
 * รวมแถวรายสินค้าของออเดอร์เดียวกัน
 * - ยอดเงิน: รวมเฉพาะแถวที่ไม่ถูกยกเลิก (ถ้ายกเลิกทั้งหมด → รวมทุกแถวเพื่อเก็บยอดไว้ดู)
 * - สถานะ: มีแถวรอยืนยัน → PENDING, ไม่งั้นมีแถวอนุมัติ → APPROVED, ไม่งั้น REJECTED
 */
function groupByOrder(rows: ParsedRow[]): ConversionRecord[] {
  const groups = new Map<string, ParsedRow[]>();
  for (const row of rows) {
    const key = `${row.platform}|${row.orderId}`;
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }

  return [...groups.values()].flatMap((items) => {
    const first = items[0];
    if (!first) return [];
    const live = items.filter((r) => r.status !== "REJECTED");
    const counted = live.length > 0 ? live : items;
    const sum = (pick: (r: ParsedRow) => number) => counted.reduce((total, r) => total + pick(r), 0).toFixed(2);
    const status: ConversionStatus = items.some((r) => r.status === "PENDING")
      ? "PENDING"
      : items.some((r) => r.status === "APPROVED")
        ? "APPROVED"
        : "REJECTED";
    const settled = items.map((r) => r.settledAt).filter((d): d is Date => d !== null);

    const record: ConversionRecord = {
      platform: first.platform,
      externalOrderId: first.orderId,
      subId: items.find((r) => r.subId)?.subId ?? null,
      clickLogId: null,
      productId: null,
      articleId: null,
      orderAmount: sum((r) => r.orderAmount),
      commissionAmount: sum((r) => r.commission),
      status,
      orderedAt: new Date(Math.min(...items.map((r) => r.orderedAt.getTime()))),
      settledAt: settled.length > 0 ? new Date(Math.max(...settled.map((d) => d.getTime()))) : null,
      rawPayload: {
        source: "csv",
        rows: items.slice(0, MAX_RAW_ROWS_PER_ORDER).map((r) => ({ row: r.row, ...r.raw })),
        ...(items.length > MAX_RAW_ROWS_PER_ORDER ? { truncatedRows: items.length - MAX_RAW_ROWS_PER_ORDER } : {}),
      },
    };
    return [record];
  });
}

// ---------------------------------------------------------------------------
//  Template
// ---------------------------------------------------------------------------

export const TEMPLATE_HEADERS = [
  "Order ID",
  "Sub ID",
  "Platform",
  "Order Amount",
  "Commission",
  "Status",
  "Order Time",
  "Complete Time",
] as const;

function csvCell(raw: string): string {
  const value = neutralizeFormula(raw);
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function buildCsv(rows: ReadonlyArray<ReadonlyArray<string>>): string {
  // BOM ให้ Excel เปิดภาษาไทยถูก
  return `﻿${rows.map((r) => r.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
