import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { BrandForm, EMPTY_BRAND } from "@/components/admin/BrandForm";
import { PageHeader } from "@/components/admin/PageHeader";

export const metadata: Metadata = { title: "เพิ่มแบรนด์" };

export default async function NewBrandPage() {
  await requireRole(CAN.manageBrands);
  return (
    <>
      <PageHeader title="เพิ่มแบรนด์" />
      <BrandForm initial={EMPTY_BRAND} />
    </>
  );
}
