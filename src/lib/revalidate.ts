import "server-only";
import { revalidatePath } from "next/cache";
import type { ArticleType } from "@/generated/prisma/client";
import { CACHE_TAGS, invalidateTags } from "@/lib/data-cache";
import { articlePath, brandPath, categoryPath, tagPath } from "@/lib/seo";

/** ข้อมูลที่ต้องใช้คำนวณหน้าที่ได้รับผลกระทบจากบทความหนึ่งชิ้น */
export interface ArticleRevalidateInfo {
  id: number;
  type: ArticleType;
  category: { slug: string };
  brand: { slug: string } | null;
  tags: { tag: { slug: string } }[];
}

export const articleRevalidateSelect = {
  id: true,
  type: true,
  category: { select: { slug: true } },
  brand: { select: { slug: true } },
  tags: { select: { tag: { select: { slug: true } } } },
} as const;

const TYPE_PATH: Record<ArticleType, string | null> = {
  REVIEW: "/shopping/reviews",
  PROMOTION: "/shopping/promotion",
  GUIDE: null,
};

/** revalidate หน้าทั้งหมดที่แสดงบทความนี้ — ส่งทั้งข้อมูลก่อนและหลังแก้ (เผื่อย้ายหมวด/แท็ก) */
export function revalidateArticle(...infos: Array<ArticleRevalidateInfo | null>): void {
  const paths = new Set<string>(["/shopping", "/shopping/all-latest", "/sitemap.xml"]);
  for (const info of infos) {
    if (!info) continue;
    paths.add(articlePath(info.category.slug, info.id));
    paths.add(categoryPath(info.category.slug));
    const typePath = TYPE_PATH[info.type];
    if (typePath) paths.add(typePath);
    if (info.brand) paths.add(brandPath(info.brand.slug));
    info.tags.forEach(({ tag }) => paths.add(tagPath(tag.slug)));
  }
  paths.forEach((p) => revalidatePath(p));
  // Data Cache: บทความยอดนิยม/ปักหมุด, แท็กยอดนิยม, คำแนะนำ — ต้องหมดอายุพร้อมหน้า ไม่งั้นหน้าที่ render ใหม่จะได้ข้อมูลเก่า
  invalidateTags(CACHE_TAGS.articles, CACHE_TAGS.tags);
}

/** สินค้าเปลี่ยน (ราคา/ลิงก์/สถานะ) → ทุกหน้าบทความและหน้าแบรนด์ที่อาจแสดงสินค้านั้น */
export function revalidateProducts(): void {
  revalidatePath("/shopping/[category]/[id]", "page");
  revalidatePath("/shopping/mall/[brand]", "page");
  revalidatePath("/shopping/mall");
  invalidateTags(CACHE_TAGS.products);
}

export function revalidateBrands(): void {
  revalidatePath("/shopping");
  revalidatePath("/shopping/mall");
  revalidatePath("/shopping/mall/[brand]", "page");
  revalidatePath("/shopping/coupon");
  revalidatePath("/shopping/[category]/[id]", "page");
  revalidatePath("/sitemap.xml");
  invalidateTags(CACHE_TAGS.brands, CACHE_TAGS.products);
}

export function revalidateCoupons(): void {
  revalidatePath("/shopping/coupon");
  revalidatePath("/shopping/mall/[brand]", "page");
}

/**
 * ยอดขาย (AffiliateConversion) เปลี่ยน — กระทบเฉพาะหลังบ้าน (หน้าร้านไม่แสดงยอดขาย)
 * หน้า admin เป็น force-dynamic อยู่แล้ว; เรียกเพื่อล้าง Router Cache ฝั่ง client หลัง action
 */
export function revalidateConversions(): void {
  revalidatePath("/admin/conversions");
  revalidatePath("/admin/dashboard");
}
