import type { Metadata } from "next";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getFormOptions } from "@/lib/queries/admin";
import { EMPTY_ARTICLE_CONTENT } from "@/types/article-content";

export const metadata: Metadata = { title: "เขียนบทความใหม่" };

export default async function NewArticlePage() {
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เขียนบทความใหม่" />
      <ArticleForm
        options={options}
        initialProducts={[]}
        initial={{
          title: "",
          excerpt: "",
          content: EMPTY_ARTICLE_CONTENT,
          type: "REVIEW",
          categoryId: "",
          brandId: "",
          coverImage: "",
          coverImageAlt: "",
          seoTitle: "",
          seoDescription: "",
          authorName: "ทีมบรรณาธิการ",
          isFeatured: false,
          published: false,
          publishedAt: "",
          tags: [],
          productMeta: [],
        }}
      />
    </>
  );
}
