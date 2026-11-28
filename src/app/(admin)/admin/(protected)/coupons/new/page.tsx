import type { Metadata } from "next";
import { CouponForm, EMPTY_COUPON } from "@/components/admin/CouponForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getFormOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "เพิ่มคูปอง" };

export default async function NewCouponPage() {
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เพิ่มคูปอง" />
      <CouponForm initial={EMPTY_COUPON} options={options} />
    </>
  );
}
