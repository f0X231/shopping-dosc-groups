import Link from "next/link";

export function EmptyState({ message, href = "/shopping", linkLabel = "กลับหน้าแรก" }: {
  message: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <p className="text-muted-foreground">{message}</p>
      <Link href={href} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
        {linkLabel}
      </Link>
    </div>
  );
}
