"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import type { Platform } from "@/generated/prisma/enums";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/input";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import type { ImportResponse, ImportSummary } from "@/lib/conversions/types";

const IMPORT_PLATFORMS: readonly Platform[] = ["SHOPEE", "LAZADA", "TIKTOK_SHOP", "AMAZON", "OFFICIAL_STORE", "OTHER"];
const MAX_BYTES = 5 * 1024 * 1024;
const nf = new Intl.NumberFormat("th-TH");

/** อัปโหลดรายงาน Conversion (.csv) → POST /api/admin/conversions/import → แสดงสรุปผล */
export function ConversionImportForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [platform, setPlatform] = useState<Platform>("SHOPEE");
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    setError(null);
    setSummary(null);
    if (!file) return setError("กรุณาเลือกไฟล์ .csv");
    if (file.size > MAX_BYTES) return setError("ไฟล์ใหญ่เกิน 5MB — แบ่งไฟล์แล้วนำเข้าทีละส่วน");

    const body = new FormData();
    body.set("file", file);
    body.set("platform", platform);
    startTransition(async () => {
      try {
        const res = await fetch("/api/admin/conversions/import", { method: "POST", body });
        const data = (await res.json()) as ImportResponse;
        if (!data.ok) {
          setError(data.error);
          return;
        }
        setSummary(data.summary);
        if (fileRef.current) fileRef.current.value = "";
        setFileName(null);
        router.refresh();
      } catch {
        setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
      }
    });
  }

  return (
    <section className="mb-6 rounded-xl border border-border bg-card p-4 md:p-5" aria-labelledby="import-heading">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="import-heading" className="font-semibold">นำเข้ายอดขายจากไฟล์ CSV</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            รายงาน Conversion จาก Shopee Affiliate / Lazada Affiliate / TikTok Shop — นำเข้าไฟล์เดิมซ้ำได้ ระบบอัปเดตสถานะให้โดยไม่สร้างออเดอร์ซ้ำ
          </p>
        </div>
        {/* route handler ตอบไฟล์แนบ — ใช้ <a> ธรรมดา (ไม่ใช่ next/link) */}
        <a href="/api/admin/conversions/template" className={buttonVariants({ variant: "outline", className: "h-11 md:h-9" })} download>
          <Download aria-hidden />
          ไฟล์ตัวอย่าง CSV (Template)
        </a>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-[1fr_12rem_auto] md:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="conversion-file">ไฟล์รายงาน (.csv, UTF-8, ไม่เกิน 5MB)</Label>
          <label
            htmlFor="conversion-file"
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input px-3 text-sm text-muted-foreground hover:bg-muted/40 md:min-h-9"
          >
            <Upload className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{fileName ?? "แตะเพื่อเลือกไฟล์"}</span>
          </label>
          <input
            ref={fileRef}
            id="conversion-file"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="conversion-platform">แพลตฟอร์ม (ถ้าไฟล์ไม่มีคอลัมน์ Platform)</Label>
          <Select
            id="conversion-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform)}
            className="h-11 md:h-9"
          >
            {IMPORT_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABEL[p]}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" disabled={pending} className="h-11 md:h-9">
          {pending ? "กำลังนำเข้า…" : "นำเข้า"}
        </Button>
      </form>

      <div role="status" aria-live="polite">
        {error ? <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
        {summary ? <ImportResult summary={summary} /> : null}
      </div>

      <details className="mt-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none">ชื่อคอลัมน์ที่รองรับ</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Order ID</b> (จำเป็น) — Order id, Order Number, เลขที่คำสั่งซื้อ</li>
          <li><b>Commission</b> (จำเป็น) — Net Commission, Commission, Payout, Estimated Commission, ค่าคอมมิชชัน</li>
          <li><b>Order Time</b> (จำเป็น) — Purchase Time, Order Date, Conversion Time, วันที่สั่งซื้อ (ไม่ระบุ timezone = เวลาไทย, รองรับ พ.ศ.)</li>
          <li><b>Sub ID</b> — Sub_id, Sub_id1–5, aff_sub, aff_sub2, utm_content (รวมทุกคอลัมน์แล้วหา c&#123;คลิก&#125;-a&#123;บทความ&#125;)</li>
          <li><b>Order Amount</b> — Purchase Value, Order Value, GMV, ยอดสั่งซื้อ</li>
          <li><b>Status</b> — Pending / Completed / Cancelled (และคำที่ใกล้เคียง, ภาษาไทยได้) ไม่มีคอลัมน์ = รอยืนยัน</li>
          <li><b>Complete Time</b>, <b>Platform</b> — ไม่บังคับ</li>
          <li>รายงานแบบรายสินค้า (หลายแถวต่อออเดอร์) ระบบรวมยอดเป็นออเดอร์เดียว โดยไม่นับสินค้าที่ถูกยกเลิก</li>
        </ul>
      </details>
    </section>
  );
}

function ImportResult({ summary }: { summary: ImportSummary }) {
  return (
    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
      <p className="font-semibold">
        นำเข้าสำเร็จ: {nf.format(summary.orders)} ออเดอร์ จาก {nf.format(summary.totalRows)} แถว
      </p>
      <p className="mt-0.5">
        ใหม่ {nf.format(summary.created)} · อัปเดตสถานะ/ยอด {nf.format(summary.updated)} · ไม่เปลี่ยนแปลง {nf.format(summary.unchanged)} ·
        ผูกกับคลิกได้ {nf.format(summary.attributed)} · แถวที่ผิดพลาด {nf.format(summary.errors.length)}
      </p>
      {summary.errors.length > 0 ? (
        <ul className="mt-2 max-h-48 space-y-0.5 overflow-y-auto text-xs text-amber-900">
          {summary.errors.map((e) => (
            <li key={`${e.row}-${e.message}`}>
              แถว {e.row}
              {e.orderId ? ` (${e.orderId})` : ""}: {e.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
