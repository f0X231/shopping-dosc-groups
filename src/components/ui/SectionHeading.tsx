import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface SectionHeadingProps {
  title: string;
  href?: string;
  linkLabel?: string;
  as?: "h2" | "h3";
}

export function SectionHeading({ title, href, linkLabel = "ดูทั้งหมด", as: Tag = "h2" }: SectionHeadingProps) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 border-b border-border pb-2">
      <Tag className="relative text-xl font-bold tracking-tight sm:text-2xl">
        <span className="absolute -bottom-[9px] left-0 h-[3px] w-full bg-primary" aria-hidden />
        {title}
      </Tag>
      {href ? (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-0.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          {linkLabel}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
