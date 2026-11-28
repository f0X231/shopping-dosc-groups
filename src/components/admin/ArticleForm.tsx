"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { createArticle, type ProductPickerItem, updateArticle } from "@/actions/article.actions";
import { BlockEditor } from "@/components/admin/editor/BlockEditor";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { TagInput } from "@/components/admin/TagInput";
import { useActionForm } from "@/components/admin/use-action-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { ArticleType } from "@/generated/prisma/enums";
import { ARTICLE_TYPE_LABEL } from "@/lib/constants/labels";
import { fromBangkokInput } from "@/lib/datetime";
import type { FormOptions } from "@/lib/queries/admin";
import { formatPrice } from "@/lib/utils";
import { type ArticleContent, collectProductIds } from "@/types/article-content";

export interface ArticleFormValues {
  title: string;
  excerpt: string;
  content: ArticleContent;
  type: ArticleType;
  categoryId: string;
  brandId: string;
  coverImage: string;
  coverImageAlt: string;
  seoTitle: string;
  seoDescription: string;
  authorName: string;
  isFeatured: boolean;
  published: boolean;
  /** "YYYY-MM-DDTHH:mm" เวลาไทย */
  publishedAt: string;
  tags: string[];
  productMeta: Array<{ productId: number; highlight: string | null; note: string | null }>;
}

interface ArticleFormProps {
  id?: number;
  /** URL หน้าบ้าน (เฉพาะบทความที่มีอยู่แล้ว) */
  publicPath?: string;
  initial: ArticleFormValues;
  initialProducts: ProductPickerItem[];
  options: FormOptions;
}

const ARTICLE_TYPES: ArticleType[] = ["REVIEW", "PROMOTION", "GUIDE"];

