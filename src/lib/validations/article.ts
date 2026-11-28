import { z } from "zod";
import { isAllowedImageUrl } from "@/lib/image-hosts";
import type { TiptapMark, TiptapNode } from "@/types/article-content";
import { isHttpUrl, optionalDate, optionalId, optionalImageUrl, optionalText, requiredId, requiredText } from "./common";

// ---------------------------------------------------------------------------
//  Tiptap JSON
// ---------------------------------------------------------------------------

/** node / mark ที่ editor สร้างได้และ TiptapRenderer render ได้ */
const ALLOWED_NODES = new Set([
  "doc",
  "paragraph",
  "text",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "hardBreak",
  "horizontalRule",
  "image",
  "youtube",
  "affiliateProduct",
]);
const ALLOWED_MARKS = new Set(["bold", "italic", "strike", "underline", "code", "link"]);
const MAX_CONTENT_BYTES = 500_000;

const markSchema: z.ZodType<TiptapMark> = z.object({
  type: z.string().max(50),
  attrs: z.record(z.string(), z.unknown()).optional(),
});

const nodeSchema: z.ZodType<TiptapNode> = z.lazy(() =>
  z.object({
    type: z.string().max(50),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(nodeSchema).max(5000).optional(),
    marks: z.array(markSchema).max(10).optional(),
    text: z.string().max(50_000).optional(),
  }),
);

function isSafeHref(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return (value.startsWith("/") && !value.startsWith("//")) || value.startsWith("#") || isHttpUrl(value);
}

/** เดิน tree เพื่อตรวจ type ที่อนุญาต, ลิงก์, รูป และ productId */
function checkNode(node: TiptapNode, ctx: z.RefinementCtx, depth: number): void {
  if (depth > 30) {
    ctx.addIssue({ code: "custom", message: "เนื้อหาซ้อนกันลึกเกินไป" });
    return;
  }
  if (!ALLOWED_NODES.has(node.type)) {
    ctx.addIssue({ code: "custom", message: `ไม่รองรับองค์ประกอบ "${node.type}" ในเนื้อหา` });
  }
  if (node.type === "image" && !(typeof node.attrs?.src === "string" && isAllowedImageUrl(node.attrs.src))) {
    ctx.addIssue({ code: "custom", message: "รูปในเนื้อหาต้องเป็น https จากโดเมนที่อนุญาต" });
  }
  if (node.type === "affiliateProduct") {
    const id = node.attrs?.productId;
    if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
      ctx.addIssue({ code: "custom", message: "การ์ดสินค้าในเนื้อหามี productId ไม่ถูกต้อง" });
    }
  }
  for (const mark of node.marks ?? []) {
    if (!ALLOWED_MARKS.has(mark.type)) {
      ctx.addIssue({ code: "custom", message: `ไม่รองรับรูปแบบตัวอักษร "${mark.type}"` });
    }
    if (mark.type === "link" && !isSafeHref(mark.attrs?.href)) {
      ctx.addIssue({ code: "custom", message: "ลิงก์ในเนื้อหาต้องเป็น http(s):// หรือ path ภายในเว็บ" });
    }
  }
  node.content?.forEach((child) => checkNode(child, ctx, depth + 1));
}

export const articleContentSchema = nodeSchema
  .refine((node) => node.type === "doc" && Array.isArray(node.content), { message: "รูปแบบเนื้อหาไม่ถูกต้อง" })
  .refine((node) => JSON.stringify(node).length <= MAX_CONTENT_BYTES, { message: "เนื้อหายาวเกินไป" })
  .superRefine((node, ctx) => checkNode(node, ctx, 0));

// ---------------------------------------------------------------------------
//  Tags
// ---------------------------------------------------------------------------

/** ชื่อแท็ก: trim, NFC, ยุบช่องว่างซ้ำ */
export function normalizeTagName(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ");
}

/** slug ของแท็ก (ภาษาไทยได้): ตัวพิมพ์เล็ก, ช่องว่าง → "-", ตัดอักขระที่มีความหมายใน URL */
export function toTagSlug(name: string): string {
  return normalizeTagName(name)
    .toLowerCase()
    .replace(/[/?#%&\\"'<>]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

const tagsSchema = z
  .array(z.string())
  .max(20, "ใส่แท็กได้ไม่เกิน 20 แท็ก")
  .transform((tags) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of tags) {
      const name = normalizeTagName(raw).slice(0, 100);
      const slug = toTagSlug(name);
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        result.push(name);
      }
    }
    return result;
  });

// ---------------------------------------------------------------------------
//  Article
// ---------------------------------------------------------------------------

export const articleProductMetaSchema = z.object({
  productId: z.number().int().positive(),
  highlight: optionalText(255),
  note: optionalText(2000),
});

export const articleSchema = z.object({
  title: requiredText(255, "ชื่อบทความ"),
  excerpt: optionalText(500),
  content: articleContentSchema,
  type: z.enum(["REVIEW", "PROMOTION", "GUIDE"], { error: "กรุณาเลือกประเภท" }),
  categoryId: requiredId("หมวดหมู่"),
  brandId: optionalId,
  coverImage: optionalImageUrl,
  coverImageAlt: optionalText(255),
  seoTitle: optionalText(160),
  seoDescription: optionalText(320),
  authorName: optionalText(120),
  isFeatured: z.boolean(),
  published: z.boolean(),
  publishedAt: optionalDate,
  tags: tagsSchema,
  /** highlight/note ของสินค้า — ลำดับและรายการสินค้าจริงมาจาก node ใน content */
  productMeta: z.array(articleProductMetaSchema).max(50),
});

export type ArticleInput = z.input<typeof articleSchema>;
export type ArticleData = z.output<typeof articleSchema>;
