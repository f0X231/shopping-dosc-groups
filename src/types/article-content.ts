/**
 * Article.content = Tiptap JSON (`editor.getJSON()`)
 * ใช้ร่วมกันระหว่าง BlockEditor (หลังบ้าน) และ ArticleContent renderer (หน้าบ้าน)
 * ตรวจสอบด้วย zod ใน src/lib/validations/article.ts ก่อนบันทึกเสมอ
 */

export interface TiptapMark {
  type: "bold" | "italic" | "strike" | "code" | "link";
  attrs?: { href?: string; target?: string | null; rel?: string | null };
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

/** custom node: การ์ดสินค้า affiliate — เก็บเฉพาะ productId */
export interface AffiliateProductNode extends TiptapNode {
  type: "affiliateProduct";
  attrs: { productId: number };
}

export interface ArticleContent extends TiptapNode {
  type: "doc";
  content: TiptapNode[];
}

export const EMPTY_ARTICLE_CONTENT: ArticleContent = { type: "doc", content: [] };

export function isAffiliateProductNode(node: TiptapNode): node is AffiliateProductNode {
  return (
    node.type === "affiliateProduct" &&
    typeof node.attrs?.productId === "number" &&
    Number.isInteger(node.attrs.productId)
  );
}

/** ดึง productId ทั้งหมดในเนื้อหา (ใช้ sync ArticleProduct และ batch query ตอน render) */
export function collectProductIds(node: TiptapNode, acc: Set<number> = new Set()): Set<number> {
  if (isAffiliateProductNode(node)) acc.add(node.attrs.productId);
  node.content?.forEach((child) => collectProductIds(child, acc));
  return acc;
}
