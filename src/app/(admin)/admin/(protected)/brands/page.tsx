import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { CAN } from "@/lib/permissions";
import Link from "next/link";
import { deleteBrand } from "@/actions/brand.actions";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, Td, Th } from "@/components/ui/table";
import { listBrands } from "@/lib/queries/admin";
import { brandPath } from "@/lib/seo";

export const metadata: Metadata = { title: "แบรนด์" };

export default async function AdminBrandsPage() {
  await requireRole(CAN.manageBrands);
  const brands = await listBrands();

  return (
    <>
      <PageHeader title="แบรนด์ใน Mall" createHref="/admin/brands/new" createLabel="เพิ่มแบรนด์" />
      <Table>
        <thead>
          <tr>
            <Th>ลำดับ</Th>
            <Th>แบรนด์</Th>
            <Th className="text-right">สินค้า</Th>
            <Th className="text-right">บทความ</Th>
            <Th className="text-right">คูปอง</Th>
            <Th className="text-right">จัดการ</Th>
          </tr>
        </thead>
        <tbody>
          {brands.map((b) => (
            <tr key={b.id} className="hover:bg-muted/30">
              <Td className="text-muted-foreground">{b.sortOrder}</Td>
              <Td>
                <Link href={`/admin/brands/${b.id}/edit`} className="font-medium hover:text-primary">
                  {b.name}
                </Link>{" "}
                {b.isFeatured ? <Badge>แบรนด์ดัง</Badge> : null}
                <p className="text-xs text-muted-foreground">{brandPath(b.slug)}</p>
              </Td>
              <Td className="text-right tabular-nums">{b._count.products}</Td>
              <Td className="text-right tabular-nums">{b._count.articles}</Td>
              <Td className="text-right tabular-nums">{b._count.coupons}</Td>
              <Td>
                <div className="flex justify-end gap-1.5">
                  <Link href={brandPath(b.slug)} target="_blank" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                    ดู
                  </Link>
                  <RowAction
                    action={deleteBrand.bind(null, b.id)}
                    label="ลบ"
                    variant="destructive"
                    confirmMessage={`ลบแบรนด์ "${b.name}"? สินค้า บทความ และคูปองของแบรนด์จะไม่ถูกลบ แต่จะไม่ผูกกับแบรนด์ใดอีก`}
                  />
                </div>
              </Td>
            </tr>
          ))}
          {brands.length === 0 ? (
            <tr>
              <Td colSpan={6} className="py-10 text-center text-muted-foreground">
                ยังไม่มีแบรนด์
              </Td>
            </tr>
          ) : null}
        </tbody>
      </Table>
    </>
  );
}
