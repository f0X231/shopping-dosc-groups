import Link from "next/link";
import type { TagData } from "@/lib/queries/tags";
import { tagPath } from "@/lib/seo";

export function PopularTags({ tags }: { tags: TagData[] }) {
  if (tags.length === 0) return null;

  return (
    <section aria-labelledby="popular-tags" className="rounded-2xl border border-border p-5">
      <h2 id="popular-tags" className="mb-3 text-lg font-bold">
        แท็กยอดนิยม
      </h2>
      <ul className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <li key={tag.id}>
            <Link
              href={tagPath(tag.slug)}
              className="block rounded-full bg-muted px-3 py-1 text-sm transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              #{tag.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
