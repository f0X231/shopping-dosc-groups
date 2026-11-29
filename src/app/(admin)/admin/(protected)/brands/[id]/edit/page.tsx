import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { notFound } from "next/navigation";
import { BrandForm } from "@/components/admin/BrandForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { getBrandForEdit } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "แก้ไขแบรนด์" };

export default async function EditBrandPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(CAN.manageBrands);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const brand = await getBrandForEdit(id);
  if (!brand) notFound();

  return (
    <>
      <PageHeader title={`แก้ไขแบรนด์: ${brand.name}`} />
      <BrandForm
        id={brand.id}
        initial={{
          name: brand.name,
          slug: brand.slug,
          logoUrl: brand.logoUrl ?? "",
          bannerUrl: brand.bannerUrl ?? "",
          description: brand.description ?? "",
          websiteUrl: brand.websiteUrl ?? "",
          isFeatured: brand.isFeatured,
          sortOrder: String(brand.sortOrder),
        }}
      />
    </>
  );
}
