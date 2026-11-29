"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut, Sparkles, UserRound } from "lucide-react";
import { logoutCustomerAction } from "@/actions/customer.actions";
import { clearPreferences } from "@/lib/client-preferences";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/shopping/account/profile", label: "โปรไฟล์", icon: UserRound },
  { href: "/shopping/account/interests", label: "ความสนใจ", icon: Sparkles },
  { href: "/shopping/account/wishlist", label: "สินค้าที่บันทึก", icon: Heart },
] as const;

export function AccountTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูบัญชี" className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-full border px-4 text-sm font-semibold lg:rounded-lg lg:border-0",
              active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        );
      })}
      <form action={logoutCustomerAction} onSubmit={() => clearPreferences()} className="shrink-0">
        <button type="submit" className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm text-muted-foreground hover:bg-muted lg:w-full lg:rounded-lg lg:border-0">
          <LogOut className="size-4" aria-hidden /> ออกจากระบบ
        </button>
      </form>
    </nav>
  );
}
