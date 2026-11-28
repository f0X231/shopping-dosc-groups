import type { Metadata } from "next";

export const siteConfig = {
  name: "Shopping Dosc Groups",
  shortName: "Shopping Dosc",
  locale: "th_TH",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  defaultDescription:
    "รีวิวสินค้า จัดอันดับของดีน่าซื้อ โปรโมชั่น และโค้ดส่วนลดล่าสุด จากทีมบรรณาธิการ Shopping Dosc Groups",
  /** สร้างจาก src/app/opengraph-image.tsx */
  defaultOgImage: "/opengraph-image",
} as const;

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? path : `/${path}`}`;
}

// ---------------------------------------------------------------------------
//  Path helpers — ใช้ที่เดียวทั้ง Link, canonical และ sitemap
// ---------------------------------------------------------------------------

export function articlePath(categorySlug: string, articleId: number): string {
  return `/shopping/${categorySlug}/${articleId}`;
}

export function categoryPath(categorySlug: string): string {
  return `/shopping/${categorySlug}`;
}

export function brandPath(brandSlug: string): string {
  return `/shopping/mall/${brandSlug}`;
}

/** tag slug ภาษาไทยต้อง encode ใน URL */
export function tagPath(tagSlug: string): string {
  return `/shopping/tags/${encodeURIComponent(tagSlug)}`;
}

/** ลิงก์ affiliate ผ่าน click tracker */
export function goPath(productId: number, articleId?: number): string {
  return articleId ? `/go/${productId}?a=${articleId}` : `/go/${productId}`;
}

// ---------------------------------------------------------------------------
//  Metadata
// ---------------------------------------------------------------------------

interface BuildMetadataInput {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  imageAlt?: string | null;
  type?: "website" | "article";
  publishedTime?: Date | null;
  modifiedTime?: Date | null;
  tags?: string[];
  noIndex?: boolean;
}

export function buildMetadata(input: BuildMetadataInput): Metadata {
  const description = input.description ?? siteConfig.defaultDescription;
  const image = { url: input.image ?? siteConfig.defaultOgImage, alt: input.imageAlt ?? input.title };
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
      images: [image],
      ...(input.type === "article"
        ? {
            type: "article" as const,
            publishedTime: input.publishedTime?.toISOString(),
            modifiedTime: input.modifiedTime?.toISOString(),
            tags: input.tags,
          }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title: input.title, description, images: [image.url] },
  };
}

/** ต่อท้าย title สำหรับหน้า pagination */
export function withPageSuffix(title: string, page: number): string {
  return page > 1 ? `${title} – หน้า ${page}` : title;
}

// ---------------------------------------------------------------------------
//  JSON-LD (render ด้วย <JsonLd />)
// ---------------------------------------------------------------------------

export type JsonLdObject = Record<string, unknown>;

export function websiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: absoluteUrl("/shopping"),
    inLanguage: "th-TH",
  };
}

export function organizationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.url,
    logo: absoluteUrl("/icon.svg"),
  };
}

export function breadcrumbJsonLd(items: ReadonlyArray<{ name: string; path: string }>): JsonLdObject {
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

interface ArticleJsonLdInput {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  publishedAt?: Date | null;
  updatedAt: Date;
  authorName?: string | null;
  section?: string;
  keywords?: string[];
}

export function articleJsonLd(input: ArticleJsonLdInput): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description ?? undefined,
    image: [absoluteUrl(input.image ?? siteConfig.defaultOgImage)],
    datePublished: input.publishedAt?.toISOString(),
    dateModified: input.updatedAt.toISOString(),
    mainEntityOfPage: absoluteUrl(input.path),
    articleSection: input.section,
    keywords: input.keywords?.length ? input.keywords.join(", ") : undefined,
    inLanguage: "th-TH",
    author: input.authorName
      ? { "@type": "Person", name: input.authorName }
      : { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
    },
  };
}

interface ProductJsonLdInput {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: string;
  brand: { name: string } | null;
}

/**
 * Product schema — ใส่เฉพาะข้อมูลจริง: ไม่มี aggregateRating/review ที่แต่งขึ้น
 * offers.url ชี้หน้าเว็บเรา (anchor ของการ์ดสินค้า) ไม่ใช่ลิงก์ affiliate
 */
export function productJsonLd(product: ProductJsonLdInput, pagePath: string): JsonLdObject {
  return {
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: product.imageUrl ? [absoluteUrl(product.imageUrl)] : undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "THB",
      availability: "https://schema.org/InStock",
      url: `${absoluteUrl(pagePath)}#product-${product.id}`,
    },
  };
}

/** ItemList ของสินค้า — ใช้กับบทความจัดอันดับและหน้าแบรนด์ */
export function productItemListJsonLd(
  products: ReadonlyArray<ProductJsonLdInput>,
  pagePath: string,
  name: string,
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: productJsonLd(product, pagePath),
    })),
  };
}

export function collectionPageJsonLd(input: { name: string; description: string; path: string }): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    inLanguage: "th-TH",
  };
}
