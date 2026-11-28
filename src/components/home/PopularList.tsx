import Link from "next/link";
import type { ArticleCardData } from "@/lib/queries/articles";
import { articlePath } from "@/lib/seo";

/** อันดับบทความยอดนิยม (ตามยอดวิว) สำหรับ sidebar */
export function PopularList({ articles }: { articles: ArticleCardData[] }) {
  if (articles.length === 0) return null;

  return (
    <section aria-labelledby="popular-articles" className="rounded-2xl border border-border p-5">
      <h2 id="popular-articles" className="mb-3 text-lg font-bold">
        ยอดนิยม
      </h2>
      <ol className="space-y-4">
        {articles.map((article, index) => (
          <li key={article.id} className="flex gap-3">
            <span className="w-6 shrink-0 text-2xl font-extrabold leading-none text-primary/70">{index + 1}</span>
            <Link
              href={articlePath(article.category.slug, article.id)}
              className="line-clamp-3 text-sm font-semibold leading-snug hover:text-primary"
            >
              {article.title}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
