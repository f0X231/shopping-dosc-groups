import { ShoppingCart } from "lucide-react";
import type { ArticleProductEntry } from "@/lib/queries/articles";
import { goPath } from "@/lib/seo";
import { formatPrice } from "@/lib/utils";
import { CoverImage } from "@/components/ui/CoverImage";

/**
 * แถบซื้อลอยขอบล่างในหน้าบทความ (มือถือเท่านั้น) — วางเหนือ MobileBottomNav
 * แสดงสินค้าอันดับ 1 + ราคาเริ่มต้น + ปุ่มไปร้านที่ถูกที่สุด (หรือเลื่อนไปดูทุกสินค้า)
 */
export function StickyBuyBar({ entries, articleId }: { entries: ArticleProductEntry[]; articleId: number }) {
  const top = entries[0];
  if (!top) return null;
  const { product } = top;
  const best = product.offers[0];

  return (
    <aside
      aria-label="สินค้าแนะนำอันดับ 1"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background/95 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur md:hidden"
    >
      <div className="flex items-center gap-3 px-3 py-2">
        <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
          <CoverImage src={product.imageUrl} alt="" seed={product.name} sizes="44px" className="object-contain p-0.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {entries.length > 1 ? <span className="text-primary">#1 </span> : null}
            {product.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {product.offers.length > 1 ? "เริ่มต้น " : ""}
            <span className="font-bold text-sale">{formatPrice(product.price)}</span>
            {entries.length > 1 ? (
              <a href="#product-summary" className="ml-2 underline underline-offset-2">
                ดูทั้งหมด {entries.length} ชิ้น
              </a>
            ) : null}
          </p>
        </div>
        <a
          href={goPath(product.id, articleId, best?.id)}
          data-track-product={product.id}
          data-track-category={product.category?.slug}
          target="_blank"
          rel="sponsored nofollow noopener"
          className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-bold text-primary-foreground"
        >
          <ShoppingCart className="size-4" aria-hidden />
          เช็กราคา / สั่งซื้อ
        </a>
      </div>
    </aside>
  );
}
