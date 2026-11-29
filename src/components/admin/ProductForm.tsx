"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Star, Trash2 } from "lucide-react";
import { createProduct, updateProduct } from "@/actions/product.actions";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { Platform } from "@/generated/prisma/enums";
import { PLATFORM_LABEL } from "@/lib/constants/labels";
import type { FormOptions } from "@/lib/queries/admin";
import { cn, discountPercent, formatPrice } from "@/lib/utils";
import { MAX_OFFERS, PLATFORMS } from "@/lib/validations/product";

export interface OfferFormValues {
  /** id ของ offer เดิม (null = ร้านใหม่) */
  id: number | null;
  /** key สำหรับ React list (คงที่แม้ยังไม่มี id) */
  key: string;
  platform: Platform;
  storeName: string;
  price: string;
  originalPrice: string;
  affiliateUrl: string;
  isActive: boolean;
}

export interface ProductFormValues {
  name: string;
  description: string;
  imageUrl: string;
  sku: string;
  brandId: string;
  categoryId: string;
  isActive: boolean;
  offers: OfferFormValues[];
}

let keySeq = 0;
export function newOffer(platform: Platform = "SHOPEE"): OfferFormValues {
  keySeq += 1;
  return { id: null, key: `new-${keySeq}`, platform, storeName: "", price: "", originalPrice: "", affiliateUrl: "", isActive: true };
}

export function emptyProduct(): ProductFormValues {
  return { name: "", description: "", imageUrl: "", sku: "", brandId: "", categoryId: "", isActive: true, offers: [newOffer()] };
}

