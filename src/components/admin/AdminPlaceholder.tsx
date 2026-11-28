import Link from "next/link";

/** หน้าชั่วคราวของ CMS จนกว่า Phase 4 จะเสร็จ */
export function AdminPlaceholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-muted-foreground">ส่วนนี้อยู่ระหว่างพัฒนา (Phase 4: Admin CMS)</p>
      <Link href="/shopping" className="mt-6 inline-block text-sm font-semibold text-primary hover:underline">
        ไปหน้าเว็บไซต์
      </Link>
    </div>
  );
}
