import Link from "next/link";
import { CATEGORIES } from "@/lib/constants/categories";
import { categoryPath } from "@/lib/seo";

export default function CategoryNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <p className="text-5xl font-extrabold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-bold">ไม่พบหมวดหมู่หรือบทความนี้</h1>
      <p className="mt-2 text-muted-foreground">บทความอาจถูกย้ายหรือลบไปแล้ว ลองเลือกหมวดหมู่ด้านล่าง</p>
      <ul className="mt-8 flex flex-wrap justify-center gap-2">
        {CATEGORIES.map((c) => (
          <li key={c.slug}>
            <Link
              href={categoryPath(c.slug)}
              className="block rounded-full border border-border px-4 py-1.5 text-sm hover:border-primary hover:text-primary"
            >
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/shopping" className="mt-8 inline-block text-sm font-semibold text-primary hover:underline">
        กลับหน้าแรก
      </Link>
    </div>
  );
}