export function ArticleForm({ id, publicPath, initial, initialProducts, options }: ArticleFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [productInfo, setProductInfo] = useState(() => new Map(initialProducts.map((p) => [p.id, p])));
  const { pending, error, fieldError, submit } = useActionForm();
  const set = <K extends keyof ArticleFormValues>(key: K, value: ArticleFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  // สินค้าในบทความ = การ์ดใน editor ตามลำดับที่ปรากฏ (เท่ากับอันดับที่แสดงหน้าเว็บ)
  const productIds = useMemo(() => [...collectProductIds(values.content)], [values.content]);
  const metaById = useMemo(() => new Map(values.productMeta.map((m) => [m.productId, m])), [values.productMeta]);

  function updateMeta(productId: number, patch: { highlight?: string; note?: string }): void {
    setValues((v) => {
      const current = v.productMeta.find((m) => m.productId === productId) ?? { productId, highlight: null, note: null };
      const next = { ...current, ...patch };
      return { ...v, productMeta: [...v.productMeta.filter((m) => m.productId !== productId), next] };
    });
  }

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    const payload = {
      ...values,
      publishedAt: fromBangkokInput(values.publishedAt),
      // ส่งเฉพาะ meta ของสินค้าที่ยังอยู่ในเนื้อหา
      productMeta: values.productMeta.filter((m) => productIds.includes(m.productId)),
    };
    submit(
      () => (id ? updateArticle(id, payload) : createArticle(payload)),
      (data) => {
        if (id) router.refresh();
        else router.push(`/admin/articles/${data.id}/edit?created=1`);
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormError message={error} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ----- เนื้อหาหลัก ----- */}
        <div className="min-w-0 space-y-5">
          <Field id="title" label="ชื่อบทความ" required error={fieldError("title")}>
            <Input
              id="title"
              value={values.title}
              onChange={(e) => set("title", e.target.value)}
              className="h-11 text-lg font-semibold"
              aria-invalid={!!fieldError("title")}
            />
          </Field>
          <Field id="excerpt" label="คำโปรย" hint="แสดงใต้หัวข้อและในการ์ดบทความ (ไม่เกิน 500 ตัวอักษร)" error={fieldError("excerpt")}>
            <Textarea id="excerpt" rows={2} value={values.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
          </Field>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">
              เนื้อหา<span className="ml-0.5 text-destructive">*</span>
            </p>
            <BlockEditor
              initialContent={initial.content}
              initialProducts={initialProducts}
              onChange={(content) => set("content", content)}
              onProductPicked={(p) => setProductInfo((m) => new Map(m).set(p.id, p))}
              invalid={!!fieldError("content")}
            />
            {fieldError("content") ? <p className="text-xs font-medium text-destructive">{fieldError("content")}</p> : null}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>สินค้าในบทความ ({productIds.length})</CardTitle>
              <p className="text-xs text-muted-foreground">
                เรียงตามลำดับการ์ดในเนื้อหา — ลากการ์ดใน editor เพื่อเปลี่ยนอันดับ
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {productIds.length === 0 ? (
                <p className="text-sm text-muted-foreground">ยังไม่มีการ์ดสินค้า — กด “แทรกการ์ดสินค้า Affiliate” ในแถบเครื่องมือ</p>
              ) : (
                productIds.map((pid, index) => {
                  const info = productInfo.get(pid);
                  const meta = metaById.get(pid);
                  return (
                    <div key={pid} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[2rem_minmax(0,1fr)]">
                      <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {index + 1}
                      </span>
                      <div className="min-w-0 space-y-2">
                        <p className="truncate text-sm font-semibold">
                          {info ? `${info.name} · ${formatPrice(info.price)}` : `สินค้า #${pid}`}
                        </p>
                        <Input
                          aria-label={`จุดเด่นของสินค้า #${pid}`}
                          placeholder="จุดเด่น เช่น “คุ้มค่าที่สุด”"
                          value={meta?.highlight ?? ""}
                          onChange={(e) => updateMeta(pid, { highlight: e.target.value })}
                        />
                        <Textarea
                          aria-label={`หมายเหตุของสินค้า #${pid}`}
                          rows={2}
                          placeholder="ข้อความรีวิวเฉพาะบทความนี้ (ถ้าไม่ใส่จะใช้รายละเอียดสินค้า)"
                          value={meta?.note ?? ""}
                          onChange={(e) => updateMeta(pid, { note: e.target.value })}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* ----- Sidebar ----- */}
        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>การเผยแพร่</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <CheckboxField
                id="published"
                label="เผยแพร่"
                description="ปิดไว้ = ฉบับร่าง ผู้อ่านมองไม่เห็น"
                checked={values.published}
                onChange={(v) => set("published", v)}
              />
              <CheckboxField
                id="isFeatured"
                label="ฮิตติดเทรนด์"
                description="ปักหมุดในส่วนบนของหน้าแรก"
                checked={values.isFeatured}
                onChange={(v) => set("isFeatured", v)}
              />
              <Field id="publishedAt" label="วันเวลาเผยแพร่ (เวลาไทย)" hint="เว้นว่าง = เวลาที่กดเผยแพร่ / ตั้งอนาคต = ตั้งเวลา" error={fieldError("publishedAt")}>
                <Input id="publishedAt" type="datetime-local" value={values.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button type="submit" disabled={pending} className="flex-1">
                  {pending ? "กำลังบันทึก…" : id ? "บันทึกการแก้ไข" : "สร้างบทความ"}
                </Button>
                {publicPath ? (
                  <Link
                    href={publicPath}
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-muted"
                  >
                    ดูหน้าเว็บ <ExternalLink className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>การจัดหมวด</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field id="type" label="ประเภท" required error={fieldError("type")}>
                <Select id="type" value={values.type} onChange={(e) => set("type", e.target.value as ArticleType)}>
                  {ARTICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ARTICLE_TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="categoryId" label="หมวดหมู่" required error={fieldError("categoryId")}>
                <Select
                  id="categoryId"
                  value={values.categoryId}
                  onChange={(e) => set("categoryId", e.target.value)}
                  aria-invalid={!!fieldError("categoryId")}
                >
                  <option value="">— เลือกหมวดหมู่ —</option>
                  {options.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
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
              <Field id="tags" label="แท็ก" hint="กด Enter หรือ , เพื่อเพิ่ม (สูงสุด 20)" error={fieldError("tags")}>
                <TagInput id="tags" value={values.tags} onChange={(tags) => set("tags", tags)} />
              </Field>
              <Field id="authorName" label="ผู้เขียน" error={fieldError("authorName")}>
                <Input id="authorName" value={values.authorName} onChange={(e) => set("authorName", e.target.value)} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>รูปปก</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field id="coverImage" label="URL รูปปก" hint="https จากโดเมนที่อนุญาต หรือ path /..." error={fieldError("coverImage")}>
                <Input id="coverImage" value={values.coverImage} onChange={(e) => set("coverImage", e.target.value)} aria-invalid={!!fieldError("coverImage")} />
              </Field>
              <Field id="coverImageAlt" label="คำอธิบายรูป (alt)" error={fieldError("coverImageAlt")}>
                <Input id="coverImageAlt" value={values.coverImageAlt} onChange={(e) => set("coverImageAlt", e.target.value)} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field id="seoTitle" label={`SEO Title (${values.seoTitle.length}/60 แนะนำ)`} hint="เว้นว่าง = ใช้ชื่อบทความ" error={fieldError("seoTitle")}>
                <Input id="seoTitle" value={values.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} />
              </Field>
              <Field
                id="seoDescription"
                label={`Meta Description (${values.seoDescription.length}/160 แนะนำ)`}
                hint="เว้นว่าง = ใช้คำโปรย"
                error={fieldError("seoDescription")}
              >
                <Textarea id="seoDescription" rows={3} value={values.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} />
              </Field>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}
