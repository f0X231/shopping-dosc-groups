import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { AffiliateDisclosure } from "@/components/article/AffiliateDisclosure";
import { ArticleGrid } from "@/components/article/ArticleGrid";
import { ArticleHeader } from "@/components/article/ArticleHeader";
import { ArticleTags } from "@/components/article/ArticleTags";
import { TiptapRenderer } from "@/components/article/TiptapRenderer";
import { ViewTracker } from "@/components/article/ViewTracker";
import { TrackInterest } from "@/components/personalization/TrackInterest";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ProductSummary } from "@/components/product/ProductSummary";
import { StickyBuyBar } from "@/components/product/StickyBuyBar";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArticleById, getRelatedArticles } from "@/lib/queries/articles";
import { getProductsByIds } from "@/lib/queries/products";
import {
  articleJsonLd,
  articlePath,
  buildMetadata,
  categoryPath,
  type JsonLdObject,
  productItemListJsonLd,
} from "@/lib/seo";
import { collectProductIds, parseArticleContent } from "@/types/article-content";

export const revalidate = 3600;

type Props = { params: Promise<{ category: string; id: string }> };

const ARTICLE_ID_MIN = 1_000_000;
const INT32_MAX = 2_147_483_647;

/** ไม่ prerender ตอน build — render ครั้งแรกเมื่อมีคนเข้าแล้ว cache (ISR) */
export function generateStaticParams(): Array<{ category: string; id: string }> {
  return [];
}

function parseArticleId(raw: string): number | null {
  if (!/^\d{7,10}$/.test(raw)) return null;
  const id = Number(raw);
  return id >= ARTICLE_ID_MIN && id <= INT32_MAX ? id : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = parseArticleId(rawId);
  const article = id ? await getArticleById(id) : null;
  if (!article) return {};

  const metadata = buildMetadata({
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    path: articlePath(article.category.slug, article.id),
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt,
    tags: article.tags.map((t) => t.name),
  });
  // og:image มาจาก ./opengraph-image.tsx (URL มี hash ที่ Next สร้างเอง) → ไม่กำหนด images เอง
  // twitter:image ไม่ใส่ → Twitter/X ใช้ og:image แทนตามมาตรฐาน
  const { images: _ogImages, ...openGraph } = metadata.openGraph ?? {};
  return {
    ...metadata,
    openGraph,
    twitter: { card: "summary_large_image", title: metadata.title ?? undefined, description: metadata.description ?? undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { category: categorySlug, id: rawId } = await params;
  const id = parseArticleId(rawId);
  if (!id) notFound();

  const article = await getArticleById(id);
  if (!article) notFound();

  const canonicalPath = articlePath(article.category.slug, article.id);
  // หมวดใน URL ไม่ตรงกับหมวดจริง → 308 ไป URL ที่ถูกต้อง (กัน duplicate content)
  if (categorySlug !== article.category.slug) permanentRedirect(canonicalPath);

  const content = parseArticleContent(article.content);
  const entries = new Map(article.products.map((entry) => [entry.product.id, entry]));
  const missingIds = [...collectProductIds(content)].filter((pid) => !entries.has(pid));

  const [extraProducts, related] = await Promise.all([
    getProductsByIds(missingIds),
    getRelatedArticles(article.category.id, article.id, 4),
  ]);

  const products = article.products.map((entry) => entry.product);
  const jsonLd: JsonLdObject[] = [
    articleJsonLd({
      title: article.title,
      description: article.seoDescription ?? article.excerpt,
      path: canonicalPath,
      image: article.coverImage,
      publishedAt: article.publishedAt,
      updatedAt: article.updatedAt,
      authorName: article.authorName,
      section: article.category.name,
      keywords: article.tags.map((t) => t.name),
    }),
  ];
  // Product schema เฉพาะเมื่อบทความมีสินค้าจริง (ไม่มี rating ปลอม — ดู skill seo-storefront)
  if (products.length > 0) {
    jsonLd.push(productItemListJsonLd(products, canonicalPath, `สินค้าในบทความ: ${article.title}`));
  }

  return (
    // มีแถบซื้อลอยบนมือถือ → เว้นที่ด้านล่างไม่ให้บังเนื้อหาท้ายบทความ
    <div className={`mx-auto max-w-7xl px-4 py-6 sm:py-8 ${article.products.length > 0 ? "pb-24 sm:pb-24 md:pb-8" : ""}`}>
      <JsonLd data={jsonLd} />
      <ViewTracker articleId={article.id} />
      <TrackInterest categorySlug={article.category.slug} />

      <article className="mx-auto max-w-3xl">
        <Breadcrumbs
          items={[
            { name: "หน้าแรก", path: "/shopping" },
            { name: article.category.name, path: categoryPath(article.category.slug) },
            { name: article.title, path: canonicalPath },
          ]}
        />
        <ArticleHeader article={article} />
        {products.length > 0 || extraProducts.size > 0 ? <AffiliateDisclosure /> : null}

        <TiptapRenderer
          content={content}
          articleId={article.id}
          entries={entries}
          extraProducts={extraProducts}
        />

        <ProductSummary entries={article.products} articleId={article.id} />
        <ArticleTags tags={article.tags} />
      </article>

      {article.products.length > 0 ? <StickyBuyBar entries={article.products} articleId={article.id} /> : null}

      {related.length > 0 ? (
        <section aria-label="บทความที่เกี่ยวข้อง" className="mt-16 border-t border-border pt-10">
          <SectionHeading title={`บทความอื่นในหมวด${article.category.name}`} href={categoryPath(article.category.slug)} />
          <ArticleGrid articles={related} />
        </section>
      ) : null}
    </div>
  );
}
