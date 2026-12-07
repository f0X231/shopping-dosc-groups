import Image from "next/image";
import type { ReactNode } from "react";
import { isAllowedImageUrl } from "@/lib/image-hosts";
import type { ArticleProductEntry } from "@/lib/queries/articles";
import type { ProductCardData } from "@/lib/queries/products";
import { isSafeInternalPath } from "@/lib/validations/common";
import {
  type ArticleContent,
  type TiptapMark,
  type TiptapNode,
  isAffiliateProductNode,
  isTiptapNode,
} from "@/types/article-content";
import { ProductCard } from "@/components/product/ProductCard";

interface RenderContext {
  articleId: number;
  /** สินค้าที่ผูกกับบทความ (มีอันดับ/highlight) */
  entries: ReadonlyMap<number, ArticleProductEntry>;
  /** สินค้าที่ฝังในเนื้อหาแต่ไม่ได้อยู่ใน ArticleProduct */
  extraProducts: ReadonlyMap<number, ProductCardData>;
}

interface TiptapRendererProps extends RenderContext {
  content: ArticleContent;
}

// ---------------------------------------------------------------------------
//  Sanitizers — ข้อมูลใน content มาจาก editor จึงต้องตรวจซ้ำตอน render
// ---------------------------------------------------------------------------

function safeHref(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (isSafeInternalPath(value)) return value;
  if (value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** ต้องผ่านรายการโดเมนเดียวกับ next/image — ไม่งั้นรูปจากโดเมนที่ถูกถอดออกภายหลังจะทำให้ทั้งหน้า error */
function safeImageSrc(value: unknown): string | null {
  return typeof value === "string" && isAllowedImageUrl(value) ? value : null;
}

function youtubeEmbedUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    let id: string | null = null;
    if (url.hostname === "youtu.be") id = url.pathname.slice(1);
    else if (/^(?:[\w-]+\.)?youtube(?:-nocookie)?\.com$/.test(url.hostname)) {
      id = url.searchParams.get("v") ?? url.pathname.match(/\/(?:embed|shorts)\/([\w-]+)/)?.[1] ?? null;
    }
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

function stringAttr(node: TiptapNode, key: string): string | undefined {
  const value = node.attrs?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

// ---------------------------------------------------------------------------
//  Renderers
// ---------------------------------------------------------------------------

function applyMark(child: ReactNode, mark: TiptapMark, key: string): ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong key={key}>{child}</strong>;
    case "italic":
      return <em key={key}>{child}</em>;
    case "strike":
      return <s key={key}>{child}</s>;
    case "underline":
      return <u key={key}>{child}</u>;
    case "code":
      return <code key={key}>{child}</code>;
    case "link": {
      const href = safeHref(mark.attrs?.href);
      if (!href) return child;
      const external = /^https?:\/\//.test(href);
      return (
        <a key={key} href={href} {...(external ? { target: "_blank", rel: "noopener" } : {})}>
          {child}
        </a>
      );
    }
    default:
      return child;
  }
}

function renderChildren(node: TiptapNode, ctx: RenderContext): ReactNode[] {
  return (node.content ?? []).filter(isTiptapNode).map((child, index) => renderNode(child, ctx, `${index}`));
}

function renderNode(node: TiptapNode, ctx: RenderContext, key: string): ReactNode {
  if (isAffiliateProductNode(node)) {
    const id = node.attrs.productId;
    const entry = ctx.entries.get(id);
    if (entry) {
      return (
        <ProductCard
          key={key}
          product={entry.product}
          articleId={ctx.articleId}
          rank={entry.rank}
          highlight={entry.highlight}
          note={entry.note}
        />
      );
    }
    const product = ctx.extraProducts.get(id);
    // สินค้าถูกปิด/ลบ → ไม่แสดงอะไร (ไม่ทำให้หน้าแตก)
    return product ? <ProductCard key={key} product={product} articleId={ctx.articleId} /> : null;
  }

  switch (node.type) {
    case "text": {
      let output: ReactNode = node.text ?? "";
      (node.marks ?? []).forEach((mark, i) => {
        output = applyMark(output, mark, `${key}-m${i}`);
      });
      return <span key={key}>{output}</span>;
    }
    case "paragraph":
      return <p key={key}>{renderChildren(node, ctx)}</p>;
    case "heading": {
      // h1 สงวนไว้สำหรับชื่อบทความ → map level 1-2 เป็น h2, 3+ เป็น h3
      const level = node.attrs?.level;
      const id = stringAttr(node, "id");
      return typeof level === "number" && level >= 3 ? (
        <h3 key={key} id={id}>
          {renderChildren(node, ctx)}
        </h3>
      ) : (
        <h2 key={key} id={id}>
          {renderChildren(node, ctx)}
        </h2>
      );
    }
    case "bulletList":
      return <ul key={key}>{renderChildren(node, ctx)}</ul>;
    case "orderedList": {
      const start = node.attrs?.start;
      return (
        <ol key={key} start={typeof start === "number" ? start : undefined}>
          {renderChildren(node, ctx)}
        </ol>
      );
    }
    case "listItem":
      return <li key={key}>{renderChildren(node, ctx)}</li>;
    case "blockquote":
      return <blockquote key={key}>{renderChildren(node, ctx)}</blockquote>;
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{renderChildren(node, ctx)}</code>
        </pre>
      );
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} />;
    case "image": {
      const src = safeImageSrc(node.attrs?.src);
      if (!src) return null;
      const alt = stringAttr(node, "alt") ?? "";
      const caption = stringAttr(node, "title");
      return (
        <figure key={key}>
          <Image
            src={src}
            alt={alt}
            width={1200}
            height={800}
            sizes="(max-width: 768px) 100vw, 768px"
            className="h-auto w-full rounded-xl"
          />
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      );
    }
    case "youtube": {
      const src = youtubeEmbedUrl(node.attrs?.src);
      if (!src) return null;
      return (
        <div key={key} className="not-prose my-8 aspect-video overflow-hidden rounded-xl bg-muted">
          <iframe
            src={src}
            title="วิดีโอ YouTube"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            // จำกัดสิทธิ์ iframe: เล่นวิดีโอ/เปิดหน้า YouTube ได้ แต่เปลี่ยนหน้าเว็บเราไม่ได้
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="size-full"
          />
        </div>
      );
    }
    default:
      // node ที่ไม่รู้จัก: render ลูก (ถ้ามี) เพื่อไม่ให้เนื้อหาหาย
      return node.content ? <div key={key}>{renderChildren(node, ctx)}</div> : null;
  }
}

/**
 * แปลง Tiptap JSON → React (Server Component, ไม่โหลด editor ฝั่งหน้าบ้าน)
 * node `affiliateProduct` → <ProductCard> พร้อมปุ่มซื้อที่ลิงก์ /go/[productId]?a=[articleId]
 */
export function TiptapRenderer({ content, ...ctx }: TiptapRendererProps) {
  return <div className="article-prose">{renderChildren(content, ctx)}</div>;
}
