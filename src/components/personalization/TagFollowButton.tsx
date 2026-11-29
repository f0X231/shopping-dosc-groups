"use client";

import { useTransition } from "react";
import Link from "next/link";
import { BellPlus, BellRing } from "lucide-react";
import { toggleTagFollow } from "@/actions/customer.actions";
import { useCustomerId, usePreferences } from "@/components/personalization/use-preferences";
import { setLocalTagFollow } from "@/lib/client-preferences";
import { cn } from "@/lib/utils";

/** ติดตามแท็ก (สมาชิกเท่านั้น — guest ถูกพาไปหน้า login แล้วกลับมาหน้าเดิม) */
export function TagFollowButton({ tagId, tagName, returnTo }: { tagId: number; tagName: string; returnTo: string }) {
  const prefs = usePreferences();
  const { customerId, status } = useCustomerId();
  const [pending, startTransition] = useTransition();
  const following = prefs.followedTags.includes(tagId);
  const className = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors";

  if (status !== "loading" && customerId === null) {
    return (
      <Link href={`/shopping/login?callbackUrl=${encodeURIComponent(returnTo)}`} className={cn(className, "border-border hover:bg-muted")}>
        <BellPlus className="size-4" aria-hidden /> เข้าสู่ระบบเพื่อติดตาม #{tagName}
      </Link>
    );
  }

  function toggle(): void {
    const next = !following;
    setLocalTagFollow(tagId, next);
    startTransition(async () => {
      const result = await toggleTagFollow(tagId);
      if (!result.ok) setLocalTagFollow(tagId, !next);
      else setLocalTagFollow(tagId, result.data.following);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending || status === "loading"}
      aria-pressed={following}
      className={cn(className, following ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}
    >
      {following ? <BellRing className="size-4" aria-hidden /> : <BellPlus className="size-4" aria-hidden />}
      {following ? `กำลังติดตาม #${tagName}` : `ติดตาม #${tagName}`}
    </button>
  );
}
