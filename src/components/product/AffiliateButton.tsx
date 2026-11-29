import { ExternalLink } from "lucide-react";
import type { Platform } from "@/generated/prisma/client";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { goPath } from "@/lib/seo";
import { cn } from "@/lib/utils";

interface AffiliateButtonProps {
  productId: number;
  articleId?: number;
  /** ร้านที่เลือก (ไม่ระบุ = ร้านที่ถูกที่สุด) */
  offerId?: number;
  platform: Platform;
  /** ใช้บันทึกความสนใจเมื่อคลิก (data-track-* → usePreferenceSync) */
  categorySlug?: string | null;
  label?: string;
  className?: string;
}

/**
 * ปุ่มซื้อสินค้า — ลิงก์ผ่าน /go/[productId] เสมอ (นับคลิก) ห้ามลิงก์ affiliateUrl ตรง
 * rel="sponsored nofollow" ตามแนวทางของ Google สำหรับลิงก์ affiliate
 */
export function AffiliateButton({ productId, articleId, offerId, platform, categorySlug, label, className }: AffiliateButtonProps) {
  return (
    <a
      href={goPath(productId, articleId, offerId)}
      data-track-product={productId}
      data-track-category={categorySlug ?? undefined}
      target="_blank"
      rel="sponsored nofollow noopener"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
    >
      {label ?? `ดูราคาที่ ${PLATFORM_LABEL[platform]}`}
      <ExternalLink className="size-4" aria-hidden />
    </a>
  );
}
