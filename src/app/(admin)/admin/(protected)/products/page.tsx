import type { Metadata } from "next";
import Link from "next/link";
import { deleteProduct, toggleProductActive } from "@/actions/product.actions";
import { AdminPager } from "@/components/admin/AdminPager";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Table, Td, Th } from "@/components/ui/table";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { parsePage } from "@/lib/pagination";
import { listProducts } from "@/lib/queries/admin";
import { formatPrice } from "@/lib/utils";
import { PLATFORMS } from "@/lib/validations/product";

export const metadata: Metadata = { title: "สินค้า" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q);
  const platformParam = one(sp.platform);
  const platform = PLATFORMS.find((p) => p === platformParam);
  const page = parsePage(sp.page);
  const data = await listProducts({ q, platform, page });

  return (
    <>
      <PageHeader title="คลังสินค้า Affiliate" description="แก้ราคา/ลิงก์ที่นี่ที่เดียว ทุกบทความที่ใช้สินค้านี้จะอัปเดตตาม" createHref="/admin/products/new" createLabel="เพิ่มสินค้า" />

      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder="ค้นหาชื่อ, SKU หรือ ID" className="w-64" aria-label="ค้นหา" />
        <Select name="platform" defaultValue={platform ?? ""} className="w-44" aria-label="แพลตฟอร์ม">
          <option value="">ทุกแพลตฟอร์ม</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {PLATFORM_LABEL[p]}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonVariants({ variant: "outline" })}>
          กรอง
        </button>
      </form>

      <Table>
        <thead>
          <tr>
            <Th>ID</Th>
            <Th>สินค้า</Th>
            <Th className="text-right">ราคา</Th>
            <Th>สถานะ</Th>
            <Th className="text-right">บทความ</Th>
            <Th className="text-right">คลิก</Th>
            <Th className="text-right">จัดการ</Th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((p) => (
            <tr key={p.id} className="hover:bg-muted/30">
              <Td className="text-muted-foreground">{p.id}</Td>
              <Td className="max-w-md">
                <Link href={`/admin/products/${p.id}/edit`} className="line-clamp-2 font-medium hover:text-primary">
                  {p.name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {p.brandName ? `${p.brandName} · ` : ""}
                  {PLATFORM_LABEL[p.platform]}
                  {p.sku ? ` · ${p.sku}` : ""}
                </p>
              </Td>
              <Td className="whitespace-nowrap text-right">
                <span className="font-semibold">{formatPrice(p.price)}</span>
                {p.originalPrice ? <s className="block text-xs text-muted-foreground">{formatPrice(p.originalPrice)}</s> : null}
              </Td>
              <Td>{p.isActive ? <Badge variant="success">เปิด</Badge> : <Badge variant="muted">ปิด</Badge>}</Td>
              <Td className="text-right tabular-nums">{p.articleCount}</Td>
              <Td className="text-right tabular-nums">{p.clickCount.toLocaleString("th-TH")}</Td>
              <Td>
                <div className="flex justify-end gap-1.5">
                  <Link href={`/go/${p.id}`} target="_blank" className={buttonVariants({ variant: "ghost", size: "sm" })} title="ทดสอบลิงก์ (นับเป็นคลิก)">
                    ทดสอบลิงก์
                  </Link>
                  <RowAction action={toggleProductActive.bind(null, p.id)} label={p.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"} />
                  <RowAction action={deleteProduct.bind(null, p.id)} label="ลบ" variant="destructive" confirmMessage={`ลบสินค้า "${p.name}" ถาวร? (ประวัติคลิกจะถูกลบด้วย)`} />
                </div>
              </Td>
            </tr>
          ))}
          {data.items.length === 0 ? (
            <tr>
              <Td colSpan={7} className="py-10 text-center text-muted-foreground">
                ไม่พบสินค้า
              </Td>
            </tr>
          ) : null}
        </tbody>
      </Table>
      <AdminPager basePath="/admin/products" params={{ q, platform }} page={data.page} totalPages={data.totalPages} total={data.total} />
    </>
  );
}
