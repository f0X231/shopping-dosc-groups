import "server-only";
import type { ConversionStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { parseSubId } from "./sub-id";
import type { ConversionRecord } from "./types";

/**
 * บันทึกออเดอร์ลง AffiliateConversion (ใช้ร่วมกันทั้ง CSV import และ Webhook)
 *
 * Attribution (หาว่าออเดอร์มาจากคลิก/บทความ/สินค้าไหน):
 *   clickLogId ที่ส่งมาตรง ?? ถอดจาก Sub-ID → ClickLog → productId, articleId, Product.ownerId
 *   ไม่พบคลิก → ใช้ productId/articleId ที่ส่งมา (หรือ articleId จาก Sub-ID) ถ้ามีอยู่จริงใน DB
 *
 * Upsert ตาม [platform, externalOrderId] — รันซ้ำได้ (import ไฟล์เดิมซ้ำ = unchanged):
 *   - ออเดอร์ที่ปิดแล้ว (APPROVED/REJECTED) จะไม่ถูกย้อนกลับเป็น PENDING จากรายงานเก่า
 *   - attribution เดิมไม่ถูกเขียนทับ (เติมเฉพาะช่องที่ยังว่าง)
 *   - settledAt: ใช้ค่าที่ส่งมา → ไม่มีแต่สถานะปิดแล้ว → ค่าเดิม หรือเวลาปัจจุบัน
 */

const CHUNK_SIZE = 200;

export interface IngestResult {
  created: number;
  updated: number;
  unchanged: number;
  attributed: number;
}

interface Attribution {
  clickLogId: bigint | null;
  productId: number | null;
  articleId: number | null;
  ownerId: number | null;
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function resolveAttributions(records: readonly ConversionRecord[]): Promise<Attribution[]> {
  const parsed = records.map((r) => {
    const sub = parseSubId(r.subId);
    return { clickLogId: r.clickLogId ?? sub.clickLogId, articleId: r.articleId ?? sub.articleId, productId: r.productId };
  });

  const clickIds = [...new Set(parsed.flatMap((p) => (p.clickLogId === null ? [] : [p.clickLogId])))];
  const clicks = new Map<string, { id: bigint; productId: number; articleId: number | null; ownerId: number | null }>();
  for (const ids of chunk(clickIds, 1000)) {
    const rows = await prisma.clickLog.findMany({
      where: { id: { in: ids } },
      select: { id: true, productId: true, articleId: true, product: { select: { ownerId: true } } },
    });
    for (const row of rows) {
      clicks.set(row.id.toString(), { id: row.id, productId: row.productId, articleId: row.articleId, ownerId: row.product.ownerId });
    }
  }

  // ตัวเลือกสำรองเมื่อไม่พบคลิก — ต้องมีอยู่จริง (กัน FK error และค่าที่ถูกปลอม)
  const fallbackProductIds = [...new Set(parsed.flatMap((p) => (p.productId === null ? [] : [p.productId])))];
  const fallbackArticleIds = [...new Set(parsed.flatMap((p) => (p.articleId === null ? [] : [p.articleId])))];
  const [products, articles] = await Promise.all([
    fallbackProductIds.length
      ? prisma.product.findMany({ where: { id: { in: fallbackProductIds } }, select: { id: true, ownerId: true } })
      : [],
    fallbackArticleIds.length ? prisma.article.findMany({ where: { id: { in: fallbackArticleIds } }, select: { id: true } }) : [],
  ]);
  const productOwner = new Map(products.map((p) => [p.id, p.ownerId]));
  const articleSet = new Set(articles.map((a) => a.id));

  return parsed.map((p) => {
    const click = p.clickLogId === null ? undefined : clicks.get(p.clickLogId.toString());
    if (click) {
      return {
        clickLogId: click.id,
        productId: click.productId,
        // ClickLog.articleId ว่างได้ (คลิกจากหน้า catalog) → ใช้ articleId จาก Sub-ID ถ้ามีจริง
        articleId: click.articleId ?? (p.articleId !== null && articleSet.has(p.articleId) ? p.articleId : null),
        ownerId: click.ownerId,
      };
    }
    const productId = p.productId !== null && productOwner.has(p.productId) ? p.productId : null;
    return {
      clickLogId: null,
      productId,
      articleId: p.articleId !== null && articleSet.has(p.articleId) ? p.articleId : null,
      ownerId: productId === null ? null : (productOwner.get(productId) ?? null),
    };
  });
}

const EMPTY_ATTRIBUTION: Attribution = { clickLogId: null, productId: null, articleId: null, ownerId: null };

const isFinal = (status: ConversionStatus) => status !== "PENDING";

export async function ingestConversions(input: readonly ConversionRecord[]): Promise<IngestResult> {
  // ออเดอร์ซ้ำใน batch เดียวกัน → ใช้ตัวสุดท้าย
  const byKey = new Map<string, ConversionRecord>();
  for (const r of input) byKey.set(`${r.platform}|${r.externalOrderId}`, r);
  const records = [...byKey.values()];
  const result: IngestResult = { created: 0, updated: 0, unchanged: 0, attributed: 0 };
  if (records.length === 0) return result;

  const attributions = await resolveAttributions(records);
  result.attributed = attributions.filter((a) => a.clickLogId !== null).length;

  const pairs = records.map((record, i) => ({ record, attribution: attributions[i] ?? EMPTY_ATTRIBUTION }));
  for (const batch of chunk(pairs, CHUNK_SIZE)) {
    const existingRows = await prisma.affiliateConversion.findMany({
      where: { OR: batch.map(({ record }) => ({ platform: record.platform, externalOrderId: record.externalOrderId })) },
      select: {
        id: true,
        platform: true,
        externalOrderId: true,
        status: true,
        orderAmount: true,
        commissionAmount: true,
        orderedAt: true,
        settledAt: true,
        clickLogId: true,
        productId: true,
        articleId: true,
        ownerId: true,
      },
    });
    const existing = new Map(existingRows.map((e) => [`${e.platform}|${e.externalOrderId}`, e]));
    const now = new Date();
    const ops: Prisma.PrismaPromise<unknown>[] = [];

    for (const { record, attribution } of batch) {
      const current = existing.get(`${record.platform}|${record.externalOrderId}`);

      if (!current) {
        ops.push(
          prisma.affiliateConversion.upsert({
            where: { platform_externalOrderId: { platform: record.platform, externalOrderId: record.externalOrderId } },
            create: {
              platform: record.platform,
              externalOrderId: record.externalOrderId,
              orderAmount: record.orderAmount,
              commissionAmount: record.commissionAmount,
              status: record.status,
              orderedAt: record.orderedAt,
              settledAt: record.settledAt ?? (isFinal(record.status) ? now : null),
              ...(record.rawPayload === null ? {} : { rawPayload: record.rawPayload }),
              ...attribution,
            },
            update: {}, // ถูกสร้างพร้อมกันจาก request อื่น — ปล่อยให้รอบหน้า sync
          }),
        );
        result.created++;
        continue;
      }

      // รายงานเก่า (PENDING) มาหลังจากออเดอร์ปิดแล้ว → คงสถานะ/ยอดเดิม แค่เติม attribution ที่ขาด
      const stale = isFinal(current.status) && record.status === "PENDING";
      const status = stale ? current.status : record.status;
      const orderAmount = stale ? current.orderAmount.toFixed(2) : record.orderAmount;
      const commissionAmount = stale ? current.commissionAmount.toFixed(2) : record.commissionAmount;
      const settledAt = stale
        ? current.settledAt
        : isFinal(status)
          ? (record.settledAt ?? current.settledAt ?? now)
          : null;
      const fill = {
        clickLogId: current.clickLogId ?? attribution.clickLogId,
        productId: current.productId ?? attribution.productId,
        articleId: current.articleId ?? attribution.articleId,
        ownerId: current.ownerId ?? attribution.ownerId,
      };

      const changed =
        status !== current.status ||
        orderAmount !== current.orderAmount.toFixed(2) ||
        commissionAmount !== current.commissionAmount.toFixed(2) ||
        (settledAt?.getTime() ?? null) !== (current.settledAt?.getTime() ?? null) ||
        (!stale && record.orderedAt.getTime() !== current.orderedAt.getTime()) ||
        fill.clickLogId !== current.clickLogId ||
        fill.productId !== current.productId ||
        fill.articleId !== current.articleId ||
        fill.ownerId !== current.ownerId;

      if (!changed) {
        result.unchanged++;
        continue;
      }

      ops.push(
        prisma.affiliateConversion.update({
          where: { id: current.id },
          data: {
            status,
            orderAmount,
            commissionAmount,
            settledAt,
            ...(stale ? {} : { orderedAt: record.orderedAt }),
            ...(stale || record.rawPayload === null ? {} : { rawPayload: record.rawPayload }),
            ...fill,
          },
        }),
      );
      result.updated++;
    }

    if (ops.length > 0) await prisma.$transaction(ops);
  }

  return result;
}
