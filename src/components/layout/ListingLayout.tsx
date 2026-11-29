import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/layout/Breadcrumbs";

interface ListingLayoutProps {
  title: string;
  description?: string | null;
  breadcrumbs: BreadcrumbItem[];
  eyebrow?: string;
  /** ปุ่มข้างหัวข้อ เช่น ติดตามแท็ก */
  headerAction?: ReactNode;
  children: ReactNode;
}

/** โครงหน้ารวมบทความ (หมวดหมู่, แท็ก, รีวิว, โปรโมชั่น ฯลฯ) — <h1> เดียวต่อหน้า */
export function ListingLayout({ title, description, breadcrumbs, eyebrow, headerAction, children }: ListingLayoutProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <Breadcrumbs items={breadcrumbs} />
      <header className="mb-8 max-w-3xl">
        {eyebrow ? <p className="mb-1 text-sm font-semibold text-primary">{eyebrow}</p> : null}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-3 text-muted-foreground sm:text-lg">{description}</p> : null}
        {headerAction ? <div className="mt-4">{headerAction}</div> : null}
      </header>
      {children}
    </div>
  );
}
