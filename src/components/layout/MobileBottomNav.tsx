"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, TicketPercent, UserRound } from "lucide-react";
import { useSession } from "next-auth/react";
import { CustomerAvatar } from "@/components/personalization/AccountMenu";
import { cn } from "@/lib/utils";

// Search modal (+ InstantSearch) โหลดเมื่อผู้ใช้แตะปุ่มค้นหาครั้งแรกเท่านั้น — ไม่อยู่ใน JS ตั้งต้นของทุกหน้า
const loadSearchDialog = () => import("@/components/search/SearchDialog").then((m) => m.SearchDialog);
const SearchDialog = dynamic(loadSearchDialog, { ssr: false });

const LINKS = [
  { href: "/shopping", label: "หน้าแรก", icon: Home, exact: true },
  { href: "/shopping/products", label: "รวมสินค้า", icon: LayoutGrid, exact: false },
  { href: "/shopping/coupon", label: "คูปอง", icon: TicketPercent, exact: false },
] as const;

const itemClass = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors";

/**
 * แถบเมนูล่างสำหรับมือถือ (md:hidden) — กดง่ายด้วยนิ้วโป้ง
 * pb = env(safe-area-inset-bottom) กันทับ home indicator ของ iPhone (ต้องมี viewport-fit=cover)
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const { data: session } = useSession();
  const accountActive = pathname.startsWith("/shopping/account") || pathname === "/shopping/login" || pathname === "/shopping/register";
  const isActive = (href: string, exact: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  const link = (item: (typeof LINKS)[number]) => {
    const active = isActive(item.href, item.exact);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(itemClass, active ? "text-primary" : "text-muted-foreground")}
      >
        <Icon className="size-5" aria-hidden />
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="เมนูด่วน"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-background/85 md:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch">
          {link(LINKS[0])}
          {link(LINKS[1])}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            // เริ่มโหลด chunk ตั้งแต่นิ้วแตะ (ก่อน click) ให้ modal เปิดเร็วขึ้น
            onPointerDown={() => void loadSearchDialog()}
            aria-haspopup="dialog"
            className={cn(itemClass, searchOpen || pathname === "/shopping/search" ? "text-primary" : "text-muted-foreground")}
          >
            <span className="-mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
              <Search className="size-5" aria-hidden />
            </span>
            ค้นหา
          </button>
          {link(LINKS[2])}
          {/* บัญชี: สมาชิก → หน้าบัญชี (โปรไฟล์/ความสนใจ/สินค้าที่บันทึก) / guest → เข้าสู่ระบบ */}
          <Link
            href={session?.user ? "/shopping/account/wishlist" : "/shopping/login"}
            aria-current={accountActive ? "page" : undefined}
            className={cn(itemClass, accountActive ? "text-primary" : "text-muted-foreground")}
          >
            {session?.user ? (
              <CustomerAvatar name={session.user.name ?? "?"} image={session.user.image} size={22} />
            ) : (
              <UserRound className="size-5" aria-hidden />
            )}
            {session?.user ? "บัญชีของฉัน" : "เข้าสู่ระบบ"}
          </Link>
        </div>
      </nav>
      {searchOpen ? <SearchDialog open onClose={() => setSearchOpen(false)} /> : null}
    </>
  );
}
