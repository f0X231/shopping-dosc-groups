import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl, articlePath, tagPath } from "@/lib/seo";

export const revalidate = 3600; // สร้างใหม่ทุก 1 ชั่วโมง

// Google จำกัด 50,000 URL ต่อ sitemap — เมื่อบทความเกินนี้ให้เปลี่ยนไปใช้ generateSitemaps()
const MAX_ARTICLES = 45_000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, brands, tags, articles] = await Promise.all([
    prisma.category.findMany({ select: { slug: true, updatedAt: true }, orderBy: { sortOrder: "asc" } }),
    prisma.brand.findMany({ select: { slug: true, updatedAt: true } }),
    prisma.tag.findMany({
      where: { articles: { some: { article: { published: true } } } },
      select: {
        slug: true,
        _count: { select: { articles: { where: { article: { published: true, publishedAt: { lte: new Date() } } } } } },
      },
    }),
    prisma.article.findMany({
      where: { published: true, publishedAt: { lte: new Date() } },
      select: { id: true, updatedAt: true, category: { select: { slug: true } } },
      orderBy: { publishedAt: "desc" },
      take: MAX_ARTICLES,
    }),
  ]);

  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/shopping"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: absoluteUrl("/shopping/all-latest"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: absoluteUrl("/shopping/products"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/shopping/reviews"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/shopping/promotion"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/shopping/coupon"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/shopping/mall"), lastModified: now, changeFrequency: "weekly", priority: 0.6 },
  ];

  return [
    ...staticPages,
    ...categories.map((c) => ({
      url: absoluteUrl(`/shopping/${c.slug}`),
      lastModified: c.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...brands.map((b) => ({
      url: absoluteUrl(`/shopping/mall/${b.slug}`),
      lastModified: b.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    // หน้าแท็กที่บทความน้อยกว่า 2 เป็น noindex → ไม่ใส่ใน sitemap (ให้ตรงกับ tags/[tag]/page.tsx)
    ...tags.filter((t) => t._count.articles >= 2).map((t) => ({
      url: absoluteUrl(tagPath(t.slug)),
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })),
    ...articles.map((a) => ({
      url: absoluteUrl(articlePath(a.category.slug, a.id)),
      lastModified: a.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
