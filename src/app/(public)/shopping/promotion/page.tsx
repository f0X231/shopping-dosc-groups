import type { Metadata } from "next";
import { ArticleListingPage } from "@/components/layout/ArticleListingPage";
import { pagePath, parsePage } from "@/lib/pagination";
import { getLatestArticles } from "@/lib/queries/articles";
import { buildMetadata, withPageSuffix } from "@/lib/seo";

const BASE_PATH = "/shopping/promotion";
const TITLE = "โปรโมชั่น";
const DESCRIPTION = "รวมโปรโมชั่น ดีลลดราคา และแคมเปญช้อปปิ้งล่าสุดจากร้านค้าออนไลน์และแบรนด์ดัง";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = parsePage((await searchParams).page);
  return buildMetadata({ title: withPageSuffix(TITLE, page), description: DESCRIPTION, path: pagePath(BASE_PATH, page) });
}

export default async function PromotionPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).page);
  const data = await getLatestArticles(page, "PROMOTION");

  return (
    <ArticleListingPage
      title={TITLE}
      description={DESCRIPTION}
      basePath={BASE_PATH}
      data={data}
      emptyMessage="ยังไม่มีบทความโปรโมชั่น"
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: TITLE, path: BASE_PATH },
      ]}
    />
  );
}
