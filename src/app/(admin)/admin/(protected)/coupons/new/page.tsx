import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { CouponForm, EMPTY_COUPON } from "@/components/admin/CouponForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getFormOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "เพิ่มคูปอง" };

export default async function NewCouponPage() {
  await requireRole(CAN.manageCoupons);
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เพิ่มคูปอง" />
      <CouponForm initial={EMPTY_COUPON} options={options} />
    </>
  );
}
