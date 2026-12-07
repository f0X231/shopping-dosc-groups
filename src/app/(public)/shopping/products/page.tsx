import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ProductCatalogCard } from "@/components/product/ProductCatalogCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import type { Platform } from "@/generated/prisma/enums";
import { isCategorySlug } from "@/lib/constants/categories";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { parsePage } from "@/lib/pagination";
import { getAllBrands } from "@/lib/queries/brands";
import { getAllCategories } from "@/lib/queries/categories";
import { CATALOG_SORTS, type CatalogFilters, type CatalogSort, getCatalogProducts } from "@/lib/queries/products";
import { buildMetadata, CATALOG_PATH, productItemListJsonLd, withPageSuffix } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { PLATFORMS } from "@/lib/validations/product";

type SP = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<SP> };

const TITLE = "รวมสินค้า เปรียบเทียบราคา";
const DESCRIPTION = "เลือกช้อปสินค้าแนะนำจากทุกหมวด เปรียบเทียบราคาจาก Shopee, Lazada, TikTok Shop และร้านทางการ ในที่เดียว";

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

function parsePrice(v: string | undefined): number | undefined {
  if (!v || !/^\d{1,9}(\.\d{1,2})?$/.test(v)) return undefined;
  return Number(v);
}

/** อ่าน + ตรวจ query string ทั้งหมด (ค่าไม่ถูกต้องถูกตัดทิ้ง ไม่ error) */
function parseFilters(sp: SP): CatalogFilters {
  const category = one(sp.category);
  const brand = one(sp.brand);
  const platform = PLATFORMS.find((p) => p === one(sp.platform));
  const sortParam = one(sp.sort);
  const sort: CatalogSort = sortParam && sortParam in CATALOG_SORTS ? (sortParam as CatalogSort) : "recommended";
  let minPrice = parsePrice(one(sp.minPrice));
  let maxPrice = parsePrice(one(sp.maxPrice));
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  return {
    categorySlug: category && isCategorySlug(category) ? category : undefined,
    brandSlug: brand && /^[a-z0-9-]{1,120}$/.test(brand) ? brand : undefined,
    platform,
    minPrice,
    maxPrice,
    sort,
    page: parsePage(sp.page),
  };
}

/** query string ของ filter ปัจจุบัน (ไม่รวม page) + override */
function filterQuery(f: CatalogFilters, override: Partial<Record<string, string | undefined>> = {}): string {
  const params: Record<string, string | undefined> = {
    category: f.categorySlug,
    brand: f.brandSlug,
    platform: f.platform,
    minPrice: f.minPrice?.toString(),
    maxPrice: f.maxPrice?.toString(),
    sort: f.sort === "recommended" ? undefined : f.sort,
    ...override,
  };
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  return qs.toString();
}

function isFiltered(f: CatalogFilters): boolean {
  return Boolean(f.categorySlug || f.brandSlug || f.platform || f.minPrice !== undefined || f.maxPrice !== undefined || f.sort !== "recommended");
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const qs = filterQuery(f, f.page > 1 ? { page: String(f.page) } : {});
  return buildMetadata({
    title: withPageSuffix(TITLE, f.page),
    description: DESCRIPTION,
    path: qs ? `${CATALOG_PATH}?${qs}` : CATALOG_PATH,
    // หน้าที่มีตัวกรอง/การเรียง = faceted navigation → ไม่ index (กัน duplicate/thin content) แต่ยังตามลิงก์ได้
    noIndex: isFiltered(f),
  });
}

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none md:h-10";

