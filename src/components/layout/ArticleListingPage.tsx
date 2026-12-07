import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import type { BreadcrumbItem } from "@/components/layout/Breadcrumbs";
import { ListingLayout } from "@/components/layout/ListingLayout";
import { ArticleGrid } from "@/components/article/ArticleGrid";
import { JsonLd } from "@/components/seo/JsonLd";
import { Pagination } from "@/components/ui/Pagination";
import type { ArticleCardData } from "@/lib/queries/articles";
import type { Paginated } from "@/lib/pagination";
import { collectionPageJsonLd, withPageSuffix } from "@/lib/seo";

interface ArticleListingPageProps {
  title: string;
  description: string;
  basePath: string;
  breadcrumbs: BreadcrumbItem[];
  data: Paginated<ArticleCardData>;
  eyebrow?: string;
  emptyMessage?: string;
  headerAction?: ReactNode;
}

/** หน้ารวมบทความแบบแบ่งหน้า — ใช้ร่วมกันใน all-latest, reviews, promotion, หมวดหมู่, แท็ก */
export function ArticleListingPage({
  title,
  description,
  basePath,
  breadcrumbs,
  data,
  eyebrow,
  emptyMessage,
  headerAction,
}: ArticleListingPageProps) {
  // หน้าเกินจำนวนจริง → 404 (กัน soft-404 ใน Search Console)
  if (data.page > data.totalPages) notFound();

  return (
    <ListingLayout
      title={withPageSuffix(title, data.page)}
      description={data.page === 1 ? description : null}
      breadcrumbs={breadcrumbs}
      eyebrow={eyebrow}
      headerAction={headerAction}
    >
      <JsonLd data={collectionPageJsonLd({ name: title, description, path: basePath })} />
      <ArticleGrid articles={data.items} priorityCount={1} emptyMessage={emptyMessage} />
      <Pagination basePath={basePath} page={data.page} totalPages={data.totalPages} />
    </ListingLayout>
  );
}
