import type { Metadata } from "next";
import { BrandCard } from "@/components/brand/BrandCard";
import { ListingLayout } from "@/components/layout/ListingLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import { getAllBrands } from "@/lib/queries/brands";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 3600;

const TITLE = "แบรนด์ดัง Shopping Mall";
const DESCRIPTION = "รวมแบรนด์ดัง สินค้าแนะนำ บทความรีวิว และโค้ดส่วนลดของแต่ละแบรนด์ไว้ในที่เดียว";

export const metadata: Metadata = buildMetadata({ title: TITLE, description: DESCRIPTION, path: "/shopping/mall" });

export default async function MallPage() {
  const brands = await getAllBrands();

  return (
    <ListingLayout
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: "แบรนด์ดัง", path: "/shopping/mall" },
      ]}
    >
      {brands.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {brands.map((brand) => (
            <BrandCard key={brand.id} brand={brand} />
          ))}
        </div>
      ) : (
        <EmptyState message="ยังไม่มีแบรนด์ในระบบ" />
      )}
    </ListingLayout>
  );
}
