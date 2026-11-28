import type { Metadata } from "next";
import { BrandForm, EMPTY_BRAND } from "@/components/admin/BrandForm";
import { PageHeader } from "@/components/admin/PageHeader";

export const metadata: Metadata = { title: "เพิ่มแบรนด์" };

export default function NewBrandPage() {
  return (
    <>
      <PageHeader title="เพิ่มแบรนด์" />
      <BrandForm initial={EMPTY_BRAND} />
    </>
  );
}
