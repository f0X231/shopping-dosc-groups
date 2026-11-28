import type { Metadata } from "next";
import { CouponCard } from "@/components/coupon/CouponCard";
import { ListingLayout } from "@/components/layout/ListingLayout";
import { EmptyState } from "@/components/ui/EmptyState";
import { getActiveCoupons } from "@/lib/queries/coupons";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 600;

const TITLE = "โค้ดส่วนลด คูปองล่าสุด";
const DESCRIPTION = "รวมโค้ดส่วนลด คูปองส่งฟรี และโค้ดลดราคาที่ยังใช้ได้ จาก Shopee, Lazada, TikTok Shop และแบรนด์ดัง อัปเดตทุกวัน";

export const metadata: Metadata = buildMetadata({ title: TITLE, description: DESCRIPTION, path: "/shopping/coupon" });

export default async function CouponPage() {
  const coupons = await getActiveCoupons();

  return (
    <ListingLayout
      title={TITLE}
      description={DESCRIPTION}
      breadcrumbs={[
        { name: "หน้าแรก", path: "/shopping" },
        { name: "คูปอง", path: "/shopping/coupon" },
      ]}
    >
      {coupons.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {coupons.map((coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </div>
      ) : (
        <EmptyState message="ยังไม่มีคูปองที่ใช้ได้ในขณะนี้" />
      )}
    </ListingLayout>
  );
}
