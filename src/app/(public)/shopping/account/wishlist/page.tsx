import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductCatalogCard } from "@/components/product/ProductCatalogCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { countUnavailableWishlist, getWishlistProducts } from "@/lib/queries/customer";
import { CATALOG_PATH } from "@/lib/seo";

export const metadata: Metadata = { title: "สินค้าที่บันทึก" };

export default async function WishlistPage() {
  const me = await getCurrentCustomer();
  if (!me) redirect("/shopping/login?callbackUrl=%2Fshopping%2Faccount%2Fwishlist");
  const [products, unavailable] = await Promise.all([getWishlistProducts(me.id), countUnavailableWishlist(me.id)]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">สินค้าที่บันทึก ({products.length})</h1>
      <p className="text-sm text-muted-foreground">กดปุ่มร้านเพื่อดูราคาล่าสุด หรือกดหัวใจเพื่อนำออก</p>
      {unavailable > 0 ? (
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">มีสินค้าที่บันทึกไว้ {unavailable} รายการที่ไม่มีจำหน่ายแล้ว จึงไม่แสดง</p>
      ) : null}
      {products.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {products.map((product) => (
            <ProductCatalogCard key={product.id} product={product} refreshOnWishlistChange />
          ))}
        </div>
      ) : (
        <EmptyState message="ยังไม่มีสินค้าที่บันทึก — กดรูปหัวใจบนการ์ดสินค้าเพื่อบันทึก" href={CATALOG_PATH} linkLabel="ไปเลือกสินค้า" />
      )}
    </div>
  );
}
