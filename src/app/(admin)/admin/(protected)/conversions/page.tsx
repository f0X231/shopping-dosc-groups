import type { Metadata } from "next";
import Link from "next/link";
import { deleteConversion, updateConversionStatus } from "@/actions/conversion.actions";
import { AdminPager } from "@/components/admin/AdminPager";
import { ConversionImportForm } from "@/components/admin/ConversionImportForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { RowAction } from "@/components/admin/RowAction";
import { Badge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import type { ConversionStatus, Platform } from "@/generated/prisma/enums";
import { requireRole } from "@/lib/auth";
import { CONVERSION_STATUS_LABEL, PLATFORM_LABEL } from "@/lib/constants/labels";
import { parsePage } from "@/lib/pagination";
import { CAN } from "@/lib/permissions";
import { type ConversionRow, getConversionTotals, listConversions } from "@/lib/queries/conversions";
import { articlePath } from "@/lib/seo";
import { cn, formatBaht, formatThaiDateTime } from "@/lib/utils";
import { CONVERSION_STATUSES } from "@/lib/validations/conversion";
import { PLATFORMS } from "@/lib/validations/product";

export const metadata: Metadata = { title: "ยอดขาย" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const nf = new Intl.NumberFormat("th-TH");

const STATUS_VARIANT: Record<ConversionStatus, "success" | "warning" | "muted"> = {
  APPROVED: "success",
  PENDING: "warning",
  REJECTED: "muted",
};

function StatusBadge({ status }: { status: ConversionStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{CONVERSION_STATUS_LABEL[status]}</Badge>;
}

/** ที่มาของออเดอร์: บทความ → สินค้า → เวลาคลิก */
function Source({ c }: { c: ConversionRow }) {
  return (
    <div className="space-y-0.5 text-xs">
      {c.article ? (
        <p className="line-clamp-1">
          <span className="text-muted-foreground">บทความ: </span>
          <Link href={`/admin/articles/${c.article.id}/edit`} className="font-medium hover:text-primary">
            {c.article.title}
          </Link>{" "}
          <Link href={articlePath(c.article.category.slug, c.article.id)} target="_blank" className="text-muted-foreground hover:text-primary">
            ↗
          </Link>
        </p>
      ) : null}
      {c.product ? (
        <p className="line-clamp-1">
          <span className="text-muted-foreground">สินค้า: </span>
          <Link href={`/admin/products/${c.product.id}/edit`} className="font-medium hover:text-primary">
            {c.product.name}
          </Link>
        </p>
      ) : null}
      <p className="text-muted-foreground">
        {c.clickLog
          ? `คลิกเมื่อ ${formatThaiDateTime(c.clickLog.createdAt)} (#${c.clickLogId})`
          : c.article || c.product
            ? "ไม่พบข้อมูลคลิก"
            : "ไม่ทราบที่มา (ไม่มี Sub-ID ของเว็บ)"}
      </p>
    </div>
  );
}

function filterHref(params: { status?: string; platform?: string }): string {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.platform) qs.set("platform", params.platform);
  const s = qs.toString();
  return s ? `/admin/conversions?${s}` : "/admin/conversions";
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm md:min-h-8",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}

export default async function AdminConversionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole(CAN.manageConversions);

  const sp = await searchParams;
  const statusParam = one(sp.status);
  const status = CONVERSION_STATUSES.find((s) => s === statusParam);
  const platformParam = one(sp.platform);
  const platform = PLATFORMS.find((p) => p === platformParam) as Platform | undefined;
  const page = parsePage(sp.page);

  const [list, totals] = await Promise.all([listConversions({ status, platform, page }), getConversionTotals(platform)]);
  const allCount = totals.PENDING.count + totals.APPROVED.count + totals.REJECTED.count;

  const actions = (c: ConversionRow) => (
    <>
      {c.status !== "APPROVED" ? (
        <RowAction action={updateConversionStatus.bind(null, c.id, "APPROVED")} label="อนุมัติ" confirmMessage={`ยืนยันว่าออเดอร์ ${c.externalOrderId} ได้รับอนุมัติแล้ว?`} />
      ) : null}
      {c.status !== "REJECTED" ? (
        <RowAction action={updateConversionStatus.bind(null, c.id, "REJECTED")} label="ยกเลิก" confirmMessage={`ตั้งออเดอร์ ${c.externalOrderId} เป็นยกเลิก/ปฏิเสธ?`} />
      ) : null}
      <RowAction
        action={deleteConversion.bind(null, c.id)}
        label="ลบ"
        variant="destructive"
        confirmMessage={`ลบออเดอร์ ${c.externalOrderId}? (ใช้กับข้อมูลที่นำเข้าผิดเท่านั้น — นำเข้าไฟล์เดิมอีกครั้งจะได้ออเดอร์นี้กลับมา)`}
      />
    </>
  );

  return (
    <>
      <PageHeader title="ยอดขายจริง (Conversions)" description="ออเดอร์จาก Marketplace ที่ผูกกับคลิกผ่าน Sub-ID — นำเข้าด้วย CSV หรือรับอัตโนมัติผ่าน Webhook" />

      <ConversionImportForm />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {(["APPROVED", "PENDING", "REJECTED"] as const).map((s) => (
          <div key={s} className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {CONVERSION_STATUS_LABEL[s]} · {nf.format(totals[s].count)} ออเดอร์
            </p>
            <p className="mt-0.5 text-xl font-bold">{formatBaht(totals[s].commissionAmount)}</p>
            <p className="text-xs text-muted-foreground">ยอดสั่งซื้อ {formatBaht(totals[s].orderAmount)}</p>
          </div>
        ))}
      </div>

      <nav aria-label="กรองตามสถานะ" className="-mx-4 mb-2 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <Chip href={filterHref({ platform })} active={!status}>
          ทั้งหมด <span className="opacity-70">{nf.format(allCount)}</span>
        </Chip>
        {CONVERSION_STATUSES.map((s) => (
          <Chip key={s} href={filterHref({ status: s, platform })} active={status === s}>
            {CONVERSION_STATUS_LABEL[s]} <span className="opacity-70">{nf.format(totals[s].count)}</span>
          </Chip>
        ))}
      </nav>
      <nav aria-label="กรองตามแพลตฟอร์ม" className="-mx-4 mb-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <Chip href={filterHref({ status })} active={!platform}>
          ทุกแพลตฟอร์ม
        </Chip>
        {PLATFORMS.map((p) => (
          <Chip key={p} href={filterHref({ status, platform: p })} active={platform === p}>
            {PLATFORM_LABEL[p]}
          </Chip>
        ))}
      </nav>

      <ul className="space-y-3 md:hidden">
        {list.items.map((c) => (
          <li key={c.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-1 flex items-center justify-between gap-2">
              <code className="truncate font-mono text-sm font-bold">{c.externalOrderId}</code>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-xs text-muted-foreground">
              {PLATFORM_LABEL[c.platform]} · สั่งซื้อ {formatThaiDateTime(c.orderedAt)}
            </p>
            <p className="mt-2 text-sm">
              คอมมิชชัน <b>{formatBaht(c.commissionAmount)}</b>
              <span className="text-muted-foreground"> · ยอดสั่งซื้อ {formatBaht(c.orderAmount)}</span>
            </p>
            <div className="mt-2">
              <Source c={c} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">{actions(c)}</div>
          </li>
        ))}
        {list.items.length === 0 ? <li className="py-10 text-center text-sm text-muted-foreground">ยังไม่มีออเดอร์ — นำเข้าไฟล์ CSV เพื่อเริ่มต้น</li> : null}
      </ul>

      <div className="hidden md:block">
        <Table>
          <thead>
            <tr>
              <Th>ออเดอร์</Th>
              <Th>ที่มา</Th>
              <Th className="text-right">ยอดสั่งซื้อ</Th>
              <Th className="text-right">คอมมิชชัน</Th>
              <Th>สถานะ</Th>
              <Th className="text-right">จัดการ</Th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((c) => (
              <tr key={c.id} className="hover:bg-muted/30">
                <Td className="whitespace-nowrap">
                  <code className="font-mono text-sm font-semibold">{c.externalOrderId}</code>
                  <p className="text-xs text-muted-foreground">
                    {PLATFORM_LABEL[c.platform]} · {formatThaiDateTime(c.orderedAt)}
                  </p>
                </Td>
                <Td className="max-w-sm">
                  <Source c={c} />
                </Td>
                <Td className="whitespace-nowrap text-right">{formatBaht(c.orderAmount)}</Td>
                <Td className="whitespace-nowrap text-right font-semibold">{formatBaht(c.commissionAmount)}</Td>
                <Td>
                  <StatusBadge status={c.status} />
                  {c.settledAt ? <p className="mt-0.5 whitespace-nowrap text-xs text-muted-foreground">{formatThaiDateTime(c.settledAt)}</p> : null}
                </Td>
                <Td>
                  <div className="flex justify-end gap-1.5">{actions(c)}</div>
                </Td>
              </tr>
            ))}
            {list.items.length === 0 ? (
              <tr>
                <Td colSpan={6} className="py-10 text-center text-muted-foreground">
                  ยังไม่มีออเดอร์ — นำเข้าไฟล์ CSV เพื่อเริ่มต้น
                </Td>
              </tr>
            ) : null}
          </tbody>
        </Table>
      </div>

      <AdminPager
        basePath="/admin/conversions"
        params={{ status, platform }}
        page={list.page}
        totalPages={list.totalPages}
        total={list.total}
      />
    </>
  );
}
