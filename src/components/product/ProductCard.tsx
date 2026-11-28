import Link from "next/link";
import { Award } from "lucide-react";
import { PLATFORM_BADGE_CLASS, PLATFORM_LABEL } from "@/lib/constants/labels";
import type { ProductCardData } from "@/lib/queries/products";
import { brandPath } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { CoverImage } from "@/components/ui/CoverImage";
import { AffiliateButton } from "@/components/product/AffiliateButton";
import { PriceTag } from "@/components/product/PriceTag";

interface ProductCardProps {
  product: ProductCardData;
  /** บทความที่การ์ดนี้อยู่ — ส่งไปกับ /go เพื่อผูก ClickLog */
  articleId?: number;
  rank?: number;
  highlight?: string | null;
  note?: string | null;
  variant?: "inline" | "grid";
}

/**
 * การ์ดสินค้า affiliate
 * - inline: กล่องใหญ่ในเนื้อหาบทความ (จาก node affiliateProduct)
 * - grid: การ์ดในหน้าแบรนด์
 */
export function ProductCard({ product, articleId, rank, highlight, note, variant = "inline" }: ProductCardProps) {
  const inline = variant === "inline";

  return (
    <div
      id={`product-${product.id}`}
      className={cn(
        "not-prose scroll-mt-28 overflow-hidden rounded-2xl border border-border bg-card shadow-sm",
        inline ? "my-8 flex flex-col sm:flex-row" : "flex flex-col",
      )}
    >
      <div className={cn("relative bg-muted", inline ? "aspect-square sm:w-56 sm:shrink-0" : "aspect-square w-full")}>
        <CoverImage
          src={product.imageUrl}
          alt={product.name}
          seed={product.name}
          label={product.brand?.name}
          sizes={inline ? "(max-width: 640px) 100vw, 224px" : "(max-width: 640px) 50vw, 25vw"}
          className="object-contain p-2"
        />
        {rank !== undefined ? (
          <span className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-full bg-primary text-base font-extrabold text-primary-foreground shadow">
            {rank}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1", PLATFORM_BADGE_CLASS[product.platform])}
          >
            {PLATFORM_LABEL[product.platform]}
          </span>
          {product.brand ? (
            <Link href={brandPath(product.brand.slug)} className="text-xs font-medium text-muted-foreground hover:text-primary">
              {product.brand.name}
            </Link>
          ) : null}
        </div>

        {highlight ? (
          <p className="flex items-center gap-1 text-sm font-semibold text-primary">
            <Award className="size-4" aria-hidden />
            {highlight}
          </p>
        ) : null}

        <p className={cn("font-bold leading-snug", inline ? "text-lg" : "line-clamp-2 text-sm sm:text-base")}>
          {product.name}
        </p>

        {inline && (note ?? product.description) ? (
          <p className="text-sm text-muted-foreground">{note ?? product.description}</p>
        ) : null}

        <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row sm:items-end sm:justify-between">
          <PriceTag price={product.price} originalPrice={product.originalPrice} size={inline ? "lg" : "sm"} />
          <AffiliateButton
            productId={product.id}
            articleId={articleId}
            platform={product.platform}
            className={inline ? "w-full sm:w-auto" : "w-full"}
          />
        </div>
      </div>
    </div>
  );
}
