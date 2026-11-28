"use server";

import type { Platform, Prisma } from "@/generated/prisma/client";
import { ActionError, handleActionError, ok, parseId, validationError } from "@/lib/action-utils";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { articleRevalidateSelect, revalidateArticle } from "@/lib/revalidate";
import { type ArticleData, articleSchema, toTagSlug } from "@/lib/validations/article";
import type { ActionResult } from "@/types/action-result";
import { collectProductIds } from "@/types/article-content";

type Tx = Prisma.TransactionClient;

function articleFields(data: ArticleData, publishedAt: Date | null) {
  return {
    title: data.title,
    excerpt: data.excerpt,
    content: data.content as unknown as Prisma.InputJsonValue,
    type: data.type,
    categoryId: data.categoryId,
    brandId: data.brandId,
    coverImage: data.coverImage,
    coverImageAlt: data.coverImageAlt,
    seoTitle: data.seoTitle,
    seoDescription: data.seoDescription,
    authorName: data.authorName,
    isFeatured: data.isFeatured,
    published: data.published,
    publishedAt,
  } satisfies Prisma.ArticleUncheckedUpdateInput;
}

/** publish ครั้งแรกโดยไม่ระบุวัน → ใช้เวลาปัจจุบัน; ระบุวันในอนาคต = ตั้งเวลาเผยแพร่ */
function resolvePublishedAt(data: ArticleData, existing: Date | null): Date | null {
  if (data.publishedAt) return data.publishedAt;
  if (data.published) return existing ?? new Date();
  return existing;
}

/**
 * Sync ArticleProduct + ArticleTag
 * - สินค้า: ดึงจาก node affiliateProduct ใน content (ลำดับที่ปรากฏ = sortOrder/อันดับ)
 * - แท็ก: upsert ตาม slug แล้วผูกใหม่ทั้งหมด
 */
async function syncRelations(tx: Tx, articleId: number, data: ArticleData): Promise<void> {
  const productIds = [...collectProductIds(data.content)];
  if (productIds.length > 0) {
    const found = await tx.product.findMany({ where: { id: { in: productIds } }, select: { id: true } });
    const foundIds = new Set(found.map((p) => p.id));
    const missing = productIds.filter((id) => !foundIds.has(id));
    if (missing.length > 0) throw new ActionError(`ไม่พบสินค้า #${missing.join(", #")} — ลบการ์ดสินค้านั้นออกจากเนื้อหา`);
  }

  const meta = new Map(data.productMeta.map((m) => [m.productId, m]));
  await tx.articleProduct.deleteMany({ where: { articleId } });
  if (productIds.length > 0) {
    await tx.articleProduct.createMany({
      data: productIds.map((productId, index) => ({
        articleId,
        productId,
        sortOrder: index + 1,
        highlight: meta.get(productId)?.highlight ?? null,
        note: meta.get(productId)?.note ?? null,
      })),
    });
  }

  const tagIds: number[] = [];
  for (const name of data.tags) {
    const slug = toTagSlug(name);
    const existing = await tx.tag.findFirst({ where: { OR: [{ slug }, { name }] }, select: { id: true } });
    const tag = existing ?? (await tx.tag.create({ data: { name, slug }, select: { id: true } }));
    tagIds.push(tag.id);
  }
  await tx.articleTag.deleteMany({ where: { articleId } });
  if (tagIds.length > 0) {
    await tx.articleTag.createMany({ data: tagIds.map((tagId) => ({ articleId, tagId })), skipDuplicates: true });
  }
}

