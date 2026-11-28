import Link from "next/link";
import { CATEGORIES } from "@/lib/constants/categories";
import { MAIN_NAV } from "@/lib/constants/labels";
import { categoryPath, siteConfig } from "@/lib/seo";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <p className="text-lg font-extrabold">
            Shopping<span className="text-primary">Dosc</span>
          </p>
          <p className="mt-3 text-sm text-muted-foreground">{siteConfig.defaultDescription}</p>
        </div>

        <div className="sm:col-span-1 lg:col-span-2">
          <p className="mb-3 text-sm font-semibold">หมวดหมู่</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted-foreground">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={categoryPath(c.slug)} className="hover:text-primary">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold">เมนู</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-primary">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto max-w-7xl space-y-2 px-4 py-6 text-xs text-muted-foreground">
          <p>
            การเปิดเผยข้อมูล: บทความบางส่วนมีลิงก์ affiliate เว็บไซต์อาจได้รับค่าคอมมิชชันเมื่อคุณซื้อสินค้าผ่านลิงก์
            โดยไม่มีค่าใช้จ่ายเพิ่มสำหรับคุณ และไม่มีผลต่อความเห็นของทีมบรรณาธิการ ราคาและโปรโมชั่นอาจเปลี่ยนแปลงได้
          </p>
          <p>
            © {year} {siteConfig.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
