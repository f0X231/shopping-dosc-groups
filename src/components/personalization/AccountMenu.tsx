"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, LogOut, Sparkles, UserRound } from "lucide-react";
import { useSession } from "next-auth/react";
import { logoutCustomerAction } from "@/actions/customer.actions";
import { clearPreferences } from "@/lib/client-preferences";
import { isAllowedImageUrl } from "@/lib/image-hosts";

export function CustomerAvatar({ name, image, size = 32 }: { name: string; image?: string | null; size?: number }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-bold text-primary" style={{ width: size, height: size }}>
      {image && isAllowedImageUrl(image) ? (
        <Image src={image} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="text-sm">{name.trim().charAt(0).toUpperCase() || "?"}</span>
      )}
    </span>
  );
}

const LINKS = [
  { href: "/shopping/account/profile", label: "โปรไฟล์", icon: UserRound },
  { href: "/shopping/account/interests", label: "ความสนใจ", icon: Sparkles },
  { href: "/shopping/account/wishlist", label: "สินค้าที่บันทึก", icon: Heart },
] as const;

/** เมนูบัญชีบน Navbar (อ่าน session ฝั่ง client เพื่อให้หน้าร้านยัง cache ได้) */
export function AccountMenu() {
  const { data, status } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status === "loading") return <span className="size-9 animate-pulse rounded-full bg-muted" aria-hidden />;

  if (!data?.user) {
    return (
      <Link href="/shopping/login" className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold hover:bg-muted">
        <UserRound className="size-4" aria-hidden />
        <span className="hidden sm:inline">เข้าสู่ระบบ</span>
      </Link>
    );
  }

  const name = data.user.name ?? "สมาชิก";
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`บัญชีของ ${name}`}
        className="flex size-10 items-center justify-center rounded-full hover:ring-2 hover:ring-primary/30"
      >
        <CustomerAvatar name={name} image={data.user.image} />
      </button>
      {open ? (
        <div role="menu" className="absolute top-full right-0 z-50 mt-2 w-60 rounded-xl border border-border bg-background p-2 shadow-xl">
          <div className="border-b border-border px-3 pt-1 pb-2">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{data.user.email}</p>
          </div>
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)} className="mt-1 flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted">
              <Icon className="size-4" aria-hidden /> {label}
            </Link>
          ))}
          <form action={logoutCustomerAction} onSubmit={() => clearPreferences()}>
            <button type="submit" role="menuitem" className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted">
              <LogOut className="size-4" aria-hidden /> ออกจากระบบ
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
