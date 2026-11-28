import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og";
import { getArticleById } from "@/lib/queries/articles";

/** รูป OG ต่อบทความ: ชื่อบทความภาษาไทย + ประเภท + หมวด */
export const alt = "ภาพปกบทความ";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const revalidate = 3600;

export default async function ArticleOgImage({ params }: { params: Promise<{ category: string; id: string }> }) {
  const { id } = await params;
  const article = /^\d{7,10}$/.test(id) ? await getArticleById(Number(id)) : null;

  if (!article) return renderOgImage({ title: "Shopping Dosc Groups" });

  return renderOgImage({
    title: article.title,
    eyebrow: ARTICLE_TYPE_LABEL[article.type],
    footer: article.category.name,
  });
}
