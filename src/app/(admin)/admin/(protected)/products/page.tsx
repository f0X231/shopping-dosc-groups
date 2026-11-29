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
import { requireRole } from "@/lib/auth";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import { parsePage } from "@/lib/pagination";
import { CAN, can } from "@/lib/permissions";
import { listProducts } from "@/lib/queries/admin";
import { formatPrice } from "@/lib/utils";
import { PLATFORMS } from "@/lib/validations/product";

export const metadata: Metadata = { title: "สินค้า" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireRole(CAN.createProduct);
  const canManage = can(user.role, "manageProducts");

  const sp = await searchParams;
  const q = one(sp.q);
  const platformParam = one(sp.platform);
  const platform = PLATFORMS.find((p) => p === platformParam);
  const page = parsePage(sp.page);
  const data = await listProducts({ q, platform, page });

  const actions = (p: (typeof data.items)[number]) =>
    canManage ? (
      <>
        <Link
          href={`/admin/products/${p.id}/edit`}
          className={buttonVariants({ variant: "outline", size: "sm", className: "h-11 flex-1 md:hidden" })}
        >
          แก้ไข
        </Link>
        <RowAction action={toggleProductActive.bind(null, p.id)} label={p.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"} />
        <RowAction action={deleteProduct.bind(null, p.id)} label="ลบ" variant="destructive" confirmMessage={`ลบสินค้า "${p.name}" ถาวร? (ประวัติคลิกจะถูกลบด้วย)`} />
      </>
    ) : null;

  const name = (p: (typeof data.items)[number], className: string) =>
    canManage ? (
      <Link href={`/admin/products/${p.id}/edit`} className={`${className} hover:text-primary`}>
        {p.name}
      </Link>
    ) : (
      <span className={className}>{p.name}</span>
    );

  return (
    <>
      <PageHeader
        title="คลังสินค้า Affiliate"
        description={canManage ? "แก้ราคา/ลิงก์ที่นี่ที่เดียว ทุกบทความที่ใช้สินค้านี้จะอัปเดตตาม" : "นักเขียนเพิ่มสินค้าใหม่ได้ — การแก้ไขสินค้าเดิมทำโดยบรรณาธิการ"}
        createHref="/admin/products/new"
        createLabel="เพิ่มสินค้า"
      />

      <form className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="search">
        <Input name="q" defaultValue={q} placeholder="ค้นหาชื่อ, SKU หรือ ID" className="col-span-2 h-11 sm:h-9 sm:w-64" aria-label="ค้นหา" />
        <Select name="platform" defaultValue={platform ?? ""} className="h-11 sm:h-9 sm:w-44" aria-label="แพลตฟอร์ม">
          <option value="">ทุกแพลตฟอร์ม</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {PLATFORM_LABEL[p]}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonVariants({ variant: "outline", className: "h-11 sm:h-9" })}>
          กรอง
        </button>
      </form>

      <ul className="space-y-3 md:hidden">
        {data.items.map((p) => (
          <li key={p.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-1 flex items-start justify-between gap-2">
              {p.isActive ? <Badge variant="success">เปิด</Badge> : <Badge variant="muted">ปิด</Badge>}
              <span className="text-xs text-muted-foreground">#{p.id}</span>
            </div>
            {name(p, "font-semibold leading-snug")}
            <p className="mt-1 text-xs text-muted-foreground">
              {p.brandName ? `${p.brandName} · ` : ""}
              {PLATFORM_LABEL[p.platform]}
                    {p.offerCount > 1 ? ` +${p.offerCount - 1} ร้าน` : ""} · {p.articleCount} บทความ · {p.clickCount.toLocaleString("th-TH")} คลิก
            </p>
            <p className="mt-1">
              <span className="font-bold text-sale">{formatPrice(p.price)}</span>
              {p.originalPrice ? <s className="ml-2 text-xs text-muted-foreground">{formatPrice(p.originalPrice)}</s> : null}
            </p>
            {canManage ? <div className="mt-3 flex flex-wrap gap-2">{actions(p)}</div> : null}
          </li>
        ))}
        {data.items.length === 0 ? <li className="py-10 text-center text-sm text-muted-foreground">ไม่พบสินค้า</li> : null}
      </ul>

      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <Th>ID</Th>
              <Th>สินค้า</Th>
              <Th className="text-right">ราคาเริ่มต้น</Th>
              <Th>สถานะ</Th>
              <Th className="text-right">บทความ</Th>
              <Th className="text-right">คลิก</Th>
              {canManage ? <Th className="text-right">จัดการ</Th> : null}
            </tr>
          </thead>
          <tbody>
            {data.items.map((p) => (
              <tr key={p.id} className="hover:bg-muted/30">
                <Td className="text-muted-foreground">{p.id}</Td>
                <Td className="max-w-md">
                  {name(p, "line-clamp-2 font-medium")}
                  <p className="text-xs text-muted-foreground">
                    {p.brandName ? `${p.brandName} · ` : ""}
                    {PLATFORM_LABEL[p.platform]}
                    {p.offerCount > 1 ? ` +${p.offerCount - 1} ร้าน` : ""}
                    {p.sku ? ` · ${p.sku}` : ""}
                    {p.updatedByName ? ` · แก้ไขโดย ${p.updatedByName}` : ""}
                  </p>
                </Td>
                <Td className="whitespace-nowrap text-right">
                  <span className="font-semibold">{formatPrice(p.price)}</span>
                  {p.originalPrice ? <s className="block text-xs text-muted-foreground">{formatPrice(p.originalPrice)}</s> : null}
                </Td>
                <Td>{p.isActive ? <Badge variant="success">เปิด</Badge> : <Badge variant="muted">ปิด</Badge>}</Td>
                <Td className="text-right tabular-nums">{p.articleCount}</Td>
                <Td className="text-right tabular-nums">{p.clickCount.toLocaleString("th-TH")}</Td>
                {canManage ? (
                  <Td>
                    <div className="flex justify-end gap-1.5">{actions(p)}</div>
                  </Td>
                ) : null}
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
      </div>
      <AdminPager basePath="/admin/products" params={{ q, platform }} page={data.page} totalPages={data.totalPages} total={data.total} />
    </>
  );
}
