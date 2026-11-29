"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBrand, updateBrand } from "@/actions/brand.actions";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";

export interface BrandFormValues {
  name: string;
  slug: string;
  logoUrl: string;
  bannerUrl: string;
  description: string;
  websiteUrl: string;
  isFeatured: boolean;
  sortOrder: string;
}

export const EMPTY_BRAND: BrandFormValues = {
  name: "",
  slug: "",
  logoUrl: "",
  bannerUrl: "",
  description: "",
  websiteUrl: "",
  isFeatured: false,
  sortOrder: "0",
};

function suggestSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function BrandForm({ id, initial }: { id?: number; initial: BrandFormValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof BrandFormValues>(key: K, value: BrandFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    submit(
      () => (id ? updateBrand(id, values) : createBrand(values)),
      () => {
        router.push("/admin/brands");
        router.refresh();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <FormError message={error} />
      <Card>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          <Field id="name" label="ชื่อแบรนด์" required error={fieldError("name")}>
            <Input
              id="name"
              value={values.name}
              onChange={(e) => {
                const name = e.target.value;
                setValues((v) => ({ ...v, name, slug: slugTouched ? v.slug : suggestSlug(name) }));
              }}
              aria-invalid={!!fieldError("name")}
            />
          </Field>
          <Field id="slug" label="Slug (URL)" required hint={`/shopping/mall/${values.slug || "slug"}`} error={fieldError("slug")}>
            <Input
              id="slug"
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value);
              }}
              aria-invalid={!!fieldError("slug")}
            />
          </Field>
          <Field id="logoUrl" label="โลโก้" hint="แนะนำรูปสี่เหลี่ยมจัตุรัส พื้นหลังโปร่งใส" error={fieldError("logoUrl")}>
            <ImageUploader id="logoUrl" purpose="logo" aspect="square" value={values.logoUrl} onChange={(url) => set("logoUrl", url)} invalid={!!fieldError("logoUrl")} />
          </Field>
          <Field id="bannerUrl" label="แบนเนอร์" hint="อัตราส่วนประมาณ 4:1" error={fieldError("bannerUrl")}>
            <ImageUploader id="bannerUrl" purpose="banner" aspect="banner" value={values.bannerUrl} onChange={(url) => set("bannerUrl", url)} invalid={!!fieldError("bannerUrl")} />
          </Field>
          <Field id="websiteUrl" label="เว็บไซต์แบรนด์" error={fieldError("websiteUrl")}>
            <Input id="websiteUrl" type="url" value={values.websiteUrl} onChange={(e) => set("websiteUrl", e.target.value)} />
          </Field>
          <Field id="sortOrder" label="ลำดับการแสดง" hint="น้อยแสดงก่อน" error={fieldError("sortOrder")}>
            <Input id="sortOrder" type="number" min={0} value={values.sortOrder} onChange={(e) => set("sortOrder", e.target.value)} />
          </Field>
          <Field id="description" label="คำอธิบาย" error={fieldError("description")} className="sm:col-span-2">
            <Textarea id="description" rows={3} value={values.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <CheckboxField
              id="isFeatured"
              label="แบรนด์ดัง"
              description="แสดงในแถบ “แบรนด์ดังโปรเด็ด” บนหน้าแรก"
              checked={values.isFeatured}
              onChange={(v) => set("isFeatured", v)}
            />
          </div>
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "กำลังบันทึก…" : "บันทึกแบรนด์"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/brands")}>
          ยกเลิก
        </Button>
      </div>
    </form>
  );
}
