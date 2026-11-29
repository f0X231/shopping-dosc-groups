import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InterestsForm } from "@/components/customer/AccountForms";
import { TagFollowButton } from "@/components/personalization/TagFollowButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES } from "@/lib/constants/categories";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCustomerPreferences } from "@/lib/queries/customer";
import { getPopularTags } from "@/lib/queries/tags";
import { tagPath } from "@/lib/seo";

export const metadata: Metadata = { title: "ความสนใจ" };

export default async function InterestsPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const me = await getCurrentCustomer();
  if (!me) redirect("/shopping/login?callbackUrl=%2Fshopping%2Faccount%2Finterests");
  const [{ welcome }, prefs, popularTags] = await Promise.all([searchParams, getCustomerPreferences(me.id), getPopularTags(12)]);

  const scoreBySlug = new Map(prefs.interests.map((i) => [i.slug, i.score]));
  const followedIds = new Set(prefs.followedTags.map((t) => t.id));
  const suggestions = popularTags.filter((t) => !followedIds.has(t.id)).slice(0, 8);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ความสนใจ</h1>
      {welcome ? (
        <p role="status" className="rounded-xl bg-primary/5 p-4 text-sm">
          ยินดีต้อนรับ {me.name}! เลือกหมวดที่สนใจ แล้วหน้าแรกจะแนะนำบทความและสินค้าให้ตรงใจคุณ
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>หมวดหมู่ที่สนใจ</CardTitle>
          <p className="text-xs text-muted-foreground">แถบสีใต้ชื่อหมวด = ความสนใจที่ระบบเรียนรู้จากการอ่านและคลิกของคุณ</p>
        </CardHeader>
        <CardContent>
          <InterestsForm
            categories={CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, score: scoreBySlug.get(c.slug) ?? 0 }))}
            initialSelected={prefs.interests.filter((i) => i.isSelected).map((i) => i.slug)}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>แท็กที่ติดตาม ({prefs.followedTags.length})</CardTitle>
          <p className="text-xs text-muted-foreground">เราจะแจ้งเตือนเมื่อมีบทความใหม่ในแท็กเหล่านี้ (เร็วๆ นี้)</p>
        </CardHeader>
        <CardContent className="space-y-5">
          {prefs.followedTags.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {prefs.followedTags.map((tag) => (
                <li key={tag.id} className="flex items-center gap-1">
                  <TagFollowButton tagId={tag.id} tagName={tag.name} returnTo={tagPath(tag.slug)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">ยังไม่ได้ติดตามแท็กใด — กดติดตามได้ที่หน้าแท็ก</p>
          )}
          {suggestions.length > 0 ? (
            <div>
              <p className="mb-2 text-sm font-semibold">แท็กยอดนิยม</p>
              <ul className="flex flex-wrap gap-2">
                {suggestions.map((t) => (
                  <li key={t.id}>
                    <Link href={tagPath(t.slug)} className="block rounded-full bg-muted px-3 py-1.5 text-sm hover:bg-primary hover:text-primary-foreground">
                      #{t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
