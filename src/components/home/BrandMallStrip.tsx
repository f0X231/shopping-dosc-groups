import Link from "next/link";
import type { BrandCardData } from "@/lib/queries/brands";
import { brandPath } from "@/lib/seo";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { SectionHeading } from "@/components/ui/SectionHeading";

/** แถบแบรนด์ดังโปรเด็ด — เลื่อนแนวนอนบนมือถือ */
export function BrandMallStrip({ brands }: { brands: BrandCardData[] }) {
  if (brands.length === 0) return null;

  return (
    <section aria-label="แบรนด์ดังโปรเด็ด">
      <SectionHeading title="แบรนด์ดังโปรเด็ด" href="/shopping/mall" linkLabel="ดูแบรนด์ทั้งหมด" />
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-4 sm:px-0 lg:grid-cols-6">
        {brands.map((brand) => (
          <li key={brand.id} className="w-28 shrink-0 snap-start sm:w-auto">
            <Link
              href={brandPath(brand.slug)}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-border bg-card p-4 text-center transition-shadow hover:shadow-md"
            >
              <BrandLogo name={brand.name} logoUrl={brand.logoUrl} size={60} />
              <span className="line-clamp-1 text-sm font-semibold group-hover:text-primary">{brand.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
