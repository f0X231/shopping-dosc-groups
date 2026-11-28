import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { Badge } from "@/components/ui/badge";
import { toBangkokInput } from "@/lib/datetime";
import { getArticleForEdit, getFormOptions } from "@/lib/queries/admin";
import { articlePath } from "@/lib/seo";
import { parseArticleContent } from "@/types/article-content";

export const metadata: Metadata = { title: "แก้ไขบทความ" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
};

export default async function EditArticlePage({ params, searchParams }: Props) {
  const [{ id: rawId }, { created }] = await Promise.all([params, searchParams]);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [article, options] = await Promise.all([getArticleForEdit(id), getFormOptions()]);
  if (!article) notFound();

  return (
    <>
      <PageHeader title={`แก้ไขบทความ #${article.id}`}>
        {created ? <Badge variant="success">สร้างบทความแล้ว</Badge> : null}
      </PageHeader>
      <ArticleForm
        id={article.id}
        publicPath={article.published ? articlePath(article.category.slug, article.id) : undefined}
        options={options}
        initialProducts={article.pickerProducts}
        initial={{
          title: article.title,
          excerpt: article.excerpt ?? "",
          content: parseArticleContent(article.content),
          type: article.type,
          categoryId: String(article.categoryId),
          brandId: article.brandId ? String(article.brandId) : "",
          coverImage: article.coverImage ?? "",
          coverImageAlt: article.coverImageAlt ?? "",
          seoTitle: article.seoTitle ?? "",
          seoDescription: article.seoDescription ?? "",
          authorName: article.authorName ?? "",
          isFeatured: article.isFeatured,
          published: article.published,
          publishedAt: toBangkokInput(article.publishedAt),
          tags: article.tags,
          productMeta: article.productMeta,
        }}
      />
    </>
  );
}
