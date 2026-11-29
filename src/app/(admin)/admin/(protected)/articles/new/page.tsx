import type { Metadata } from "next";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { requireRole } from "@/lib/auth";
import { CAN, can } from "@/lib/permissions";
import { getFormOptions } from "@/lib/queries/admin";
import { EMPTY_ARTICLE_CONTENT } from "@/types/article-content";

export const metadata: Metadata = { title: "เขียนบทความใหม่" };

export default async function NewArticlePage() {
  const user = await requireRole(CAN.writeArticle);
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เขียนบทความใหม่" />
      <ArticleForm
        canPublish={can(user.role, "publishArticle")}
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
          authorName: user.name,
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
