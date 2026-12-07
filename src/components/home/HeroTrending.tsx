import Link from "next/link";
import { Flame } from "lucide-react";
import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import type { ArticleCardData } from "@/lib/queries/articles";
import { articlePath } from "@/lib/seo";
import { formatThaiDate } from "@/lib/utils";
import { ArticleCard } from "@/components/article/ArticleCard";
import { CoverImage } from "@/components/ui/CoverImage";

/** ฮิตติดเทรนด์: บทความหลัก 1 ชิ้น (ใหญ่) + รายการรอง */
export function HeroTrending({ articles }: { articles: ArticleCardData[] }) {
  const [lead, ...rest] = articles;
  if (!lead) return null;

  return (
    <section aria-labelledby="trending-heading">
      <h2 id="trending-heading" className="mb-4 flex items-center gap-2 text-xl font-bold sm:text-2xl">
        <Flame className="size-6 text-primary" aria-hidden />
        ฮิตติดเทรนด์
      </h2>

      <div className="grid gap-6 lg:grid-cols-5">
        <article className="group relative overflow-hidden rounded-2xl bg-muted lg:col-span-3">
          <div className="relative aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[420px]">
            <CoverImage
              src={lead.coverImage}
              alt={lead.coverImageAlt ?? lead.title}
              seed={lead.category.slug}
              sizes="(max-width: 1024px) 100vw, (max-width: 1280px) 60vw, 768px"
              priority
              className="transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/80">
                {ARTICLE_TYPE_LABEL[lead.type]} · {lead.category.name}
              </p>
              <h3 className="text-xl font-extrabold leading-snug sm:text-3xl">
                <Link href={articlePath(lead.category.slug, lead.id)} className="after:absolute after:inset-0">
                  {lead.title}
                </Link>
              </h3>
              {lead.excerpt ? <p className="mt-2 line-clamp-2 hidden text-sm text-white/85 sm:block">{lead.excerpt}</p> : null}
              {lead.publishedAt ? (
                <time dateTime={lead.publishedAt.toISOString()} className="mt-3 block text-xs text-white/70">
                  {formatThaiDate(lead.publishedAt)}
                </time>
              ) : null}
            </div>
          </div>
        </article>

        {rest.length > 0 ? (
          <div className="flex flex-col gap-5 lg:col-span-2">
            {rest.map((article) => (
              <ArticleCard key={article.id} article={article} variant="horizontal" />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
