import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArticleGrid } from "@/components/article/ArticleGrid";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CouponCard } from "@/components/coupon/CouponCard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ProductCatalogCard } from "@/components/product/ProductCatalogCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArticlesByBrand } from "@/lib/queries/articles";
import { getBrandBySlug } from "@/lib/queries/brands";
import { getActiveCoupons } from "@/lib/queries/coupons";
import { absoluteUrl, brandPath, buildMetadata, productItemListJsonLd } from "@/lib/seo";

export const revalidate = 3600;

type Props = { params: Promise<{ brand: string }> };

/** ไม่ prerender ตอน build — สร้างเมื่อมีคนเข้าครั้งแรกแล้ว cache (ISR) */
export function generateStaticParams(): Array<{ brand: string }> {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return {};

  return buildMetadata({
    title: `${brand.name} รีวิว สินค้าแนะนำ โค้ดส่วนลด`,
    description:
      brand.description ?? `รวมสินค้า ${brand.name} บทความรีวิว และโค้ดส่วนลดล่าสุด เลือกซื้อได้ง่ายในที่เดียว`,
    path: brandPath(brand.slug),
    image: brand.bannerUrl ?? brand.logoUrl,
  });
}

export default async function BrandPage({ params }: Props) {
  const { brand: slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const [articles, coupons] = await Promise.all([getArticlesByBrand(brand.id, 8), getActiveCoupons(brand.id)]);
  const path = brandPath(brand.slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Brand",
            name: brand.name,
            url: absoluteUrl(path),
            logo: brand.logoUrl ? absoluteUrl(brand.logoUrl) : undefined,
            description: brand.description ?? undefined,
          },
          ...(brand.products.length > 0 ? [productItemListJsonLd(brand.products, path, `สินค้า ${brand.name}`)] : []),
        ]}
      />
      <Breadcrumbs
        items={[
          { name: "หน้าแรก", path: "/shopping" },
          { name: "แบรนด์ดัง", path: "/shopping/mall" },
          { name: brand.name, path },
        ]}
      />

      <header className="mb-10 overflow-hidden rounded-2xl border border-border">
        <div className="relative aspect-[4/1] min-h-28 bg-gradient-to-r from-primary/15 via-primary/5 to-muted">
          {brand.bannerUrl ? (
            <Image src={brand.bannerUrl} alt={`แบนเนอร์ ${brand.name}`} fill priority sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" />
          ) : null}
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <BrandLogo name={brand.name} logoUrl={brand.logoUrl} size={88} className="-mt-14 border-4 sm:-mt-16" />
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">{brand.name}</h1>
            {brand.description ? <p className="mt-1 max-w-3xl text-muted-foreground">{brand.description}</p> : null}
          </div>
        </div>
      </header>

      <div className="space-y-12">
        {coupons.length > 0 ? (
          <section aria-label={`โค้ดส่วนลด ${brand.name}`}>
            <SectionHeading title={`โค้ดส่วนลด ${brand.name}`} href="/shopping/coupon" linkLabel="คูปองทั้งหมด" />
            <div className="grid gap-4 md:grid-cols-2">
              {coupons.map((coupon) => (
                <CouponCard key={coupon.id} coupon={coupon} />
              ))}
            </div>
          </section>
        ) : null}

        <section aria-label={`สินค้า ${brand.name}`}>
          <SectionHeading title={`สินค้าแนะนำจาก ${brand.name}`} />
          {brand.products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
              {brand.products.map((product) => (
                <ProductCatalogCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">ยังไม่มีสินค้า</p>
          )}
        </section>

        <section aria-label={`บทความ ${brand.name}`}>
          <SectionHeading title={`บทความเกี่ยวกับ ${brand.name}`} />
          <ArticleGrid articles={articles} emptyMessage="ยังไม่มีบทความของแบรนด์นี้" />
        </section>
      </div>
    </div>
  );
}
