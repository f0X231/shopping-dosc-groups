import Link from "next/link";
import { Hash } from "lucide-react";
import { tagPath } from "@/lib/seo";

export function ArticleTags({ tags }: { tags: { name: string; slug: string }[] }) {
  if (tags.length === 0) return null;

  return (
    <div className="mt-10 flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">แท็ก:</span>
      {tags.map((tag) => (
        <Link
          key={tag.slug}
          href={tagPath(tag.slug)}
          className="flex items-center gap-0.5 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Hash className="size-3.5" aria-hidden />
          {tag.name}
        </Link>
      ))}
    </div>
  );
}
