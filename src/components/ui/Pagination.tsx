import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pagePath } from "@/lib/pagination";
import { cn } from "@/lib/utils";

interface PaginationProps {
  basePath: string;
  page: number;
  totalPages: number;
}

/** หน้าที่จะแสดง: 1 … (page-1) page (page+1) … last */
function pageWindow(page: number, totalPages: number): Array<number | "gap"> {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev > 1) result.push("gap");
    result.push(p);
  });
  return result;
}

const itemClass =
  "flex h-10 min-w-10 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium transition-colors";

export function Pagination({ basePath, page, totalPages }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="เลือกหน้า" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link href={pagePath(basePath, page - 1)} rel="prev" className={cn(itemClass, "hover:bg-muted")}>
          <ChevronLeft className="size-4" aria-hidden />
          <span className="sr-only">หน้าก่อนหน้า</span>
        </Link>
      ) : null}

      {pageWindow(page, totalPages).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={pagePath(basePath, p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              itemClass,
              p === page ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {p}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={pagePath(basePath, page + 1)} rel="next" className={cn(itemClass, "hover:bg-muted")}>
          <span className="sr-only">หน้าถัดไป</span>
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}
