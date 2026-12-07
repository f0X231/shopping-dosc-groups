import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { ConversionStatus } from "@/generated/prisma/enums";
import { normalizePlatform, normalizeStatus, ORDER_ID_PATTERN, parseDateTime, parseMoney } from "@/lib/conversions/normalize";
import type { ConversionRecord, RowError } from "@/lib/conversions/types";
import { PLATFORMS } from "./product";

export const CONVERSION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const satisfies readonly ConversionStatus[];

export const conversionStatusSchema = z.enum(CONVERSION_STATUSES, { error: "สถานะไม่ถูกต้อง" });

/** ฟอร์มนำเข้า CSV: แพลตฟอร์มตั้งต้น (ใช้เมื่อไฟล์ไม่มีคอลัมน์ Platform) */
export const importPlatformSchema = z.enum(PLATFORMS, { error: "กรุณาเลือกแพลตฟอร์ม" });

// ---------------------------------------------------------------------------
//  Webhook payload — รับชื่อ field ได้หลายแบบ (camelCase / snake_case / ชื่อของ Marketplace)
// ---------------------------------------------------------------------------

export const MAX_WEBHOOK_ITEMS = 500;

const FIELD_ALIASES = {
  platform: ["platform", "marketplace"],
  externalOrderId: ["externalOrderId", "orderId", "order_id", "orderNumber", "order_sn"],
  subId: ["subId", "sub_id", "aff_sub", "utm_content"],
  clickLogId: ["clickLogId", "click_log_id", "clickId"],
  productId: ["productId", "product_id"],
  articleId: ["articleId", "article_id"],
  orderAmount: ["orderAmount", "order_amount", "purchaseValue", "purchase_value", "gmv", "amount"],
  commissionAmount: ["commissionAmount", "commission_amount", "commission", "payout", "netCommission"],
  status: ["status", "orderStatus", "order_status", "conversionStatus"],
  orderedAt: ["orderedAt", "ordered_at", "orderTime", "order_time", "purchaseTime", "purchase_time"],
  settledAt: ["settledAt", "settled_at", "completeTime", "complete_time", "completedAt"],
} as const;

type WebhookField = keyof typeof FIELD_ALIASES;

function pick(obj: Record<string, unknown>, field: WebhookField): unknown {
  for (const key of FIELD_ALIASES[field]) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== "") return obj[key];
  }
  return undefined;
}

const scalar = z.union([z.string(), z.number()], { error: (iss) => (iss.input === undefined ? "จำเป็นต้องระบุ" : "ต้องเป็นข้อความหรือตัวเลข") });
const optionalPositiveInt = z.coerce.number().int().positive().max(2_147_483_647).optional();

const webhookItemSchema = z.object({
  platform: z.string({ error: "จำเป็นต้องระบุ" }).transform((v, ctx) => {
    const platform = normalizePlatform(v);
    if (!platform) ctx.addIssue({ code: "custom", message: `ไม่รู้จักแพลตฟอร์ม "${v}"` });
    return platform ?? "OTHER";
  }),
  externalOrderId: scalar.transform(String).pipe(z.string().trim().min(1, "จำเป็นต้องระบุ").max(128).regex(ORDER_ID_PATTERN, "ต้องขึ้นต้นด้วยตัวอักษรหรือตัวเลข")),
  subId: z.string().max(255).optional(),
  clickLogId: scalar
    .transform(String)
    .pipe(z.string().regex(/^\d{1,19}$/, "ต้องเป็นตัวเลข"))
    .transform((v) => BigInt(v))
    .optional(),
  productId: optionalPositiveInt,
  articleId: optionalPositiveInt,
  orderAmount: scalar.optional().transform((v, ctx) => {
    if (v === undefined) return "0.00";
    const money = parseMoney(v);
    if (money === null) ctx.addIssue({ code: "custom", message: "รูปแบบไม่ถูกต้อง" });
    return money ?? "0.00";
  }),
  commissionAmount: scalar.transform((v, ctx) => {
    const money = parseMoney(v);
    if (money === null) ctx.addIssue({ code: "custom", message: "รูปแบบไม่ถูกต้อง" });
    return money ?? "0.00";
  }),
  status: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (v === undefined) return "PENDING" as const;
      const status = normalizeStatus(v);
      if (!status) ctx.addIssue({ code: "custom", message: `ไม่รู้จักสถานะ "${v}"` });
      return status ?? "PENDING";
    }),
  orderedAt: scalar.transform((v, ctx) => {
    const date = parseDateTime(v);
    if (!date) ctx.addIssue({ code: "custom", message: "รูปแบบไม่ถูกต้อง" });
    return date ?? new Date(0);
  }),
  settledAt: scalar.optional().transform((v, ctx) => {
    if (v === undefined) return null;
    const date = parseDateTime(v);
    if (!date) ctx.addIssue({ code: "custom", message: "รูปแบบไม่ถูกต้อง" });
    return date;
  }),
});

/**
 * แปลง body ของ webhook (object เดียว / array / { conversions: [...] }) เป็น ConversionRecord
 * คืน null ถ้ารูปแบบ body ผิดทั้งก้อน
 */
export function parseWebhookPayload(body: unknown): { records: ConversionRecord[]; errors: RowError[] } | null {
  const items: unknown[] = Array.isArray(body)
    ? body
    : body !== null && typeof body === "object" && Array.isArray((body as { conversions?: unknown }).conversions)
      ? (body as { conversions: unknown[] }).conversions
      : body !== null && typeof body === "object"
        ? [body]
        : [];
  if (items.length === 0 || items.length > MAX_WEBHOOK_ITEMS) return null;

  const records: ConversionRecord[] = [];
  const errors: RowError[] = [];
  items.forEach((item, index) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      errors.push({ row: index, orderId: null, message: "รายการต้องเป็น object" });
      return;
    }
    const obj = item as Record<string, unknown>;
    const candidate = Object.fromEntries(
      (Object.keys(FIELD_ALIASES) as WebhookField[]).map((field) => [field, pick(obj, field)]),
    );
    const parsed = webhookItemSchema.safeParse(candidate);
    if (!parsed.success) {
      const orderId = candidate.externalOrderId;
      errors.push({
        row: index,
        orderId: typeof orderId === "string" || typeof orderId === "number" ? String(orderId) : null,
        message: parsed.error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join(", "),
      });
      return;
    }
    const d = parsed.data;
    records.push({
      platform: d.platform,
      externalOrderId: d.externalOrderId,
      subId: d.subId ?? null,
      clickLogId: d.clickLogId ?? null,
      productId: d.productId ?? null,
      articleId: d.articleId ?? null,
      orderAmount: d.orderAmount,
      commissionAmount: d.commissionAmount,
      status: d.status,
      orderedAt: d.orderedAt,
      settledAt: d.settledAt,
      rawPayload: { source: "webhook", ...(JSON.parse(JSON.stringify(obj)) as Prisma.InputJsonObject) },
    });
  });
  return { records, errors };
}
