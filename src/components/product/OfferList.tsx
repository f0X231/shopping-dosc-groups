import { ChevronRight } from "lucide-react";
import { PLATFORM_BADGE_CLASS, PLATFORM_LABEL } from "@/lib/constants/labels";
import type { OfferData } from "@/lib/queries/products";
import { goPath } from "@/lib/seo";
import { cn, formatPrice } from "@/lib/utils";

interface OfferListProps {
  productId: number;
  articleId?: number;
  offers: OfferData[];
  categorySlug?: string | null;
  className?: string;
}

/** ตารางเปรียบเทียบราคาข้ามร้าน (offers เรียงถูก → แพงแล้ว) — แต่ละแถวลิงก์ผ่าน /go?offer= */
export function OfferList({ productId, articleId, offers, categorySlug, className }: OfferListProps) {
  if (offers.length === 0) return null;

  return (
    <ul className={cn("divide-y divide-border overflow-hidden rounded-xl border border-border", className)} aria-label="เปรียบเทียบราคาจากร้านค้า">
      {offers.map((offer, index) => (
        <li key={offer.id}>
          <a
            href={goPath(productId, articleId, offer.id)}
            data-track-product={productId}
            data-track-category={categorySlug ?? undefined}
            target="_blank"
            rel="sponsored nofollow noopener"
            className="flex min-h-12 items-center gap-3 px-3 py-2 transition-colors hover:bg-muted/60"
          >
            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1", PLATFORM_BADGE_CLASS[offer.platform])}>
              {PLATFORM_LABEL[offer.platform]}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{offer.storeName ?? ""}</span>
            {index === 0 && offers.length > 1 ? (
              <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800">ถูกสุด</span>
            ) : null}
            <span className="shrink-0 text-right">
              <span className={cn("block font-bold", index === 0 ? "text-sale" : "text-foreground")}>{formatPrice(offer.price)}</span>
              {offer.originalPrice ? <s className="block text-[11px] text-muted-foreground">{formatPrice(offer.originalPrice)}</s> : null}
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="sr-only">ไปที่ร้าน {PLATFORM_LABEL[offer.platform]}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
