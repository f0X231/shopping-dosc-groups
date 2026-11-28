import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import type { ProductPickerItem } from "@/actions/article.actions";
import { AffiliateProductView } from "./AffiliateProductView";

export interface AffiliateProductOptions {
  /** สินค้าที่รู้จักแล้ว (สำหรับแสดงตัวอย่างการ์ดใน editor) */
  initialProducts: ProductPickerItem[];
}

export interface AffiliateProductStorage {
  products: Map<number, ProductPickerItem>;
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    affiliateProduct: {
      insertAffiliateProduct: (productId: number) => ReturnType;
    };
  }
  interface Storage {
    affiliateProduct: AffiliateProductStorage;
  }
}

/**
 * Custom node: การ์ดสินค้า affiliate
 * เก็บแค่ { productId } ใน JSON — ชื่อ/ราคา/ลิงก์ดึงจากตาราง Product ตอน render หน้าบ้าน
 */
export const AffiliateProduct = Node.create<AffiliateProductOptions, AffiliateProductStorage>({
  name: "affiliateProduct",
  group: "block",
  atom: true,
  draggable: true,
  selectable: true,

  addOptions() {
    return { initialProducts: [] };
  },

  addStorage() {
    return { products: new Map(this.options.initialProducts.map((p) => [p.id, p])) };
  },

  addAttributes() {
    return {
      productId: {
        default: null,
        parseHTML: (element: HTMLElement) => {
          const value = Number(element.getAttribute("data-product-id"));
          return Number.isInteger(value) && value > 0 ? value : null;
        },
        renderHTML: (attributes: Record<string, unknown>) => ({ "data-product-id": attributes.productId }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-affiliate-product]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-affiliate-product": "" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(AffiliateProductView);
  },

  addCommands() {
    return {
      insertAffiliateProduct:
        (productId: number) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs: { productId } }),
    };
  },
});
