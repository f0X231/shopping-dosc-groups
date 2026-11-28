"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct } from "@/actions/product.actions";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { Platform } from "@/generated/prisma/enums";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import type { FormOptions } from "@/lib/queries/admin";
import { PLATFORMS } from "@/lib/validations/product";

export interface ProductFormValues {
  name: string;
  description: string;
  imageUrl: string;
  price: string;
  originalPrice: string;
  affiliateUrl: string;
  platform: Platform;
  sku: string;
  brandId: string;
  categoryId: string;
  isActive: boolean;
}

export const EMPTY_PRODUCT: ProductFormValues = {
  name: "",
  description: "",
  imageUrl: "",
  price: "",
  originalPrice: "",
  affiliateUrl: "",
  platform: "SHOPEE",
  sku: "",
  brandId: "",
  categoryId: "",
  isActive: true,
};

export function ProductForm({ id, initial, options }: { id?: number; initial: ProductFormValues; options: FormOptions }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    submit(
      () => (id ? updateProduct(id, values) : createProduct(values)),
      () => {
        router.push("/admin/products");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <FormError message={error} />
      <Card>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="ชื่อสินค้า" required error={fieldError("name")} className="sm:col-span-2">
            <Input id="name" value={values.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!fieldError("name")} />
          </Field>
          <Field id="price" label="ราคาขาย (บาท)" required error={fieldError("price")}>
            <Input id="price" inputMode="decimal" value={values.price} onChange={(e) => set("price", e.target.value)} aria-invalid={!!fieldError("price")} />
          </Field>
          <Field id="originalPrice" label="ราคาปกติ (บาท)" hint="เว้นว่างถ้าไม่มีส่วนลด" error={fieldError("originalPrice")}>
            <Input id="originalPrice" inputMode="decimal" value={values.originalPrice} onChange={(e) => set("originalPrice", e.target.value)} aria-invalid={!!fieldError("originalPrice")} />
          </Field>
          <Field id="affiliateUrl" label="ลิงก์ Affiliate" required hint="ผู้อ่านจะถูกพาไปผ่าน /go/[id] เพื่อนับคลิกก่อน" error={fieldError("affiliateUrl")} className="sm:col-span-2">
            <Input id="affiliateUrl" type="url" placeholder="https://" value={values.affiliateUrl} onChange={(e) => set("affiliateUrl", e.target.value)} aria-invalid={!!fieldError("affiliateUrl")} />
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
          <Field id="sku" label="SKU" hint="ไม่ซ้ำกันในแพลตฟอร์มเดียวกัน" error={fieldError("sku")}>
            <Input id="sku" value={values.sku} onChange={(e) => set("sku", e.target.value)} />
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
          <Field id="categoryId" label="หมวดหมู่" error={fieldError("categoryId")}>
            <Select id="categoryId" value={values.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">— ไม่ระบุ —</option>
              {options.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="imageUrl" label="URL รูปสินค้า" hint="https จากโดเมนที่อนุญาต หรือ path /..." error={fieldError("imageUrl")} className="sm:col-span-2">
            <Input id="imageUrl" value={values.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} aria-invalid={!!fieldError("imageUrl")} />
          </Field>
          <Field id="description" label="รายละเอียดสั้น" error={fieldError("description")} className="sm:col-span-2">
            <Textarea id="description" rows={3} value={values.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <CheckboxField
              id="isActive"
              label="เปิดใช้งาน"
              description="ปิดแล้วการ์ดสินค้าจะไม่แสดงในบทความ และลิงก์ /go จะพากลับหน้าแรก"
              checked={values.isActive}
              onChange={(v) => set("isActive", v)}
            />
          </div>
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "กำลังบันทึก…" : "บันทึกสินค้า"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/products")}>
          ยกเลิก
        </Button>
      </div>
    </form>
  );
}
