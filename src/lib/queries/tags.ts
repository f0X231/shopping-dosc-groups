import "server-only";
import { cache } from "react";
import { CACHE_TAGS, cachedQuery } from "@/lib/data-cache";
import { prisma } from "@/lib/prisma";

export interface TagData {
  id: number;
  name: string;
  slug: string;
  articleCount: number;
}

// ต้องเป็นฟังก์ชัน: new Date() ระดับ module จะค้างค่าตั้งแต่ตอน server start
function publishedArticle() {
  return { article: { published: true, publishedAt: { lte: new Date() } } };
}

/** แท็กยอดนิยม — เรียงตามจำนวนบทความที่ publish แล้ว */
export const getPopularTags = cache(
  cachedQuery(
    async (limit: number = 20): Promise<TagData[]> => {
      const rows = await prisma.tag.findMany({
        where: { articles: { some: publishedArticle() } },
        select: {
          id: true,
          name: true,
          slug: true,
          _count: { select: { articles: { where: publishedArticle() } } },
        },
        orderBy: { articles: { _count: "desc" } },
        take: limit,
      });
      return rows.map(({ _count, ...tag }) => ({ ...tag, articleCount: _count.articles }));
    },
    "popular-tags",
    // นับเฉพาะบทความที่เผยแพร่ → ผูกกับ articles ด้วย
    { tags: [CACHE_TAGS.tags, CACHE_TAGS.articles], revalidate: 3600 },
  ),
);

/** หาแท็กจาก slug หรือชื่อ (รับค่าที่ decode + normalize แล้ว) */
export const getTagBySlugOrName = cache(async (value: string): Promise<TagData | null> => {
  const row = await prisma.tag.findFirst({
    where: { OR: [{ slug: value }, { name: value }] },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { articles: { where: publishedArticle() } } },
    },
  });
  if (!row) return null;
  const { _count, ...tag } = row;
  return { ...tag, articleCount: _count.articles };
});
