import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { notFound } from "next/navigation";
import { CouponForm } from "@/components/admin/CouponForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { toBangkokInput } from "@/lib/datetime";
import { getCouponForEdit, getFormOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "แก้ไขคูปอง" };

export default async function EditCouponPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(CAN.manageCoupons);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [coupon, options] = await Promise.all([getCouponForEdit(id), getFormOptions()]);
  if (!coupon) notFound();

  return (
    <>
      <PageHeader title={`แก้ไขคูปอง ${coupon.code}`} />
      <CouponForm
        id={coupon.id}
        options={options}
        initial={{
          code: coupon.code,
          title: coupon.title,
          description: coupon.description ?? "",
          discountType: coupon.discountType,
          discountValue: coupon.discountValue ?? "",
          minSpend: coupon.minSpend ?? "",
          maxDiscount: coupon.maxDiscount ?? "",
          platform: coupon.platform,
          url: coupon.url ?? "",
          startsAt: toBangkokInput(coupon.startsAt),
          expiresAt: toBangkokInput(coupon.expiresAt),
          isActive: coupon.isActive,
          brandId: coupon.brandId ? String(coupon.brandId) : "",
        }}
      />
    </>
  );
}
