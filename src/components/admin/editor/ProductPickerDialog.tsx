"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { type ProductPickerItem, searchProducts } from "@/actions/article.actions";
import { Input } from "@/components/ui/input";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { formatPrice } from "@/lib/utils";

interface ProductPickerDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (product: ProductPickerItem) => void;
}

/** Modal ค้นหาสินค้าจากตาราง Product (native <dialog>: focus trap + Esc ปิดได้ในตัว) */
export function ProductPickerDialog({ open, onClose, onSelect }: ProductPickerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductPickerItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // ค้นหาแบบ debounce 300ms
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        const result = await searchProducts(query);
        if (result.ok) {
          setResults(result.data);
          setError(null);
        } else {
          setError(result.error);
        }
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-2xl border border-border bg-background p-0 shadow-2xl backdrop:bg-black/40"
      aria-labelledby="product-picker-title"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <h2 id="product-picker-title" className="font-semibold">
          แทรกการ์ดสินค้า Affiliate
        </h2>
        <button type="button" onClick={onClose} className="rounded-md p-1 hover:bg-muted" aria-label="ปิด">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า, แบรนด์, SKU หรือ ID"
            className="pl-9"
            aria-label="ค้นหาสินค้า"
          />
        </div>

        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}

        <ul className="mt-4 max-h-[50vh] space-y-1 overflow-y-auto" aria-busy={pending}>
          {results.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="w-12 shrink-0 text-xs text-muted-foreground">#{product.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{product.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {product.brandName ? `${product.brandName} · ` : ""}
                    {PLATFORM_LABEL[product.platform]}
                    {product.isActive ? "" : " · ปิดใช้งาน"}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-sale">{formatPrice(product.price)}</span>
              </button>
            </li>
          ))}
          {!pending && results.length === 0 ? (
            <li className="py-8 text-center text-sm text-muted-foreground">ไม่พบสินค้า — เพิ่มสินค้าได้ที่เมนู &quot;สินค้า&quot;</li>
          ) : null}
        </ul>
      </div>
    </dialog>
  );
}
