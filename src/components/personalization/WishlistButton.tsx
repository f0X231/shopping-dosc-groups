"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { setWishlist } from "@/actions/customer.actions";
import { useCustomerId, usePreferences } from "@/components/personalization/use-preferences";
import { setLocalWishlist } from "@/lib/client-preferences";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productId: number;
  productName: string;
  className?: string;
  /** refresh หน้า (server component) หลังเปลี่ยน — ใช้ในหน้า wishlist */
  refreshOnChange?: boolean;
  variant?: "icon" | "pill";
}

/**
 * ปุ่มหัวใจบันทึกสินค้า
 * - Member: บันทึก DB ทันที (server action) + อัปเดต localStorage
 * - Guest: เก็บในเครื่อง + เข้าคิว → merge เข้าบัญชีอัตโนมัติเมื่อ login
 */
export function WishlistButton({ productId, productName, className, refreshOnChange, variant = "icon" }: WishlistButtonProps) {
  const router = useRouter();
  const prefs = usePreferences();
  const { customerId } = useCustomerId();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const wishlisted = prefs.wishlist.includes(productId);

  function toggle(): void {
    const next = !wishlisted;
    setLocalWishlist(productId, next, customerId === null); // optimistic
    if (customerId === null) {
      setMessage(next ? "บันทึกในเครื่องนี้แล้ว — เข้าสู่ระบบเพื่อซิงก์ทุกอุปกรณ์" : "นำออกแล้ว");
      return;
    }
    startTransition(async () => {
      const result = await setWishlist(productId, next);
      if (!result.ok) {
        setLocalWishlist(productId, !next, false); // revert
        setMessage(result.error);
        return;
      }
      setMessage(next ? "บันทึกแล้ว" : "นำออกแล้ว");
      if (refreshOnChange) router.refresh();
    });
  }

  const label = wishlisted ? `นำ ${productName} ออกจากรายการที่บันทึก` : `บันทึก ${productName}`;

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={wishlisted}
        aria-label={label}
        title={wishlisted ? "บันทึกแล้ว" : "บันทึกสินค้า"}
        className={cn(
          "flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60",
          variant === "icon"
            ? "size-11 rounded-full bg-background/90 shadow-sm ring-1 ring-border backdrop-blur hover:bg-background"
            : "min-h-11 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted",
          className,
        )}
      >
        <Heart className={cn("size-5", wishlisted ? "fill-sale text-sale" : "text-muted-foreground")} aria-hidden />
        {variant === "pill" ? (wishlisted ? "บันทึกแล้ว" : "บันทึก") : null}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {message ?? ""}
      </span>
    </>
  );
}