export function ProductForm({ id, initial, options }: { id?: number; initial: ProductFormValues; options: FormOptions }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const setOffer = (index: number, patch: Partial<OfferFormValues>) =>
    setValues((v) => ({ ...v, offers: v.offers.map((o, i) => (i === index ? { ...o, ...patch } : o)) }));
  const removeOffer = (index: number) => setValues((v) => ({ ...v, offers: v.offers.filter((_, i) => i !== index) }));
  const addOffer = () => {
    // แนะนำแพลตฟอร์มที่ยังไม่มี
    const used = new Set(values.offers.map((o) => o.platform));
    setValues((v) => ({ ...v, offers: [...v.offers, newOffer(PLATFORMS.find((p) => !used.has(p)) ?? "OTHER")] }));
  };

  // ร้านที่ถูกที่สุด (เปิดใช้งาน + ราคาเป็นตัวเลข) — แสดงป้าย "ถูกสุด" ให้เห็นก่อนบันทึก
  const bestKey = values.offers
    .filter((o) => o.isActive && Number.isFinite(Number(o.price)) && o.price.trim() !== "")
    .sort((a, b) => Number(a.price) - Number(b.price))[0]?.key;

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    const payload = { ...values, offers: values.offers.map(({ key: _key, ...o }) => o) };
    submit(
      () => (id ? updateProduct(id, payload) : createProduct(payload)),
      () => {
        router.push("/admin/products");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <FormError message={error} />
      <Card>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="ชื่อสินค้า" required error={fieldError("name")} className="sm:col-span-2">
            <Input id="name" value={values.name} onChange={(e) => set("name", e.target.value)} className="h-11 md:h-9" aria-invalid={!!fieldError("name")} />
          </Field>
          <Field id="brandId" label="แบรนด์" error={fieldError("brandId")}>
            <Select id="brandId" value={values.brandId} onChange={(e) => set("brandId", e.target.value)} className="h-11 md:h-9">
              <option value="">— ไม่ระบุ —</option>
              {options.brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="categoryId" label="หมวดหมู่" hint="ใช้กรองในหน้ารวมสินค้า" error={fieldError("categoryId")}>
            <Select id="categoryId" value={values.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="h-11 md:h-9">
              <option value="">— ไม่ระบุ —</option>
              {options.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="sku" label="SKU" hint="รหัสสินค้าภายใน (ไม่บังคับ)" error={fieldError("sku")}>
            <Input id="sku" value={values.sku} onChange={(e) => set("sku", e.target.value)} className="h-11 md:h-9" />
          </Field>
          <div className="hidden sm:block" />
          <Field id="imageUrl" label="รูปสินค้า" error={fieldError("imageUrl")} className="sm:col-span-2">
            <ImageUploader id="imageUrl" purpose="product" aspect="square" value={values.imageUrl} onChange={(url) => set("imageUrl", url)} invalid={!!fieldError("imageUrl")} />
          </Field>
          <Field id="description" label="รายละเอียดสั้น" error={fieldError("description")} className="sm:col-span-2">
            <Textarea id="description" rows={3} value={values.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>ร้านค้า / ราคา ({values.offers.length})</CardTitle>
            <p className="text-xs text-muted-foreground">
              ราคาเริ่มต้นที่แสดงหน้าเว็บ = ร้านที่ถูกที่สุดซึ่งเปิดใช้งานอยู่ (คำนวณอัตโนมัติ) — ผู้อ่านไปถึงร้านผ่าน /go เพื่อนับคลิก
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {fieldError("offers") ? <p className="text-sm font-medium text-destructive">{fieldError("offers")}</p> : null}
          {values.offers.map((offer, index) => {
            const err = (field: string) => fieldError(`offers.${index}.${field}`);
            const discount = discountPercent(offer.price || "0", offer.originalPrice || null);
            return (
              <fieldset
                key={offer.key}
                className={cn("rounded-xl border p-4", offer.key === bestKey ? "border-emerald-400 bg-emerald-50/40" : "border-border", !offer.isActive && "opacity-60")}
              >
                <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
                  ร้านที่ {index + 1}
                  {offer.key === bestKey ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] text-white">
                      <Star className="size-3" aria-hidden /> ถูกที่สุด
                    </span>
                  ) : null}
                  {offer.id ? <span className="text-xs font-normal text-muted-foreground">#{offer.id}</span> : null}
                </legend>
                <div className="grid gap-3 sm:grid-cols-6">
                  <Field id={`offer-${offer.key}-platform`} label="แพลตฟอร์ม" error={err("platform")} className="sm:col-span-2">
                    <Select
                      id={`offer-${offer.key}-platform`}
                      value={offer.platform}
                      onChange={(e) => setOffer(index, { platform: e.target.value as Platform })}
                      className="h-11 md:h-9"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {PLATFORM_LABEL[p]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field id={`offer-${offer.key}-store`} label="ชื่อร้าน (ไม่บังคับ)" error={err("storeName")} className="sm:col-span-4">
                    <Input
                      id={`offer-${offer.key}-store`}
                      value={offer.storeName}
                      placeholder="เช่น Official Store"
                      onChange={(e) => setOffer(index, { storeName: e.target.value })}
                      className="h-11 md:h-9"
                    />
                  </Field>
                  <Field id={`offer-${offer.key}-price`} label="ราคาขาย (บาท)" required error={err("price")} className="sm:col-span-2">
                    <Input
                      id={`offer-${offer.key}-price`}
                      inputMode="decimal"
                      value={offer.price}
                      onChange={(e) => setOffer(index, { price: e.target.value })}
                      className="h-11 md:h-9"
                      aria-invalid={!!err("price")}
                    />
                  </Field>
                  <Field
                    id={`offer-${offer.key}-original`}
                    label="ราคาปกติ (บาท)"
                    hint={discount ? `ส่วนลด ${discount}%` : "เว้นว่างถ้าไม่ลด"}
                    error={err("originalPrice")}
                    className="sm:col-span-2"
                  >
                    <Input
                      id={`offer-${offer.key}-original`}
                      inputMode="decimal"
                      value={offer.originalPrice}
                      onChange={(e) => setOffer(index, { originalPrice: e.target.value })}
                      className="h-11 md:h-9"
                      aria-invalid={!!err("originalPrice")}
                    />
                  </Field>
                  <div className="flex items-end gap-2 sm:col-span-2">
                    <label className="flex h-11 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm md:h-9">
                      <input
                        type="checkbox"
                        checked={offer.isActive}
                        onChange={(e) => setOffer(index, { isActive: e.target.checked })}
                        className="size-4 accent-primary"
                      />
                      เปิดใช้งาน
                    </label>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-11 md:size-9"
                      onClick={() => removeOffer(index)}
                      disabled={values.offers.length <= 1}
                      aria-label={`ลบร้านที่ ${index + 1}`}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                  <Field id={`offer-${offer.key}-url`} label="ลิงก์ Affiliate" required error={err("affiliateUrl")} className="sm:col-span-6">
                    <Input
                      id={`offer-${offer.key}-url`}
                      type="url"
                      placeholder="https://"
                      value={offer.affiliateUrl}
                      onChange={(e) => setOffer(index, { affiliateUrl: e.target.value })}
                      className="h-11 md:h-9"
                      aria-invalid={!!err("affiliateUrl")}
                    />
                  </Field>
                </div>
              </fieldset>
            );
          })}
          <Button variant="outline" onClick={addOffer} disabled={values.offers.length >= MAX_OFFERS} className="h-11 w-full md:h-9 md:w-auto">
            <Plus aria-hidden /> เพิ่มร้านค้า
          </Button>
          {values.offers.length > 0 && bestKey ? (
            <p className="text-xs text-muted-foreground">
              ราคาเริ่มต้นหน้าเว็บ: {formatPrice(values.offers.find((o) => o.key === bestKey)?.price ?? "0")}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <CheckboxField
        id="isActive"
        label="เปิดใช้งานสินค้า"
        description="ปิดแล้วการ์ดสินค้าจะไม่แสดงในบทความ/หน้ารวมสินค้า และลิงก์ /go จะพาไปหน้ารวมสินค้า"
        checked={values.isActive}
        onChange={(v) => set("isActive", v)}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending} className="h-11 flex-1 sm:flex-none md:h-9">
          {pending ? "กำลังบันทึก…" : "บันทึกสินค้า"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/products")} className="h-11 md:h-9">
          ยกเลิก
        </Button>
      </div>
    </form>
  );
}
