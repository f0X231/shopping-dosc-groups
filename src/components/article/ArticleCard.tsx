import Link from "next/link";
import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import type { ArticleCardData } from "@/lib/queries/articles";
import { articlePath, categoryPath } from "@/lib/seo";
import { cn, formatThaiDate } from "@/lib/utils";
import { CoverImage } from "@/components/ui/CoverImage";

interface ArticleCardProps {
  article: ArticleCardData;
  variant?: "default" | "horizontal";
  priority?: boolean;
  headingLevel?: "h2" | "h3";
}

export function ArticleCard({ article, variant = "default", priority, headingLevel: Heading = "h3" }: ArticleCardProps) {
  const href = articlePath(article.category.slug, article.id);
  const horizontal = variant === "horizontal";

  return (
    <article className={cn("group relative", horizontal ? "flex gap-3" : "flex flex-col")}>
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-muted",
          horizontal ? "aspect-[4/3] w-28 shrink-0 sm:w-36" : "aspect-[16/10] w-full",
        )}
      >
        <CoverImage
          src={article.coverImage}
          alt={article.coverImageAlt ?? article.title}
          seed={article.category.slug}
          label={horizontal ? undefined : article.category.name}
          sizes={horizontal ? "144px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 25vw, 320px"}
          priority={priority}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className={cn("flex min-w-0 flex-col", horizontal ? "py-0.5" : "pt-3")}>
        <div className="mb-1.5 flex items-center gap-2 text-xs">
          <span className="font-semibold text-primary">{ARTICLE_TYPE_LABEL[article.type]}</span>
          <span className="text-border" aria-hidden>
            |
          </span>
          {/* ลิงก์หมวดอยู่เหนือ stretched link (relative z-10) */}
          <Link href={categoryPath(article.category.slug)} className="relative z-10 text-muted-foreground hover:text-primary">
            {article.category.name}
          </Link>
        </div>

        <Heading
          className={cn(
            "font-bold leading-snug tracking-tight group-hover:text-primary",
            horizontal ? "line-clamp-3 text-sm sm:text-base" : "line-clamp-2 text-base sm:text-lg",
          )}
        >
          <Link href={href} className="after:absolute after:inset-0">
            {article.title}
          </Link>
        </Heading>

        {!horizontal && article.excerpt ? (
          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{article.excerpt}</p>
        ) : null}

        {article.publishedAt ? (
          <time dateTime={article.publishedAt.toISOString()} className="mt-2 text-xs text-muted-foreground">
            {formatThaiDate(article.publishedAt)}
          </time>
        ) : null}
      </div>
    </article>
  );
}
