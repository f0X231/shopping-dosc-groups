"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createCoupon, updateCoupon } from "@/actions/coupon.actions";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { DiscountType, Platform } from "@/generated/prisma/enums";
import { DISCOUNT_TYPE_LABEL, PLATFORM_LABEL } from "@/lib/constants/labels";
import { fromBangkokInput } from "@/lib/datetime";
import type { FormOptions } from "@/lib/queries/admin";
import { PLATFORMS } from "@/lib/validations/product";

export interface CouponFormValues {
  code: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue: string;
  minSpend: string;
  maxDiscount: string;
  platform: Platform;
  url: string;
  /** "YYYY-MM-DDTHH:mm" เวลาไทย */
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  brandId: string;
}

export const EMPTY_COUPON: CouponFormValues = {
  code: "",
  title: "",
  description: "",
  discountType: "PERCENT",
  discountValue: "",
  minSpend: "",
  maxDiscount: "",
  platform: "SHOPEE",
  url: "",
  startsAt: "",
  expiresAt: "",
  isActive: true,
  brandId: "",
};

const DISCOUNT_TYPES: DiscountType[] = ["PERCENT", "FIXED_AMOUNT", "FREE_SHIPPING"];

export function CouponForm({ id, initial, options }: { id?: number; initial: CouponFormValues; options: FormOptions }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof CouponFormValues>(key: K, value: CouponFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    const payload = { ...values, startsAt: fromBangkokInput(values.startsAt), expiresAt: fromBangkokInput(values.expiresAt) };
    submit(
      () => (id ? updateCoupon(id, payload) : createCoupon(payload)),
      () => {
        router.push("/admin/coupons");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <FormError message={error} />
      <Card>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Field id="code" label="โค้ด" required error={fieldError("code")}>
            <Input id="code" className="font-mono uppercase" value={values.code} onChange={(e) => set("code", e.target.value)} aria-invalid={!!fieldError("code")} />
          </Field>
          <Field id="platform" label="แพลตฟอร์ม" required error={fieldError("platform")}>
            <Select id="platform" value={values.platform} onChange={(e) => set("platform", e.target.value as Platform)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {PLATFORM_LABEL[p]}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="title" label="ชื่อคูปอง" required error={fieldError("title")} className="sm:col-span-2">
            <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} aria-invalid={!!fieldError("title")} />
          </Field>
          <Field id="discountType" label="ประเภทส่วนลด" required error={fieldError("discountType")}>
            <Select id="discountType" value={values.discountType} onChange={(e) => set("discountType", e.target.value as DiscountType)}>
              {DISCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DISCOUNT_TYPE_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="discountValue"
            label={values.discountType === "PERCENT" ? "ส่วนลด (%)" : "ส่วนลด (บาท)"}
            required={values.discountType !== "FREE_SHIPPING"}
            error={fieldError("discountValue")}
          >
            <Input
              id="discountValue"
              inputMode="decimal"
              disabled={values.discountType === "FREE_SHIPPING"}
              value={values.discountType === "FREE_SHIPPING" ? "" : values.discountValue}
              onChange={(e) => set("discountValue", e.target.value)}
              aria-invalid={!!fieldError("discountValue")}
            />
          </Field>
          <Field id="minSpend" label="ยอดขั้นต่ำ (บาท)" error={fieldError("minSpend")}>
            <Input id="minSpend" inputMode="decimal" value={values.minSpend} onChange={(e) => set("minSpend", e.target.value)} />
          </Field>
          <Field id="maxDiscount" label="ลดสูงสุด (บาท)" error={fieldError("maxDiscount")}>
            <Input id="maxDiscount" inputMode="decimal" value={values.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} />
          </Field>
          <Field id="startsAt" label="เริ่มใช้ได้ (เวลาไทย)" hint="เว้นว่าง = ใช้ได้ทันที" error={fieldError("startsAt")}>
            <Input id="startsAt" type="datetime-local" value={values.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
          </Field>
          <Field id="expiresAt" label="หมดอายุ (เวลาไทย)" required error={fieldError("expiresAt")}>
            <Input id="expiresAt" type="datetime-local" value={values.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} aria-invalid={!!fieldError("expiresAt")} />
          </Field>
          <Field id="brandId" label="แบรนด์" error={fieldError("brandId")}>
            <Select id="brandId" value={values.brandId} onChange={(e) => set("brandId", e.target.value)}>
              <option value="">— ไม่ระบุ —</option>
              {options.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="url" label="ลิงก์ไปร้านค้า/หน้าเก็บโค้ด" error={fieldError("url")}>
            <Input id="url" type="url" value={values.url} onChange={(e) => set("url", e.target.value)} />
          </Field>
          <Field id="description" label="เงื่อนไข / รายละเอียด" error={fieldError("description")} className="sm:col-span-2">
            <Textarea id="description" rows={3} value={values.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <CheckboxField id="isActive" label="เปิดใช้งาน" checked={values.isActive} onChange={(v) => set("isActive", v)} />
          </div>
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "กำลังบันทึก…" : "บันทึกคูปอง"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/coupons")}>
          ยกเลิก
        </Button>
      </div>
    </form>
  );
}
