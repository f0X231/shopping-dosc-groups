import Link from "next/link";
import { ExternalLink, LogOut, ShoppingBag } from "lucide-react";
import { logoutAction } from "@/actions/auth.actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";

/** ชั้นที่ 2 ของการป้องกัน: ตรวจ session จริงทุกครั้งที่ render หน้าหลังบ้าน */
export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-background lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col gap-4 p-3 lg:p-4">
          <Link href="/admin/dashboard" className="flex items-center gap-2 px-2 py-1">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShoppingBag className="size-4" aria-hidden />
            </span>
            <span className="font-extrabold">
              Shopping<span className="text-primary">Dosc</span> <span className="text-xs font-medium text-muted-foreground">CMS</span>
            </span>
          </Link>
          <AdminNav />
          <div className="mt-auto hidden space-y-1 lg:block">
            <Link href="/shopping" target="_blank" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
              <ExternalLink className="size-4" aria-hidden /> ดูหน้าเว็บไซต์
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">
                <LogOut className="size-4" aria-hidden /> ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      </aside>
      <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        <form action={logoutAction} className="mb-4 flex justify-end lg:hidden">
          <button type="submit" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <LogOut className="size-4" aria-hidden /> ออกจากระบบ
          </button>
        </form>
        {children}
      </div>
    </div>
  );
}
