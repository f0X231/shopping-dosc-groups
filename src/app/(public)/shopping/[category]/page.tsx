import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleListingPage } from "@/components/layout/ArticleListingPage";
import { TrackInterest } from "@/components/personalization/TrackInterest";
import { CATEGORIES, isCategorySlug } from "@/lib/constants/categories";
import { pagePath, parsePage } from "@/lib/pagination";
import { getArticlesByCategory } from "@/lib/queries/articles";
import { getCategoryBySlug } from "@/lib/queries/categories";
import { buildMetadata, categoryPath, withPageSuffix } from "@/lib/seo";

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

/** รองรับเฉพาะ 12 หมวดหลัก — slug อื่นเป็น 404 */
export const dynamicParams = false;

export function generateStaticParams(): Array<{ category: string }> {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

async function loadCategory(slug: string) {
  if (!isCategorySlug(slug)) return null;
  return getCategoryBySlug(slug);
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ category: slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const category = await loadCategory(slug);
  if (!category) notFound();

  const page = parsePage(rawPage);
  return buildMetadata({
    title: withPageSuffix(category.seoTitle ?? `${category.name} รีวิว แนะนำ ซื้ออะไรดี`, page),
    description: category.seoDescription ?? category.description,
    path: pagePath(categoryPath(category.slug), page),
  });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category: slug }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const category = await loadCategory(slug);
  if (!category) notFound();

  const page = parsePage(rawPage);
  const data = await getArticlesByCategory(category.slug, page);
  const basePath = categoryPath(category.slug);

  return (
    <>
    <TrackInterest categorySlug={category.slug} />
    <ArticleListingPage
      eyebrow="หมวดหมู่"
      title={category.name}
      description={category.description ?? `รวมบทความรีวิวและแนะนำสินค้าหมวด${category.name}`}
      basePath={basePath}
      data={data}
      emptyMessage={`ยังไม่มีบทความในหมวด${category.name}`}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: category.name, path: basePath },
      ]}
    />
    </>
  );
}
