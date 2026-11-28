"use client";

import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { GripVertical, Package, Trash2 } from "lucide-react";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { cn, formatPrice } from "@/lib/utils";

/** ตัวอย่างการ์ดสินค้าใน editor (หน้าบ้านใช้ ProductCard ตัวจริง) */
export function AffiliateProductView({ node, editor, selected, deleteNode }: ReactNodeViewProps) {
  const productId = typeof node.attrs.productId === "number" ? node.attrs.productId : null;
  const product = productId ? editor.storage.affiliateProduct.products.get(productId) : undefined;

  return (
    <NodeViewWrapper
      className={cn(
        "not-prose my-4 flex items-center gap-3 rounded-xl border-2 border-dashed bg-muted/40 p-3",
        selected ? "border-primary" : "border-border",
      )}
      data-drag-handle
    >
      <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Package className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-primary">การ์ดสินค้า Affiliate #{productId ?? "?"}</p>
        {product ? (
          <>
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <p className="text-xs text-muted-foreground">
              {formatPrice(product.price)} · {PLATFORM_LABEL[product.platform]}
              {product.isActive ? null : <span className="ml-1 font-semibold text-destructive">(ปิดใช้งาน — จะไม่แสดงหน้าเว็บ)</span>}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">ไม่พบข้อมูลสินค้าในหน้านี้ (จะตรวจสอบอีกครั้งตอนบันทึก)</p>
        )}
      </div>
      {editor.isEditable ? (
        <button
          type="button"
          onClick={deleteNode}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label="ลบการ์ดสินค้า"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      ) : null}
    </NodeViewWrapper>
  );
}
