import type { Metadata } from "next";
import { Search } from "lucide-react";
import { ArticleGrid } from "@/components/article/ArticleGrid";
import { ListingLayout } from "@/components/layout/ListingLayout";
import { PopularTags } from "@/components/home/PopularTags";
import { ProductCatalogCard } from "@/components/product/ProductCatalogCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getPopularTags } from "@/lib/queries/tags";
import { normalizeSearchQuery, SEARCH_MAX_LENGTH, searchArticles, searchProducts } from "@/lib/queries/search";
import { buildMetadata, CATALOG_PATH } from "@/lib/seo";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

const RESULT_LIMIT = 24;

function readQuery(raw: string | string[] | undefined): string | null {
  return normalizeSearchQuery(Array.isArray(raw) ? raw[0] : raw);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = readQuery((await searchParams).q);
  // หน้าผลการค้นหาไม่ควรถูก index (Google แนะนำ) แต่ให้ตามลิงก์ได้
  return buildMetadata({
    title: q ? `ผลการค้นหา “${q}”` : "ค้นหา",
    description: "ค้นหาสินค้าและบทความรีวิว",
    path: "/shopping/search",
    noIndex: true,
  });
}

export default async function SearchPage({ searchParams }: Props) {
  const q = readQuery((await searchParams).q);
  const [products, articles, tags] = q
    ? await Promise.all([searchProducts(q, RESULT_LIMIT), searchArticles(q, RESULT_LIMIT), Promise.resolve([])])
    : [[], [], await getPopularTags(20)];

  return (
    <ListingLayout
      title={q ? `ผลการค้นหา “${q}”` : "ค้นหาสินค้าและรีวิว"}
      description={q ? `พบสินค้า ${products.length} รายการ และบทความ ${articles.length} บทความ` : null}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: "ค้นหา", path: "/shopping/search" },
      ]}
    >
      {/* ฟอร์ม GET ธรรมดา — ใช้ได้แม้ปิด JavaScript */}
      <form action="/shopping/search" role="search" className="mb-10 flex max-w-2xl gap-2">
        <label htmlFor="search-page-q" className="sr-only">
          คำค้นหา
        </label>
        <input
          id="search-page-q"
          name="q"
          type="search"
          defaultValue={q ?? ""}
          maxLength={SEARCH_MAX_LENGTH}
          placeholder="พิมพ์ชื่อสินค้า แบรนด์ หรือหัวข้อรีวิว"
          className="h-12 min-w-0 flex-1 rounded-xl border border-input bg-background px-4 text-base focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
        />
        <button type="submit" className="flex h-12 items-center gap-1.5 rounded-xl bg-primary px-5 font-bold text-primary-foreground hover:bg-primary/90">
          <Search className="size-4" aria-hidden /> ค้นหา
        </button>
      </form>

      {!q ? (
        <div className="max-w-2xl">
          <PopularTags tags={tags} />
        </div>
      ) : (
        <div className="space-y-12">
          <section aria-label="สินค้าที่เกี่ยวข้อง">
            <SectionHeading title="สินค้าที่เกี่ยวข้อง" href={CATALOG_PATH} linkLabel="ดูสินค้าทั้งหมด" />
            {products.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
                {products.map((product) => (
                  <ProductCatalogCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">ไม่พบสินค้าที่ตรงกับ “{q}”</p>
            )}
          </section>
          <section aria-label="บทความรีวิว">
            <SectionHeading title="บทความรีวิว" />
            <ArticleGrid articles={articles} emptyMessage={`ไม่พบบทความที่ตรงกับ “${q}”`} />
          </section>
        </div>
      )}
    </ListingLayout>
  );
}
