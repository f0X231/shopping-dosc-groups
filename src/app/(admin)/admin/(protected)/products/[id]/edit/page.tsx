import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/PageHeader";
import { ProductForm } from "@/components/admin/ProductForm";
import { getFormOptions, getProductForEdit } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "แก้ไขสินค้า" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [product, options] = await Promise.all([getProductForEdit(id), getFormOptions()]);
  if (!product) notFound();

  return (
    <>
      <PageHeader title={`แก้ไขสินค้า #${product.id}`} />
      <ProductForm
        id={product.id}
        options={options}
        initial={{
          name: product.name,
          description: product.description ?? "",
          imageUrl: product.imageUrl ?? "",
          price: product.price,
          originalPrice: product.originalPrice ?? "",
          affiliateUrl: product.affiliateUrl,
          platform: product.platform,
          sku: product.sku ?? "",
          brandId: product.brandId ? String(product.brandId) : "",
          categoryId: product.categoryId ? String(product.categoryId) : "",
          isActive: product.isActive,
        }}
      />
    </>
  );
}
