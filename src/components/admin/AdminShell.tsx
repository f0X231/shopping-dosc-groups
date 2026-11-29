"use client";

import { type ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, LogOut, Menu, ShoppingBag, X } from "lucide-react";
import { logoutAction } from "@/actions/auth.actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { DeniedNotice } from "@/components/admin/DeniedNotice";
import type { Role } from "@/generated/prisma/enums";
import { ROLE_LABEL } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  user: { name: string; email: string; role: Role };
  children: ReactNode;
}

/** โครงหลังบ้าน: sidebar ถาวรบนจอใหญ่ / slide-over drawer บนมือถือ */
export function AdminShell({ user, children }: AdminShellProps) {
  const [open, setOpen] = useState(false);

  // Esc ปิด + ล็อกการเลื่อนหน้าหลังขณะ drawer เปิด
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const brand = (
    <Link href="/admin/dashboard" className="flex items-center gap-2 px-2 py-1">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ShoppingBag className="size-4" aria-hidden />
      </span>
      <span className="font-extrabold">
        Shopping<span className="text-primary">Dosc</span> <span className="text-xs font-medium text-muted-foreground">CMS</span>
      </span>
    </Link>
  );

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* แถบบนสำหรับมือถือ */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/95 px-2 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex size-11 items-center justify-center rounded-lg hover:bg-muted"
          aria-label="เปิดเมนู"
          aria-expanded={open}
          aria-controls="admin-sidebar"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        {brand}
        <span className="size-11" aria-hidden />
      </header>

      {/* ฉากหลังของ drawer */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setOpen(false)}
        aria-hidden
      />

      <aside
        id="admin-sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[min(288px,85vw)] border-r border-border bg-background transition-transform duration-200",
          "lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-auto lg:translate-x-0",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full",
        )}
        aria-label="แถบเมนู"
      >
        <div className="flex h-full flex-col gap-4 overflow-y-auto p-3 lg:p-4">
          <div className="flex items-center justify-between">
            {brand}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex size-11 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
              aria-label="ปิดเมนู"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <AdminNav role={user.role} onNavigate={() => setOpen(false)} />

          <div className="mt-auto space-y-1 border-t border-border pt-3">
            <div className="px-3 pb-2">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {ROLE_LABEL[user.role]} · {user.email}
              </p>
            </div>
            <Link href="/shopping" target="_blank" className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted lg:min-h-9">
              <ExternalLink className="size-4" aria-hidden /> ดูหน้าเว็บไซต์
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted lg:min-h-9">
                <LogOut className="size-4" aria-hidden /> ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="min-w-0 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <DeniedNotice />
        {children}
      </div>
    </div>
  );
}
