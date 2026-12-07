import Link from "next/link";
import { PLATFORM_BADGE_CLASS, PLATFORM_LABEL } from "@/lib/constants/labels";
import type { ProductCardData } from "@/lib/queries/products";
import { brandPath } from "@/lib/seo";
import { cn, discountPercent, formatPrice } from "@/lib/utils";
import { CoverImage } from "@/components/ui/CoverImage";
import { AffiliateButton } from "@/components/product/AffiliateButton";
import { WishlistButton } from "@/components/personalization/WishlistButton";

/**
 * การ์ดสินค้าแบบ marketplace (หน้า catalog, ค้นหา, แบรนด์)
 * ราคาเริ่มต้น = ร้านที่ถูกที่สุด + ป้ายแพลตฟอร์มที่มีขาย + ปุ่มไปร้านที่ถูกที่สุด
 */
export function ProductCatalogCard({
  product,
  priority,
  refreshOnWishlistChange,
}: {
  product: ProductCardData;
  priority?: boolean;
  /** หน้า wishlist: refresh รายการหลังนำออก */
  refreshOnWishlistChange?: boolean;
}) {
  const best = product.offers[0];
  const discount = discountPercent(product.price, product.originalPrice);
  const platforms = [...new Set(product.offers.map((o) => o.platform))];

  return (
    <article id={`product-${product.id}`} className="flex scroll-mt-32 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="relative aspect-square bg-muted">
        <CoverImage
          src={product.imageUrl}
          alt={product.name}
          seed={product.name}
          label={product.brand?.name}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 20vw, 256px"
          priority={priority}
          className="object-contain p-2"
        />
        {discount ? (
          <span className="absolute top-2 left-2 rounded-md bg-sale px-1.5 py-0.5 text-xs font-bold text-white">-{discount}%</span>
        ) : null}
        <WishlistButton productId={product.id} productName={product.name} refreshOnChange={refreshOnWishlistChange} className="absolute top-1.5 right-1.5" />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {product.brand ? (
          <Link href={brandPath(product.brand.slug)} className="text-xs font-medium text-muted-foreground hover:text-primary">
            {product.brand.name}
          </Link>
        ) : null}
        <h3 className="line-clamp-2 text-sm leading-snug font-semibold">{product.name}</h3>

        <div className="mt-auto pt-1">
          <p className="text-[11px] text-muted-foreground">{product.offers.length > 1 ? "ราคาเริ่มต้น" : "ราคา"}</p>
          <p className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-lg font-extrabold text-sale">{formatPrice(product.price)}</span>
            {product.originalPrice && discount ? (
              <s className="text-xs text-muted-foreground">{formatPrice(product.originalPrice)}</s>
            ) : null}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1" aria-label="มีขายที่">
            {platforms.map((p) => (
              <li key={p} className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1", PLATFORM_BADGE_CLASS[p])}>
                {PLATFORM_LABEL[p]}
              </li>
            ))}
          </ul>
          {product.offers.length > 1 ? (
            <p className="mt-1 text-[11px] text-muted-foreground">เปรียบเทียบ {product.offers.length} ร้าน</p>
          ) : null}
        </div>

        {best ? (
          <AffiliateButton
            productId={product.id}
            offerId={best.id}
            platform={best.platform}
            categorySlug={product.category?.slug}
            label={product.offers.length > 1 ? `ถูกสุดที่ ${PLATFORM_LABEL[best.platform]}` : undefined}
            className="mt-2 min-h-11 w-full px-2 text-xs sm:text-sm"
          />
        ) : null}
      </div>
    </article>
  );
}
