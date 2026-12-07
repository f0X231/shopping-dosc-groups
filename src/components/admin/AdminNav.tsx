"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeDollarSign, FileText, KeyRound, LayoutDashboard, Package, Store, TicketPercent, Users } from "lucide-react";
import type { Role } from "@/generated/prisma/enums";
import { can, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const NAV: ReadonlyArray<{ href: string; label: string; icon: typeof FileText; permission: Permission }> = [
  { href: "/admin/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard, permission: "accessCms" },
  { href: "/admin/articles", label: "บทความ", icon: FileText, permission: "writeArticle" },
  { href: "/admin/products", label: "สินค้า", icon: Package, permission: "createProduct" },
  { href: "/admin/conversions", label: "ยอดขาย", icon: BadgeDollarSign, permission: "manageConversions" },
  { href: "/admin/brands", label: "แบรนด์", icon: Store, permission: "manageBrands" },
  { href: "/admin/coupons", label: "คูปอง", icon: TicketPercent, permission: "manageCoupons" },
  { href: "/admin/users", label: "ทีมงาน", icon: Users, permission: "manageUsers" },
  { href: "/admin/account", label: "บัญชีของฉัน", icon: KeyRound, permission: "accessCms" },
];

/** เมนูหลังบ้าน — แสดงเฉพาะเมนูที่ role นี้มีสิทธิ์ */
export function AdminNav({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="เมนูหลังบ้าน">
      <ul className="flex flex-col gap-1">
        {NAV.filter((item) => can(role, item.permission)).map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors lg:min-h-9",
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
