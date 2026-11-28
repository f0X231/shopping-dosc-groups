import Link from "next/link";
import { CalendarDays, UserRound } from "lucide-react";
import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import type { ArticleDetail } from "@/lib/queries/articles";
import { brandPath, categoryPath } from "@/lib/seo";
import { formatThaiDate } from "@/lib/utils";
import { CoverImage } from "@/components/ui/CoverImage";

export function ArticleHeader({ article }: { article: ArticleDetail }) {
  return (
    <header className="mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
          {ARTICLE_TYPE_LABEL[article.type]}
        </span>
        <Link href={categoryPath(article.category.slug)} className="font-medium text-muted-foreground hover:text-primary">
          {article.category.name}
        </Link>
        {article.brand ? (
          <>
            <span className="text-border" aria-hidden>
              •
            </span>
            <Link href={brandPath(article.brand.slug)} className="font-medium text-muted-foreground hover:text-primary">
              {article.brand.name}
            </Link>
          </>
        ) : null}
      </div>

      <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{article.title}</h1>

      {article.excerpt ? <p className="mt-4 text-lg text-muted-foreground">{article.excerpt}</p> : null}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        {article.authorName ? (
          <span className="flex items-center gap-1.5">
            <UserRound className="size-4" aria-hidden />
            {article.authorName}
          </span>
        ) : null}
        {article.publishedAt ? (
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden />
            <time dateTime={article.publishedAt.toISOString()}>{formatThaiDate(article.publishedAt)}</time>
          </span>
        ) : null}
        {article.updatedAt.getTime() - (article.publishedAt?.getTime() ?? 0) > 86_400_000 ? (
          <span>
            อัปเดต <time dateTime={article.updatedAt.toISOString()}>{formatThaiDate(article.updatedAt)}</time>
          </span>
        ) : null}
      </div>

      <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
        <CoverImage
          src={article.coverImage}
          alt={article.coverImageAlt ?? article.title}
          seed={article.category.slug}
          label={article.category.name}
          sizes="(max-width: 896px) 100vw, 896px"
          priority
        />
      </div>
    </header>
  );
}
