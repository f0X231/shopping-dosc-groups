import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Eye, FileText, Hourglass, MousePointerClick, Package, Percent, ShoppingBag } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { requireRole } from "@/lib/auth";
import { CAN, can } from "@/lib/permissions";
import { getRevenueStats } from "@/lib/queries/conversions";
import { getDashboardStats } from "@/lib/queries/stats";
import { articlePath } from "@/lib/seo";
import { formatBaht, formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "แดชบอร์ด" };

const nf = new Intl.NumberFormat("th-TH");

export default async function DashboardPage() {
  const user = await requireRole(CAN.accessCms);
  // ตัวเลขรายได้เห็นเฉพาะ ADMIN/EDITOR (WRITER เห็นภาพรวมเนื้อหาเหมือนเดิม)
  const showRevenue = can(user.role, "manageConversions");
  const [s, revenue] = await Promise.all([getDashboardStats(), showRevenue ? getRevenueStats() : null]);

  return (
    <>
      <PageHeader title="แดชบอร์ด" description="ภาพรวมเนื้อหาและประสิทธิภาพลิงก์ Affiliate" />

      {revenue ? <RevenueSection revenue={revenue} /> : null}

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

type Revenue = Awaited<ReturnType<typeof getRevenueStats>>;

/** ยอดขายจริง (Phase 8): การ์ดสรุป + Top 5 บทความ/สินค้าทำเงิน (เรียงตามคอมมิชชัน อนุมัติ + รอยืนยัน) */
function RevenueSection({ revenue: r }: { revenue: Revenue }) {
  const rate = r.conversionRate === null ? "–" : `${r.conversionRate.toLocaleString("th-TH", { maximumFractionDigits: 2 })}%`;

  return (
    <section aria-labelledby="revenue-heading" className="mb-6">
      <div className="mb-3 flex items-end justify-between gap-2">
        <h2 id="revenue-heading" className="font-semibold">ยอดขายจริงจาก Affiliate</h2>
        <Link href="/admin/conversions" className="text-sm text-primary hover:underline">
          จัดการยอดขาย →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="ยอดขายรวม (GMV)" value={formatBaht(r.gmv)} hint={`${nf.format(r.liveOrders)} ออเดอร์ (ไม่รวมที่ยกเลิก)`} icon={ShoppingBag} />
        <StatCard label="คอมมิชชันที่อนุมัติแล้ว" value={formatBaht(r.approvedCommission)} hint={`${nf.format(r.approvedOrders)} ออเดอร์`} icon={BadgeCheck} />
        <StatCard label="คอมมิชชันรอยืนยัน" value={formatBaht(r.pendingCommission)} hint={`${nf.format(r.pendingOrders)} ออเดอร์`} icon={Hourglass} />
        <StatCard label="Conversion Rate" value={rate} hint={`ออเดอร์ ÷ คลิกทั้งหมด ${nf.format(r.clickTotal)}`} icon={Percent} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top 5 บทความทำเงินสูงสุด</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {r.topArticles.map((a, i) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-lg font-bold text-primary">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/articles/${a.id}/edit`} className="block truncate text-sm font-medium hover:text-primary">
                      {a.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {nf.format(a.orders)} ออเดอร์ · ยอดขาย {formatBaht(a.orderAmount)}
                      {a.published ? (
                        <>
                          {" · "}
                          <Link href={articlePath(a.category.slug, a.id)} target="_blank" className="hover:text-primary">
                            ดูหน้าเว็บ
                          </Link>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-semibold">{formatBaht(a.commissionAmount)}</span>
                </li>
              ))}
              {r.topArticles.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted-foreground">ยังไม่มียอดขายที่ผูกกับบทความ</li>
              ) : null}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top 5 สินค้าทำรายได้สูงสุด</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ol className="divide-y divide-border">
              {r.topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 text-lg font-bold text-primary">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${p.id}/edit`} className="block truncate text-sm font-medium hover:text-primary">
                      {p.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {p.brand?.name ? `${p.brand.name} · ` : ""}
                      {nf.format(p.orders)} ออเดอร์ · ยอดขาย {formatBaht(p.orderAmount)}
                    </p>
                  </div>
                  <span className="whitespace-nowrap text-sm font-semibold">{formatBaht(p.commissionAmount)}</span>
                </li>
              ))}
              {r.topProducts.length === 0 ? (
                <li className="px-5 py-6 text-sm text-muted-foreground">ยังไม่มียอดขายที่ผูกกับสินค้า</li>
              ) : null}
            </ol>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
