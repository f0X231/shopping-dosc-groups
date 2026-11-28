import Link from "next/link";
import { cn } from "@/lib/utils";

/** pagination ของตารางหลังบ้าน — คง filter อื่นใน query string ไว้ */
export function AdminPager({
  basePath,
  params,
  page,
  totalPages,
  total,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  total: number;
}) {
  const href = (p: number) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const linkClass = "rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted";

  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>ทั้งหมด {total.toLocaleString("th-TH")} รายการ</span>
      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          {page > 1 ? <Link href={href(page - 1)} className={linkClass}>ก่อนหน้า</Link> : null}
          <span>
            หน้า {page} / {totalPages}
          </span>
          {page < totalPages ? <Link href={href(page + 1)} className={cn(linkClass)}>ถัดไป</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
