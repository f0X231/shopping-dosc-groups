import type { Metadata } from "next";
import Link from "next/link";
import { deleteCoupon, toggleCouponActive } from "@/actions/coupon.actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { DISCOUNT_TYPE_LABEL, PLATFORM_LABEL } from "@/lib/constants/labels";
import { CAN } from "@/lib/permissions";
import { listCoupons } from "@/lib/queries/admin";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "คูปอง" };

type CouponRow = Awaited<ReturnType<typeof listCoupons>>[number];

function StatusBadge({ c, now }: { c: CouponRow; now: Date }) {
  if (!c.isActive) return <Badge variant="muted">ปิด</Badge>;
  if (c.expiresAt <= now) return <Badge variant="warning">หมดอายุ</Badge>;
  if (c.startsAt !== null && c.startsAt > now) return <Badge variant="warning">รอเริ่ม</Badge>;
  return <Badge variant="success">ใช้ได้</Badge>;
}

function discountText(c: CouponRow): string {
  const value = c.discountValue
    ? ` ${Number(c.discountValue).toLocaleString("th-TH")}${c.discountType === "PERCENT" ? "%" : " ฿"}`
    : "";
  return `${DISCOUNT_TYPE_LABEL[c.discountType]}${value}`;
}

export default async function AdminCouponsPage() {
  await requireRole(CAN.manageCoupons);
  const coupons = await listCoupons();
  const now = new Date();

  const actions = (c: CouponRow) => (
    <>
      <Link href={`/admin/coupons/${c.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm", className: "h-11 flex-1 md:hidden" })}>
        แก้ไข
      </Link>
      <RowAction action={toggleCouponActive.bind(null, c.id)} label={c.isActive ? "ปิด" : "เปิด"} />
      <RowAction action={deleteCoupon.bind(null, c.id)} label="ลบ" variant="destructive" confirmMessage={`ลบคูปอง ${c.code}?`} />
    </>
  );

  return (
    <>
      <PageHeader title="คูปองส่วนลด" createHref="/admin/coupons/new" createLabel="เพิ่มคูปอง" />

      <ul className="space-y-3 md:hidden">
        {coupons.map((c) => (
          <li key={c.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-1 flex items-center justify-between gap-2">
              <code className="font-mono text-sm font-bold">{c.code}</code>
              <StatusBadge c={c} now={now} />
            </div>
            <Link href={`/admin/coupons/${c.id}/edit`} className="font-semibold leading-snug hover:text-primary">
              {c.title}
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              {discountText(c)} · {c.brand?.name ? `${c.brand.name} · ` : ""}
              {PLATFORM_LABEL[c.platform]} · หมดอายุ {formatThaiDate(c.expiresAt)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">{actions(c)}</div>
          </li>
        ))}
        {coupons.length === 0 ? <li className="py-10 text-center text-sm text-muted-foreground">ยังไม่มีคูปอง</li> : null}
      </ul>

      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <Th>โค้ด</Th>
              <Th>คูปอง</Th>
              <Th>ส่วนลด</Th>
              <Th>สถานะ</Th>
              <Th>หมดอายุ</Th>
              <Th className="text-right">จัดการ</Th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-muted/30">
                <Td className="font-mono font-semibold">{c.code}</Td>
                <Td className="max-w-sm">
                  <Link href={`/admin/coupons/${c.id}/edit`} className="line-clamp-2 font-medium hover:text-primary">
                    {c.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {c.brand?.name ? `${c.brand.name} · ` : ""}
                    {PLATFORM_LABEL[c.platform]}
                  </p>
                </Td>
                <Td className="whitespace-nowrap">{discountText(c)}</Td>
                <Td>
                  <StatusBadge c={c} now={now} />
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{formatThaiDate(c.expiresAt)}</Td>
                <Td>
                  <div className="flex justify-end gap-1.5">{actions(c)}</div>
                </Td>
              </tr>
            ))}
            {coupons.length === 0 ? (
              <tr>
                <Td colSpan={6} className="py-10 text-center text-muted-foreground">
                  ยังไม่มีคูปอง
                </Td>
              </tr>
            ) : null}
          </tbody>
        </Table>
      </div>
    </>
  );
}
