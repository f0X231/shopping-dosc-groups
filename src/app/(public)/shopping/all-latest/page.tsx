import type { Metadata } from "next";
import { ArticleListingPage } from "@/components/layout/ArticleListingPage";
import { pagePath, parsePage } from "@/lib/pagination";
import { getLatestArticles } from "@/lib/queries/articles";
import { buildMetadata, withPageSuffix } from "@/lib/seo";

const BASE_PATH = "/shopping/all-latest";
const TITLE = "บทความล่าสุด";
const DESCRIPTION = "อัปเดตบทความรีวิวสินค้า จัดอันดับของน่าซื้อ โปรโมชั่น และคู่มือการเลือกซื้อล่าสุดทุกหมวดหมู่";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = parsePage((await searchParams).page);
  return buildMetadata({ title: withPageSuffix(TITLE, page), description: DESCRIPTION, path: pagePath(BASE_PATH, page) });
}

export default async function AllLatestPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).page);
  const data = await getLatestArticles(page);

  return (
    <ArticleListingPage
      title={TITLE}
      description={DESCRIPTION}
      basePath={BASE_PATH}
      data={data}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: TITLE, path: BASE_PATH },
      ]}
    />
  );
}
