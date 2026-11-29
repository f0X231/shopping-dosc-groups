import type { Metadata } from "next";
import Link from "next/link";
import { Eye, FileText, MousePointerClick, Package } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { getDashboardStats } from "@/lib/queries/stats";
import { articlePath } from "@/lib/seo";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "แดชบอร์ด" };

const nf = new Intl.NumberFormat("th-TH");

export default async function DashboardPage() {
  await requireRole(CAN.accessCms);
  const s = await getDashboardStats();

  return (
    <>
      <PageHeader title="แดชบอร์ด" description="ภาพรวมเนื้อหาและประสิทธิภาพลิงก์ Affiliate" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="บทความ" value={nf.format(s.articleTotal)} hint={`เผยแพร่แล้ว ${nf.format(s.articlePublished)}`} icon={FileText} />
        <StatCard label="ยอดวิวรวม" value={nf.format(s.viewTotal)} icon={Eye} />
        <StatCard label="คลิก Affiliate รวม" value={nf.format(s.clickTotal)} hint={`7 วันล่าสุด ${nf.format(s.click7d)}`} icon={MousePointerClick} />
        <StatCard label="สินค้าที่เปิดใช้งาน" value={nf.format(s.productActive)} icon={Package} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 สินค้าที่ถูกคลิกสูงสุด</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {s.topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-lg font-bold text-primary">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${p.id}/edit`} className="block truncate text-sm font-medium hover:text-primary">
                      {p.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {p.brand?.name ? `${p.brand.name} · ` : ""}
                      {PLATFORM_LABEL[p.platform]}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{nf.format(p.clickCount)} คลิก</span>
                </li>
              ))}
              {s.topProducts.length === 0 ? <li className="px-5 py-6 text-sm text-muted-foreground">ยังไม่มีสินค้า</li> : null}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 5 บทความยอดนิยม</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {s.topArticles.map((a, i) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-lg font-bold text-primary">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/articles/${a.id}/edit`} className="block truncate text-sm font-medium hover:text-primary">
                      {a.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      #{a.id} · {nf.format(a._count.clickLogs)} คลิก ·{" "}
                      {a.published ? (
                        <Link href={articlePath(a.category.slug, a.id)} target="_blank" className="hover:text-primary">
                          ดูหน้าเว็บ
                        </Link>
                      ) : (
                        "ฉบับร่าง"
                      )}
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{nf.format(a.viewCount)} วิว</span>
                </li>
              ))}
              {s.topArticles.length === 0 ? <li className="px-5 py-6 text-sm text-muted-foreground">ยังไม่มีบทความ</li> : null}
            </ol>
          </CardContent>
        </Card>
      </div>

      {s.expiringCoupons.length > 0 ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>คูปองที่จะหมดอายุภายใน 7 วัน</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {s.expiringCoupons.map((c) => (
              <Link key={c.id} href={`/admin/coupons/${c.id}/edit`}>
                <Badge variant="warning">
                  {c.code} · {formatThaiDate(c.expiresAt)}
                </Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