export async function createArticle(input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireAdmin();
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    const id = await prisma.$transaction(async (tx) => {
      const article = await tx.article.create({
        data: articleFields(data, resolvePublishedAt(data, null)),
        select: { id: true },
      });
      await syncRelations(tx, article.id, data);
      return article.id;
    });

    revalidateArticle(await prisma.article.findUnique({ where: { id }, select: articleRevalidateSelect }));
    return ok({ id });
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateArticle(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  await requireAdmin();
  const articleId = parseId(id);
  if (articleId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    const before = await prisma.article.findUnique({
      where: { id: articleId },
      select: { ...articleRevalidateSelect, publishedAt: true },
    });
    if (!before) return { ok: false, error: "ไม่พบบทความนี้" };

    await prisma.$transaction(async (tx) => {
      await tx.article.update({
        where: { id: articleId },
        data: articleFields(data, resolvePublishedAt(data, before.publishedAt)),
      });
      await syncRelations(tx, articleId, data);
    });

    const after = await prisma.article.findUnique({ where: { id: articleId }, select: articleRevalidateSelect });
    revalidateArticle(before, after);
    return ok({ id: articleId });
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteArticle(id: number): Promise<ActionResult<null>> {
  await requireAdmin();
  const articleId = parseId(id);
  if (articleId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const before = await prisma.article.findUnique({ where: { id: articleId }, select: articleRevalidateSelect });
    if (!before) return { ok: false, error: "ไม่พบบทความนี้" };
    // ArticleTag/ArticleProduct ลบตาม (Cascade), ClickLog.articleId → null (SetNull)
    await prisma.article.delete({ where: { id: articleId } });
    revalidateArticle(before);
    return ok(null);
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleArticlePublished(id: number): Promise<ActionResult<{ published: boolean }>> {
  await requireAdmin();
  const articleId = parseId(id);
  if (articleId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const current = await prisma.article.findUnique({
      where: { id: articleId },
      select: { published: true, publishedAt: true },
    });
    if (!current) return { ok: false, error: "ไม่พบบทความนี้" };

    const published = !current.published;
    const updated = await prisma.article.update({
      where: { id: articleId },
      data: { published, publishedAt: published ? (current.publishedAt ?? new Date()) : current.publishedAt },
      select: articleRevalidateSelect,
    });
    revalidateArticle(updated);
    return ok({ published });
  } catch (error) {
    return handleActionError(error);
  }
}

export async function toggleArticleFeatured(id: number): Promise<ActionResult<{ isFeatured: boolean }>> {
  await requireAdmin();
  const articleId = parseId(id);
  if (articleId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  try {
    const current = await prisma.article.findUnique({ where: { id: articleId }, select: { isFeatured: true } });
    if (!current) return { ok: false, error: "ไม่พบบทความนี้" };
    const updated = await prisma.article.update({
      where: { id: articleId },
      data: { isFeatured: !current.isFeatured },
      select: articleRevalidateSelect,
    });
    revalidateArticle(updated);
    return ok({ isFeatured: !current.isFeatured });
  } catch (error) {
    return handleActionError(error);
  }
}

// ---------------------------------------------------------------------------
//  ค้นหาสินค้าสำหรับ modal "แทรกการ์ดสินค้า"
// ---------------------------------------------------------------------------

export interface ProductPickerItem {
  id: number;
  name: string;
  price: string;
  originalPrice: string | null;
  platform: Platform;
  imageUrl: string | null;
  brandName: string | null;
  isActive: boolean;
}

export async function searchProducts(query: unknown): Promise<ActionResult<ProductPickerItem[]>> {
  await requireAdmin();
  const q = typeof query === "string" ? query.trim().slice(0, 100) : "";
  const asId = /^\d{1,9}$/.test(q) ? Number(q) : null;

  try {
    const rows = await prisma.product.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { brand: { name: { contains: q, mode: "insensitive" } } },
              ...(asId ? [{ id: asId }] : []),
            ],
          }
        : {},
      select: {
        id: true,
        name: true,
        price: true,
        originalPrice: true,
        platform: true,
        imageUrl: true,
        isActive: true,
        brand: { select: { name: true } },
      },
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
      take: 20,
    });

    return ok(
      rows.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price.toString(),
        originalPrice: p.originalPrice?.toString() ?? null,
        platform: p.platform,
        imageUrl: p.imageUrl,
        brandName: p.brand?.name ?? null,
        isActive: p.isActive,
      })),
    );
  } catch (error) {
    return handleActionError(error);
  }
}
