import Link from "next/link";
import type { BrandCardData } from "@/lib/queries/brands";
import { brandPath } from "@/lib/seo";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function BrandCard({ brand }: { brand: BrandCardData }) {
  return (
    <Link
      href={brandPath(brand.slug)}
      className="group flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-5 text-center transition-shadow hover:shadow-md"
    >
      <BrandLogo name={brand.name} logoUrl={brand.logoUrl} size={72} />
      <div>
        <h2 className="font-bold group-hover:text-primary">{brand.name}</h2>
        <p className="text-xs text-muted-foreground">{brand._count.products} สินค้า</p>
      </div>
      {brand.description ? (
        <p className="line-clamp-2 text-sm text-muted-foreground">{brand.description}</p>
      ) : null}
    </Link>
  );
}
