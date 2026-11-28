"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, LayoutDashboard, Package, Store, TicketPercent } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard },
  { href: "/admin/articles", label: "บทความ", icon: FileText },
  { href: "/admin/products", label: "สินค้า", icon: Package },
  { href: "/admin/brands", label: "แบรนด์", icon: Store },
  { href: "/admin/coupons", label: "คูปอง", icon: TicketPercent },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="เมนูหลังบ้าน">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
