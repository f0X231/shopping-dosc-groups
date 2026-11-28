import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/PageHeader";
import { EMPTY_PRODUCT, ProductForm } from "@/components/admin/ProductForm";
import { getFormOptions } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "เพิ่มสินค้า" };

export default async function NewProductPage() {
  const options = await getFormOptions();
  return (
    <>
      <PageHeader title="เพิ่มสินค้า" />
      <ProductForm initial={EMPTY_PRODUCT} options={options} />
    </>
  );
}
