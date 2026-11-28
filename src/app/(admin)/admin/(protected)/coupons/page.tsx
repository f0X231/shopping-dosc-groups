import type { Metadata } from "next";
import Link from "next/link";
import { deleteCoupon, toggleCouponActive } from "@/actions/coupon.actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { DISCOUNT_TYPE_LABEL, PLATFORM_LABEL } from "@/lib/constants/labels";
import { listCoupons } from "@/lib/queries/admin";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "คูปอง" };

export default async function AdminCouponsPage() {
  const coupons = await listCoupons();
  const now = new Date();

  return (
    <>
      <PageHeader title="คูปองส่วนลด" createHref="/admin/coupons/new" createLabel="เพิ่มคูปอง" />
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
          {coupons.map((c) => {
            const expired = c.expiresAt <= now;
            const scheduled = c.startsAt !== null && c.startsAt > now;
            return (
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
                <Td className="whitespace-nowrap">
                  {DISCOUNT_TYPE_LABEL[c.discountType]}
                  {c.discountValue ? ` ${Number(c.discountValue).toLocaleString("th-TH")}${c.discountType === "PERCENT" ? "%" : " ฿"}` : ""}
                </Td>
                <Td>
                  {!c.isActive ? (
                    <Badge variant="muted">ปิด</Badge>
                  ) : expired ? (
                    <Badge variant="warning">หมดอายุ</Badge>
                  ) : scheduled ? (
                    <Badge variant="warning">รอเริ่ม</Badge>
                  ) : (
                    <Badge variant="success">ใช้ได้</Badge>
                  )}
                </Td>
                <Td className="whitespace-nowrap text-muted-foreground">{formatThaiDate(c.expiresAt)}</Td>
                <Td>
                  <div className="flex justify-end gap-1.5">
                    <RowAction action={toggleCouponActive.bind(null, c.id)} label={c.isActive ? "ปิด" : "เปิด"} />
                    <RowAction action={deleteCoupon.bind(null, c.id)} label="ลบ" variant="destructive" confirmMessage={`ลบคูปอง ${c.code}?`} />
                  </div>
                </Td>
              </tr>
            );
          })}
          {coupons.length === 0 ? (
            <tr>
              <Td colSpan={6} className="py-10 text-center text-muted-foreground">
                ยังไม่มีคูปอง
              </Td>
            </tr>
          ) : null}
        </tbody>
      </Table>
    </>
  );
}