export default async function ProductsCatalogPage({ searchParams }: Props) {
  const f = parseFilters(await searchParams);
  const [data, categories, brands] = await Promise.all([getCatalogProducts(f), getAllCategories(), getAllBrands()]);
  if (data.page > data.totalPages) notFound();
  const filtered = isFiltered(f);
  const qs = filterQuery(f);
  const basePath = qs ? `${CATALOG_PATH}?${qs}` : CATALOG_PATH;

  const filterForm = (
    <form action={CATALOG_PATH} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
      {f.sort !== "recommended" ? <input type="hidden" name="sort" value={f.sort} /> : null}
      <label className="space-y-1 text-sm font-medium">
        <span>หมวดหมู่</span>
        <select name="category" defaultValue={f.categorySlug ?? ""} className={selectClass}>
          <option value="">ทุกหมวดหมู่</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-sm font-medium">
        <span>แบรนด์</span>
        <select name="brand" defaultValue={f.brandSlug ?? ""} className={selectClass}>
          <option value="">ทุกแบรนด์</option>
          {brands.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-sm font-medium">
        <span>แพลตฟอร์ม</span>
        <select name="platform" defaultValue={f.platform ?? ""} className={selectClass}>
          <option value="">ทุกแพลตฟอร์ม</option>
          {PLATFORMS.map((p: Platform) => (
            <option key={p} value={p}>
              {PLATFORM_LABEL[p]}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="space-y-1 text-sm font-medium">
        <legend>ช่วงราคาเริ่มต้น (บาท)</legend>
        <div className="flex items-center gap-2">
          <input name="minPrice" inputMode="numeric" placeholder="ต่ำสุด" defaultValue={f.minPrice ?? ""} aria-label="ราคาต่ำสุด" className={selectClass} />
          <span aria-hidden>–</span>
          <input name="maxPrice" inputMode="numeric" placeholder="สูงสุด" defaultValue={f.maxPrice ?? ""} aria-label="ราคาสูงสุด" className={selectClass} />
        </div>
      </fieldset>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
        <button type="submit" className="h-11 flex-1 rounded-lg bg-primary text-sm font-bold text-primary-foreground hover:bg-primary/90 md:h-10">
          ใช้ตัวกรอง
        </button>
        {filtered ? (
          <Link href={CATALOG_PATH} className="flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted md:h-10">
            ล้าง
          </Link>
        ) : null}
      </div>
    </form>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <JsonLd data={productItemListJsonLd(data.items, CATALOG_PATH, TITLE)} />
      <Breadcrumbs
        items={[
          { name: "หน้าแรก", path: "/shopping" },
          { name: "รวมสินค้า", path: CATALOG_PATH },
        ]}
      />
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{withPageSuffix(TITLE, data.page)}</h1>
        <p className="mt-2 text-muted-foreground">{DESCRIPTION}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside>
          {/* มือถือ: พับตัวกรองไว้ (ไม่ต้องใช้ JS) */}
          <details className="group rounded-xl border border-border lg:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-4 text-sm font-semibold">
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="size-4" aria-hidden /> ตัวกรอง
                {filtered ? <span className="rounded-full bg-primary px-2 text-[11px] text-primary-foreground">ใช้อยู่</span> : null}
              </span>
              <span className="text-muted-foreground group-open:rotate-180" aria-hidden>
                ▾
              </span>
            </summary>
            <div className="border-t border-border p-4">{filterForm}</div>
          </details>
          <div className="hidden rounded-xl border border-border p-4 lg:sticky lg:top-36 lg:block">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4" aria-hidden /> ตัวกรอง
            </h2>
            {filterForm}
          </div>
        </aside>

        <section aria-label="รายการสินค้า">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">พบ {data.total.toLocaleString("th-TH")} รายการ</p>
            <nav aria-label="เรียงลำดับ" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {(Object.keys(CATALOG_SORTS) as CatalogSort[]).map((sort) => {
                const q = filterQuery(f, { sort: sort === "recommended" ? undefined : sort });
                return (
                  <Link
                    key={sort}
                    href={q ? `${CATALOG_PATH}?${q}` : CATALOG_PATH}
                    aria-current={f.sort === sort ? "true" : undefined}
                    className={cn(
                      "flex h-9 shrink-0 snap-start items-center rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors",
                      f.sort === sort ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
                    )}
                  >
                    {CATALOG_SORTS[sort]}
                  </Link>
                );
              })}
            </nav>
          </div>

          {data.items.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {data.items.map((product, i) => (
                <ProductCatalogCard key={product.id} product={product} priority={i === 0} />
              ))}
            </div>
          ) : (
            <EmptyState message="ไม่พบสินค้าตามตัวกรองนี้" href={CATALOG_PATH} linkLabel="ล้างตัวกรอง" />
          )}
          <Pagination basePath={basePath} page={data.page} totalPages={data.totalPages} />
        </section>
      </div>
    </div>
  );
}
