import type { Metadata } from "next";
import { ArticleListingPage } from "@/components/layout/ArticleListingPage";
import { pagePath, parsePage } from "@/lib/pagination";
import { getLatestArticles } from "@/lib/queries/articles";
import { buildMetadata, withPageSuffix } from "@/lib/seo";

const BASE_PATH = "/shopping/reviews";
const TITLE = "รีวิวสินค้า";
const DESCRIPTION = "รีวิวสินค้าจากการใช้งานจริง จัดอันดับรุ่นน่าซื้อ เปรียบเทียบข้อดีข้อเสีย ช่วยให้ตัดสินใจซื้อได้ง่ายขึ้น";

type Props = { searchParams: Promise<{ page?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = parsePage((await searchParams).page);
  return buildMetadata({ title: withPageSuffix(TITLE, page), description: DESCRIPTION, path: pagePath(BASE_PATH, page) });
}

export default async function ReviewsPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).page);
  const data = await getLatestArticles(page, "REVIEW");

  return (
    <ArticleListingPage
      title={TITLE}
      description={DESCRIPTION}
      basePath={BASE_PATH}
      data={data}
      emptyMessage="ยังไม่มีบทความรีวิว"
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: TITLE, path: BASE_PATH },
      ]}
    />
  );
}
