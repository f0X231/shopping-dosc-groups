"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { ArticleCard } from "@/components/article/ArticleCard";
import { usePreferences } from "@/components/personalization/use-preferences";
import { ProductCatalogCard } from "@/components/product/ProductCatalogCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CATEGORIES } from "@/lib/constants/categories";
import { topCategories } from "@/lib/client-preferences";
import type { ArticleCardData } from "@/lib/queries/articles";
import type { ProductCardData } from "@/lib/queries/products";

type ApiArticle = Omit<ArticleCardData, "publishedAt"> & { publishedAt: string | null };
interface ApiResponse {
  articles: ApiArticle[];
  products: ProductCardData[];
}

const CATEGORY_NAME = new Map<string, string>(CATEGORIES.map((c) => [c.slug, c.name]));

/**
 * "แนะนำสำหรับคุณ" — server render บทความยอดนิยม (fallback, SEO ได้)
 * แล้ว client สลับเป็นเนื้อหาตามหมวดที่สนใจจาก localStorage (หรือที่ hydrate จาก DB)
 */
export function PersonalizedSection({ fallback }: { fallback: ArticleCardData[] }) {
  const prefs = usePreferences();
  const categories = useMemo(() => topCategories(prefs, 3), [prefs]);
  const key = categories.join(",");
  const [data, setData] = useState<{ key: string; articles: ArticleCardData[]; products: ProductCardData[] } | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/recommendations?c=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((res) => (res.ok ? (res.json() as Promise<ApiResponse>) : null))
      .then((json) => {
        if (!json) return;
        setData({
          key,
          articles: json.articles.map((a) => ({ ...a, publishedAt: a.publishedAt ? new Date(a.publishedAt) : null })),
          products: json.products,
        });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [key]);

  const personalized = key !== "" && data?.key === key && data.articles.length > 0;
  const articles = personalized ? data.articles : fallback;
  const products = personalized ? data.products : [];
  if (articles.length === 0) return null;

  return (
    <section aria-label="แนะนำสำหรับคุณ" aria-live="polite">
      <SectionHeading title="แนะนำสำหรับคุณ" />
      <p className="-mt-2 mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Sparkles className="size-4 text-primary" aria-hidden />
        {personalized
          ? `จากหมวดที่คุณสนใจ: ${categories.map((s) => CATEGORY_NAME.get(s) ?? s).join(", ")}`
          : "บทความยอดนิยม — อ่านต่อหรือกดดูสินค้า แล้วเราจะแนะนำให้ตรงใจขึ้น"}
      </p>
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {articles.slice(0, 6).map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
      {products.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCatalogCard key={product.id} product={product} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
