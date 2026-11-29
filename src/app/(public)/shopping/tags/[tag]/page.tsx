import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleListingPage } from "@/components/layout/ArticleListingPage";
import { TagFollowButton } from "@/components/personalization/TagFollowButton";
import { pagePath, parsePage } from "@/lib/pagination";
import { getArticlesByTag } from "@/lib/queries/articles";
import { getTagBySlugOrName } from "@/lib/queries/tags";
import { buildMetadata, tagPath, withPageSuffix } from "@/lib/seo";

type Props = {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

/** แท็กที่มีบทความน้อยกว่านี้จะ noindex (thin content) */
const MIN_ARTICLES_TO_INDEX = 2;

/** params ของแท็กภาษาไทยมาแบบ percent-encoded → decode + NFC ก่อน query */
function decodeTagParam(raw: string): string | null {
  try {
    return decodeURIComponent(raw).normalize("NFC").trim();
  } catch {
    return null; // % ที่ไม่ถูกต้อง
  }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ tag: raw }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const value = decodeTagParam(raw);
  const tag = value ? await getTagBySlugOrName(value) : null;
  if (!tag) notFound();

  const page = parsePage(rawPage);
  return buildMetadata({
    title: withPageSuffix(`${tag.name} รวมบทความ รีวิว แนะนำ`, page),
    description: `รวมบทความเกี่ยวกับ ${tag.name} ทั้งรีวิว จัดอันดับ และโปรโมชั่นล่าสุด`,
    path: pagePath(tagPath(tag.slug), page),
    noIndex: tag.articleCount < MIN_ARTICLES_TO_INDEX,
  });
}

export default async function TagPage({ params, searchParams }: Props) {
  const [{ tag: raw }, { page: rawPage }] = await Promise.all([params, searchParams]);
  const value = decodeTagParam(raw);
  const tag = value ? await getTagBySlugOrName(value) : null;
  if (!tag) notFound();

  const page = parsePage(rawPage);
  const data = await getArticlesByTag(tag.id, page);
  const basePath = tagPath(tag.slug);

  return (
    <ArticleListingPage
      eyebrow="แท็ก"
      title={`#${tag.name}`}
      description={`รวมบทความเกี่ยวกับ ${tag.name} ทั้งหมด ${tag.articleCount} บทความ`}
      basePath={basePath}
      data={data}
      headerAction={<TagFollowButton tagId={tag.id} tagName={tag.name} returnTo={basePath} />}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: `#${tag.name}`, path: basePath },
      ]}
    />
  );
}
