import Link from "next/link";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export function PageHeader({
  title,
  description,
  createHref,
  createLabel = "เพิ่มใหม่",
  children,
}: {
  title: string;
  description?: string;
  createHref?: string;
  createLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex items-center gap-2">
        {children}
        {createHref ? (
          <Link href={createHref} className={buttonVariants()}>
            <Plus aria-hidden />
            {createLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
