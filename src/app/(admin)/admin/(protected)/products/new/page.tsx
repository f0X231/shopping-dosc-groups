import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import { PageHeader } from "@/components/admin/PageHeader";
import { emptyProduct, ProductForm } from "@/components/admin/ProductForm";
import { getFormOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "เพิ่มสินค้า" };

export default async function NewProductPage() {
  await requireRole(CAN.createProduct);
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เพิ่มสินค้า" />
      <ProductForm initial={emptyProduct()} options={options} />
    </>
  );
}
