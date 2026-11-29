import Link from "next/link";
import { ShoppingBag, TicketPercent } from "lucide-react";
import { CATEGORIES } from "@/lib/constants/categories";
import { MAIN_NAV } from "@/lib/constants/labels";
import { InstantSearch } from "@/components/search/InstantSearch";
import { AccountMenu } from "@/components/personalization/AccountMenu";
import { categoryPath, siteConfig } from "@/lib/seo";

/**
 * Server Component — มีแค่ InstantSearch เป็น client island (แสดงตั้งแต่ md; มือถือใช้ปุ่มค้นหาในแถบเมนูล่าง)
 * มือถือ: เมนูหลักและหมวดหมู่ปัดซ้าย-ขวาแบบ snap
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:h-16">
        <Link href="/shopping" className="flex shrink-0 items-center gap-2" aria-label={`${siteConfig.name} หน้าแรก`}>
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShoppingBag className="size-4.5" aria-hidden />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Shopping<span className="text-primary">Dosc</span>
          </span>
        </Link>

        <nav aria-label="เมนูหลัก" className="hidden flex-1 xl:block">
          <ul className="flex items-center gap-1">
            {MAIN_NAV.slice(1).map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden flex-1 justify-end md:flex xl:flex-none">
          <InstantSearch />
        </div>

        <Link
          href="/shopping/coupon"
          className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 md:ml-0"
        >
          <TicketPercent className="size-4" aria-hidden />
          <span className="hidden sm:inline">โค้ดส่วนลด</span>
          <span className="sm:hidden">คูปอง</span>
        </Link>
        <AccountMenu />
      </div>

      {/* เมนูหลัก (มือถือ) */}
      <nav aria-label="เมนูหลัก (มือถือ)" className="border-t border-border xl:hidden">
        <ul className="no-scrollbar flex snap-x snap-mandatory scroll-px-2 gap-1 overflow-x-auto overscroll-x-contain px-2 py-1.5">
          {MAIN_NAV.map((item) => (
            <li key={item.href} className="shrink-0 snap-start">
              <Link href={item.href} className="block rounded-md px-3 py-1.5 text-sm font-medium hover:bg-muted">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* แถบ 12 หมวดหมู่ */}
      <nav aria-label="หมวดหมู่สินค้า" className="border-t border-border bg-muted/40">
        <ul className="no-scrollbar mx-auto flex max-w-7xl snap-x snap-mandatory scroll-px-2 gap-1 overflow-x-auto overscroll-x-contain px-2 py-1.5 sm:px-4">
          {CATEGORIES.map((category) => (
            <li key={category.slug} className="shrink-0 snap-start">
              <Link
                href={categoryPath(category.slug)}
                className="block rounded-full px-3 py-1 text-[13px] text-muted-foreground transition-colors hover:bg-background hover:text-primary"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
