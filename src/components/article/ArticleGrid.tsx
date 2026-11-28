import type { ArticleCardData } from "@/lib/queries/articles";
import { ArticleCard } from "@/components/article/ArticleCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils";

interface ArticleGridProps {
  articles: ArticleCardData[];
  columns?: 3 | 4;
  emptyMessage?: string;
  /** จำนวนการ์ดแรกที่โหลดรูปแบบ priority (อยู่เหนือ fold) */
  priorityCount?: number;
  headingLevel?: "h2" | "h3";
}

export function ArticleGrid({
  articles,
  columns = 4,
  emptyMessage = "ยังไม่มีบทความในส่วนนี้",
  priorityCount = 0,
  headingLevel,
}: ArticleGridProps) {
  if (articles.length === 0) return <EmptyState message={emptyMessage} />;

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2",
        columns === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {articles.map((article, index) => (
        <ArticleCard
          key={article.id}
          article={article}
          priority={index < priorityCount}
          headingLevel={headingLevel}
        />
      ))}
    </div>
  );
}
