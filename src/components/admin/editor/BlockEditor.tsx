"use client";

import { useState } from "react";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { ProductPickerItem } from "@/actions/article.actions";
import { type ArticleContent, parseArticleContent } from "@/types/article-content";
import { AffiliateProduct } from "./affiliate-product-extension";
import { EditorToolbar } from "./EditorToolbar";
import { ProductPickerDialog } from "./ProductPickerDialog";

interface BlockEditorProps {
  initialContent: ArticleContent;
  initialProducts: ProductPickerItem[];
  onChange: (content: ArticleContent) => void;
  onProductPicked: (product: ProductPickerItem) => void;
  invalid?: boolean;
}

/** Tiptap editor ของบทความ — เก็บค่าเป็น Tiptap JSON (editor.getJSON()) */
export function BlockEditor({ initialContent, initialProducts, onChange, onProductPicked, invalid }: BlockEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const editor = useEditor({
    // กัน hydration mismatch ใน Next.js (render editor เฉพาะฝั่ง client)
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ HTMLAttributes: { class: "rounded-xl" } }),
      Placeholder.configure({ placeholder: "เริ่มเขียนบทความ… (กดปุ่ม “แทรกการ์ดสินค้า Affiliate” เพื่อวางสินค้า)" }),
      AffiliateProduct.configure({ initialProducts }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "article-prose min-h-[480px] px-5 py-4 focus:outline-none",
        "aria-label": "เนื้อหาบทความ",
      },
    },
    onUpdate: ({ editor: e }) => onChange(parseArticleContent(e.getJSON())),
  });

  function handleSelect(product: ProductPickerItem): void {
    setPickerOpen(false);
    if (!editor) return;
    editor.storage.affiliateProduct.products.set(product.id, product);
    onProductPicked(product);
    editor.chain().focus().insertAffiliateProduct(product.id).run();
  }

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-background ${invalid ? "border-destructive" : "border-input"}`}
    >
      <EditorToolbar editor={editor} onInsertProduct={() => setPickerOpen(true)} />
      <EditorContent editor={editor} />
      <ProductPickerDialog open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={handleSelect} />
    </div>
  );
}
