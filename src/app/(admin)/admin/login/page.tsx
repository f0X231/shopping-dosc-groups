import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShoppingBag className="size-6" aria-hidden />
          </span>
          <h1 className="text-xl font-bold">เข้าสู่ระบบหลังบ้าน</h1>
          <p className="text-sm text-muted-foreground">Shopping Dosc Groups CMS</p>
        </div>
        <LoginForm next={typeof next === "string" ? next : ""} />
      </div>
    </main>
  );
}
