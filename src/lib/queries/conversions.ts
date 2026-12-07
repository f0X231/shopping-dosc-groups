import "server-only";
import type { ConversionStatus, Platform, Prisma } from "@/generated/prisma/client";
import { type Paginated, toPaginated } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";

/**
 * ยอดขายจริง (AffiliateConversion) สำหรับหลังบ้าน — ผู้เรียกต้องผ่าน requireRole(CAN.manageConversions)
 * ตัวเลขทั้งหมด aggregate ใน DB; Decimal แปลงเป็น string ก่อนคืนค่า
 */

const PAGE_SIZE = 30;

export interface ConversionListFilters {
  status?: ConversionStatus;
  platform?: Platform;
  page: number;
}

const conversionRowSelect = {
  id: true,
  externalOrderId: true,
  platform: true,
  orderAmount: true,
  commissionAmount: true,
  status: true,
  orderedAt: true,
  settledAt: true,
  clickLogId: true,
  clickLog: { select: { createdAt: true } },
  product: { select: { id: true, name: true } },
  article: { select: { id: true, title: true, category: { select: { slug: true } } } },
} satisfies Prisma.AffiliateConversionSelect;

export async function listConversions(filters: ConversionListFilters) {
  const where: Prisma.AffiliateConversionWhereInput = {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.platform ? { platform: filters.platform } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.affiliateConversion.findMany({
      where,
      select: conversionRowSelect,
      orderBy: [{ orderedAt: "desc" }, { id: "desc" }],
      take: PAGE_SIZE,
      skip: (filters.page - 1) * PAGE_SIZE,
    }),
    prisma.affiliateConversion.count({ where }),
  ]);

  const items = rows.map((r) => ({
    ...r,
    clickLogId: r.clickLogId?.toString() ?? null,
    orderAmount: r.orderAmount.toFixed(2),
    commissionAmount: r.commissionAmount.toFixed(2),
  }));
  return toPaginated(items, total, filters.page, PAGE_SIZE) satisfies Paginated<(typeof items)[number]>;
}

export type ConversionRow = Awaited<ReturnType<typeof listConversions>>["items"][number];

/** ยอดรวมแยกตามสถานะ (ตามตัวกรองแพลตฟอร์ม) — ใช้ทั้งหน้า conversions และ dashboard */
export async function getConversionTotals(platform?: Platform) {
  const groups = await prisma.affiliateConversion.groupBy({
    by: ["status"],
    where: platform ? { platform } : {},
    _count: { _all: true },
    _sum: { orderAmount: true, commissionAmount: true },
  });
  const empty = { count: 0, orderAmount: "0.00", commissionAmount: "0.00" };
  const byStatus: Record<ConversionStatus, typeof empty> = { PENDING: empty, APPROVED: empty, REJECTED: empty };
  for (const g of groups) {
    byStatus[g.status] = {
      count: g._count._all,
      orderAmount: (g._sum.orderAmount?.toFixed(2) ?? "0.00"),
      commissionAmount: (g._sum.commissionAmount?.toFixed(2) ?? "0.00"),
    };
  }
  return byStatus;
}

const TOP_LIMIT = 5;
/** ยอดที่ยังมีผล = อนุมัติแล้ว + รอยืนยัน (ไม่นับออเดอร์ที่ถูกยกเลิก) */
const LIVE: Prisma.AffiliateConversionWhereInput = { status: { in: ["APPROVED", "PENDING"] } };

/** การ์ด + Top 5 รายได้บน dashboard */
export async function getRevenueStats() {
  const [totals, clickTotal, topArticleGroups, topProductGroups] = await Promise.all([
    getConversionTotals(),
    prisma.clickLog.count(),
    prisma.affiliateConversion.groupBy({
      by: ["articleId"],
      where: { ...LIVE, articleId: { not: null } },
      _sum: { commissionAmount: true, orderAmount: true },
      _count: { _all: true },
      orderBy: { _sum: { commissionAmount: "desc" } },
      take: TOP_LIMIT,
    }),
    prisma.affiliateConversion.groupBy({
      by: ["productId"],
      where: { ...LIVE, productId: { not: null } },
      _sum: { commissionAmount: true, orderAmount: true },
      _count: { _all: true },
      orderBy: { _sum: { commissionAmount: "desc" } },
      take: TOP_LIMIT,
    }),
  ]);

  const articleIds = topArticleGroups.flatMap((g) => (g.articleId === null ? [] : [g.articleId]));
  const productIds = topProductGroups.flatMap((g) => (g.productId === null ? [] : [g.productId]));
  const [articles, products] = await Promise.all([
    prisma.article.findMany({
      where: { id: { in: articleIds } },
      select: { id: true, title: true, published: true, category: { select: { slug: true } } },
    }),
    prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, brand: { select: { name: true } } },
    }),
  ]);
  const articleMap = new Map(articles.map((a) => [a.id, a]));
  const productMap = new Map(products.map((p) => [p.id, p]));

  const topArticles = topArticleGroups.flatMap((g) => {
    const article = g.articleId === null ? undefined : articleMap.get(g.articleId);
    if (!article) return [];
    return [{
      ...article,
      orders: g._count._all,
      orderAmount: g._sum.orderAmount?.toFixed(2) ?? "0.00",
      commissionAmount: g._sum.commissionAmount?.toFixed(2) ?? "0.00",
    }];
  });
  const topProducts = topProductGroups.flatMap((g) => {
    const product = g.productId === null ? undefined : productMap.get(g.productId);
    if (!product) return [];
    return [{
      ...product,
      orders: g._count._all,
      orderAmount: g._sum.orderAmount?.toFixed(2) ?? "0.00",
      commissionAmount: g._sum.commissionAmount?.toFixed(2) ?? "0.00",
    }];
  });

  const liveOrders = totals.APPROVED.count + totals.PENDING.count;
  return {
    /** GMV = ยอดสั่งซื้อที่ไม่ถูกยกเลิก */
    gmv: (Number(totals.APPROVED.orderAmount) + Number(totals.PENDING.orderAmount)).toFixed(2),
    approvedCommission: totals.APPROVED.commissionAmount,
    pendingCommission: totals.PENDING.commissionAmount,
    approvedOrders: totals.APPROVED.count,
    pendingOrders: totals.PENDING.count,
    liveOrders,
    clickTotal,
    /** Conversion Rate = ออเดอร์ (ไม่รวมยกเลิก) ÷ คลิกทั้งหมด × 100 — null ถ้ายังไม่มีคลิก */
    conversionRate: clickTotal > 0 ? (liveOrders / clickTotal) * 100 : null,
    topArticles,
    topProducts,
  };
}
