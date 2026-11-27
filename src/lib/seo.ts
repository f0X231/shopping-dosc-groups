import type { Metadata } from "next";

export const siteConfig = {
  name: "Shopping Dosc Groups",
  locale: "th_TH",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  defaultDescription: "รีวิวสินค้า จัดอันดับของดี โปรโมชั่น และโค้ดส่วนลดล่าสุด",
  defaultOgImage: "/og-default.jpg",
} as const;

export function absoluteUrl(path: string): string {
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** path ของบทความ — ใช้ที่เดียวทั้ง Link, canonical และ sitemap */
export function articlePath(categorySlug: string, articleId: number): string {
  return `/shopping/${categorySlug}/${articleId}`;
}

/** tag slug ภาษาไทยต้อง encode ใน URL */
export function tagPath(tagSlug: string): string {
  return `/shopping/tags/${encodeURIComponent(tagSlug)}`;
}

/** ลิงก์ affiliate ผ่าน click tracker */
export function goPath(productId: number, articleId?: number): string {
  return articleId ? `/go/${productId}?a=${articleId}` : `/go/${productId}`;
}

interface BuildMetadataInput {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  type?: "website" | "article";
  publishedTime?: Date | null;
  modifiedTime?: Date | null;
  noIndex?: boolean;
}

export function buildMetadata(input: BuildMetadataInput): Metadata {
  const description = input.description ?? siteConfig.defaultDescription;
  const image = input.image ?? siteConfig.defaultOgImage;
  const url = absoluteUrl(input.path);

  return {
    title: input.title,
    description,
    alternates: { canonical: url },
    robots: input.noIndex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: input.title,
      description,
      url,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      images: [{ url: image }],
      ...(input.type === "article"
        ? {
            type: "article" as const,
            publishedTime: input.publishedTime?.toISOString(),
            modifiedTime: input.modifiedTime?.toISOString(),
          }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title: input.title, description, images: [image] },
  };
}

interface ArticleJsonLdInput {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  publishedAt?: Date | null;
  updatedAt: Date;
  authorName?: string | null;
}

export function articleJsonLd(input: ArticleJsonLdInput): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description ?? undefined,
    image: input.image ? [absoluteUrl(input.image)] : undefined,
    datePublished: input.publishedAt?.toISOString(),
    dateModified: input.updatedAt.toISOString(),
    mainEntityOfPage: absoluteUrl(input.path),
    author: { "@type": "Person", name: input.authorName ?? siteConfig.name },
    publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
  };
}

export function breadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
