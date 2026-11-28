import Link from "next/link";
import { Clock, ExternalLink } from "lucide-react";
import { PLATFORM_BADGE_CLASS, PLATFORM_LABEL } from "@/lib/constants/labels";
import type { CouponData } from "@/lib/queries/coupons";
import { brandPath } from "@/lib/seo";
import { cn, formatPrice, formatThaiDate } from "@/lib/utils";
import { CopyButton } from "@/components/coupon/CopyButton";

function discountLabel(coupon: CouponData): string {
  switch (coupon.discountType) {
    case "PERCENT":
      return coupon.discountValue ? `ลด ${Number(coupon.discountValue)}%` : "ส่วนลด";
    case "FIXED_AMOUNT":
      return coupon.discountValue ? `ลด ${formatPrice(coupon.discountValue)}` : "ส่วนลด";
    case "FREE_SHIPPING":
      return "ส่งฟรี";
  }
}

export function CouponCard({ coupon }: { coupon: CouponData }) {
  const conditions = [
    coupon.minSpend ? `ขั้นต่ำ ${formatPrice(coupon.minSpend)}` : null,
    coupon.maxDiscount ? `ลดสูงสุด ${formatPrice(coupon.maxDiscount)}` : null,
  ].filter((c): c is string => c !== null);

  return (
    <article className="flex overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex w-28 shrink-0 flex-col items-center justify-center gap-1 border-r-2 border-dashed border-border bg-primary/5 p-3 text-center sm:w-36">
        <span className="text-lg font-extrabold leading-tight text-primary sm:text-xl">{discountLabel(coupon)}</span>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1", PLATFORM_BADGE_CLASS[coupon.platform])}>
          {PLATFORM_LABEL[coupon.platform]}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {coupon.brand ? (
          <Link href={brandPath(coupon.brand.slug)} className="text-xs font-semibold text-muted-foreground hover:text-primary">
            {coupon.brand.name}
          </Link>
        ) : null}
        <h2 className="font-bold leading-snug">{coupon.title}</h2>
        {coupon.description ? <p className="text-sm text-muted-foreground">{coupon.description}</p> : null}
        {conditions.length > 0 ? <p className="text-xs text-muted-foreground">{conditions.join(" · ")}</p> : null}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <code className="rounded-lg border border-dashed border-primary/50 bg-muted px-3 py-2 font-mono text-sm font-bold tracking-wider">
            {coupon.code}
          </code>
          <CopyButton code={coupon.code} />
          {coupon.url ? (
            <a
              href={coupon.url}
              target="_blank"
              rel="sponsored nofollow noopener"
              className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary"
            >
              ไปที่ร้านค้า
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </div>

        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden />
          หมดอายุ <time dateTime={coupon.expiresAt.toISOString()}>{formatThaiDate(coupon.expiresAt)}</time>
        </p>
      </div>
    </article>
  );
}
