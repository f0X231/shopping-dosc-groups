import "server-only";
import type { ArticleType, Platform, Prisma } from "@/generated/prisma/client";
import type { ProductPickerItem } from "@/actions/article.actions";
import { prisma } from "@/lib/prisma";
import { type Paginated, toPaginated } from "@/lib/pagination";

/**
 * Query ของหลังบ้าน — ไม่กรอง published (แอดมินเห็นทุกอย่าง) และไม่ใช้ React cache
 * ผู้เรียกต้องผ่าน requireRole() มาแล้ว (อยู่ใต้ (protected)/layout.tsx + page)
 */

const ADMIN_PAGE_SIZE = 20;

export async function getFormOptions() {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.brand.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return { categories, brands };
}

export type FormOptions = Awaited<ReturnType<typeof getFormOptions>>;

// ---------------------------------------------------------------------------
//  Articles
// ---------------------------------------------------------------------------

export interface ArticleListFilters {
  q?: string;
  type?: ArticleType;
  status?: "published" | "draft";
  categoryId?: number;
  /** WRITER: เห็นเฉพาะบทความของตัวเอง */
  authorId?: number;
  page: number;
}

export async function listArticles(filters: ArticleListFilters) {
  const where: Prisma.ArticleWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            ...(/^\d{7,10}$/.test(filters.q) ? [{ id: Number(filters.q) }] : []),
          ],
        }
      : {}),
    ...(filters.type ? { type: filters.type } : {}),
    ...(filters.status ? { published: filters.status === "published" } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.authorId ? { authorId: filters.authorId } : {}),
  };

  const [items, total] = await prisma.$transaction([
    prisma.article.findMany({
      where,
      select: {
        id: true,
        title: true,
        type: true,
        published: true,
        publishedAt: true,
        isFeatured: true,
        viewCount: true,
        updatedAt: true,
        authorId: true,
        category: { select: { name: true, slug: true } },
        author: { select: { name: true } },
        updatedBy: { select: { name: true } },
        _count: { select: { products: true, clickLogs: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    prisma.article.count({ where }),
  ]);
  return toPaginated(items, total, filters.page, ADMIN_PAGE_SIZE);
}

export async function getArticleForEdit(id: number) {
  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: { select: { slug: true } },
      author: { select: { name: true } },
      updatedBy: { select: { name: true } },
      tags: { select: { tag: { select: { name: true } } } },
      products: {
        orderBy: { sortOrder: "asc" },
        select: {
          highlight: true,
          note: true,
          product: {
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
          },
        },
      },
    },
  });
  if (!article) return null;

  const products: ProductPickerItem[] = article.products.map(({ product: p }) => ({
    id: p.id,
    name: p.name,
    price: p.price.toString(),
    originalPrice: p.originalPrice?.toString() ?? null,
    platform: p.platform,
    imageUrl: p.imageUrl,
    brandName: p.brand?.name ?? null,
    isActive: p.isActive,
  }));

  return {
    ...article,
    tags: article.tags.map((t) => t.tag.name),
    productMeta: article.products.map((ap) => ({ productId: ap.product.id, highlight: ap.highlight, note: ap.note })),
    pickerProducts: products,
  };
}

// ---------------------------------------------------------------------------
//  Products
// ---------------------------------------------------------------------------

export async function listProducts(filters: { q?: string; platform?: Platform; page: number }): Promise<
  Paginated<{
    id: number;
    name: string;
    price: string;
    originalPrice: string | null;
    platform: Platform;
    sku: string | null;
    isActive: boolean;
    clickCount: number;
    brandName: string | null;
    articleCount: number;
    offerCount: number;
    updatedAt: Date;
    authorName: string | null;
    updatedByName: string | null;
  }>
> {
  const where: Prisma.ProductWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { name: { contains: filters.q, mode: "insensitive" } },
            { sku: { contains: filters.q, mode: "insensitive" } },
            ...(/^\d{1,9}$/.test(filters.q) ? [{ id: Number(filters.q) }] : []),
          ],
        }
      : {}),
    ...(filters.platform ? { platform: filters.platform } : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        price: true,
        originalPrice: true,
        platform: true,
        sku: true,
        isActive: true,
        clickCount: true,
        updatedAt: true,
        brand: { select: { name: true } },
        author: { select: { name: true } },
        updatedBy: { select: { name: true } },
        _count: { select: { articles: true, offers: { where: { isActive: true } } } },
      },
      orderBy: { updatedAt: "desc" },
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    prisma.product.count({ where }),
  ]);

  const items = rows.map(({ brand, author, updatedBy, _count, price, originalPrice, ...p }) => ({
    ...p,
    authorName: author?.name ?? null,
    updatedByName: updatedBy?.name ?? null,
    price: price.toString(),
    originalPrice: originalPrice?.toString() ?? null,
    brandName: brand?.name ?? null,
    articleCount: _count.articles,
    offerCount: _count.offers,
  }));
  return toPaginated(items, total, filters.page, ADMIN_PAGE_SIZE);
}

export async function getProductForEdit(id: number) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      author: { select: { name: true } },
      updatedBy: { select: { name: true } },
      offers: { orderBy: [{ price: "asc" }, { id: "asc" }] },
    },
  });
  if (!product) return null;
  return {
    ...product,
    price: product.price.toString(),
    originalPrice: product.originalPrice?.toString() ?? null,
    offers: product.offers.map((o) => ({
      ...o,
      price: o.price.toString(),
      originalPrice: o.originalPrice?.toString() ?? null,
    })),
  };
}

// ---------------------------------------------------------------------------
//  Brands & Coupons
// ---------------------------------------------------------------------------

export async function listBrands() {
  return prisma.brand.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      isFeatured: true,
      sortOrder: true,
      _count: { select: { products: true, articles: true, coupons: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}

export async function getBrandForEdit(id: number) {
  return prisma.brand.findUnique({ where: { id } });
}

export async function listCoupons() {
  const rows = await prisma.coupon.findMany({
    select: {
      id: true,
      code: true,
      title: true,
      discountType: true,
      discountValue: true,
      platform: true,
      isActive: true,
      startsAt: true,
      expiresAt: true,
      brand: { select: { name: true } },
    },
    orderBy: [{ isActive: "desc" }, { expiresAt: "asc" }],
  });
  return rows.map((c) => ({ ...c, discountValue: c.discountValue?.toString() ?? null }));
}

export async function getCouponForEdit(id: number) {
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) return null;
  const money = (v: { toString(): string } | null) => v?.toString() ?? null;
  return {
    ...coupon,
    discountValue: money(coupon.discountValue),
    minSpend: money(coupon.minSpend),
    maxDiscount: money(coupon.maxDiscount),
  };
}

// ---------------------------------------------------------------------------
//  Users
// ---------------------------------------------------------------------------

export async function listUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { articlesAuthored: true } },
    },
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
  });
}

export async function getUserForEdit(id: number) {
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, email: true, name: true, role: true, isActive: true },
  });
}
