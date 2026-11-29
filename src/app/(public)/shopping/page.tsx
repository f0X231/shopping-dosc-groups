import type { Metadata } from "next";
import { ArticleGrid } from "@/components/article/ArticleGrid";
import { BrandMallStrip } from "@/components/home/BrandMallStrip";
import { HeroTrending } from "@/components/home/HeroTrending";
import { PopularList } from "@/components/home/PopularList";
import { PopularTags } from "@/components/home/PopularTags";
import { PersonalizedSection } from "@/components/personalization/PersonalizedSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getFeaturedArticles, getLatestArticles, getPopularArticles } from "@/lib/queries/articles";
import { getFeaturedBrands } from "@/lib/queries/brands";
import { getPopularTags } from "@/lib/queries/tags";
import { breadcrumbJsonLd, buildMetadata, organizationJsonLd, siteConfig, websiteJsonLd } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  ...buildMetadata({
    title: `${siteConfig.name} — รีวิวสินค้า โปรโมชั่น โค้ดส่วนลด`,
    description: siteConfig.defaultDescription,
    path: "/shopping",
  }),
  // ไม่ใช้ title.template ของ root layout ในหน้าแรก
  title: { absolute: `${siteConfig.name} — รีวิวสินค้า โปรโมชั่น โค้ดส่วนลด` },
};

export default async function ShoppingHomePage() {
  const [featured, latest, reviews, promotions, popular, brands, tags] = await Promise.all([
    getFeaturedArticles(5),
    getLatestArticles(1, undefined, 8),
    getLatestArticles(1, "REVIEW", 4),
    getLatestArticles(1, "PROMOTION", 4),
    getPopularArticles(6),
    getFeaturedBrands(12),
    getPopularTags(20),
  ]);

  // ถ้ายังไม่มีบทความปักหมุด ใช้บทความล่าสุดแทนเพื่อไม่ให้ส่วนบนว่าง
  const heroArticles = featured.length > 0 ? featured : latest.items.slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6 sm:py-8">
      <JsonLd data={[websiteJsonLd(), organizationJsonLd(), breadcrumbJsonLd([{ name: "หน้าแรก", path: "/shopping" }])]} />
      <h1 className="sr-only">{siteConfig.name} รีวิวสินค้า จัดอันดับของน่าซื้อ โปรโมชั่น และโค้ดส่วนลด</h1>

      {heroArticles.length > 0 ? (
        <HeroTrending articles={heroArticles} />
      ) : (
        <EmptyState message="ยังไม่มีบทความ — เพิ่มบทความได้จากระบบหลังบ้าน" href="/admin" linkLabel="ไปที่ระบบหลังบ้าน" />
      )}

      <BrandMallStrip brands={brands} />

      {/* server render = ยอดนิยม (fallback) → client สลับเป็นตามความสนใจ */}
      <PersonalizedSection fallback={popular} />

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-12">
          <section aria-label="บทความล่าสุด">
            <SectionHeading title="บทความล่าสุด" href="/shopping/all-latest" />
            <ArticleGrid articles={latest.items} columns={3} />
          </section>

          {reviews.items.length > 0 ? (
            <section aria-label="รีวิวสินค้า">
              <SectionHeading title="รีวิวสินค้า" href="/shopping/reviews" />
              <ArticleGrid articles={reviews.items} columns={4} />
            </section>
          ) : null}

          {promotions.items.length > 0 ? (
            <section aria-label="โปรโมชั่น">
              <SectionHeading title="โปรโมชั่นเด็ด" href="/shopping/promotion" />
              <ArticleGrid articles={promotions.items} columns={4} />
            </section>
          ) : null}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-32 lg:self-start">
          <PopularList articles={popular} />
          <PopularTags tags={tags} />
        </aside>
      </div>
    </div>
  );
}
