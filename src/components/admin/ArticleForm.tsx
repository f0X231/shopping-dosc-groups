"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, CloudUpload, ExternalLink, Info } from "lucide-react";
import { createArticle, type ProductPickerItem, type SaveArticleResult, updateArticle } from "@/actions/article.actions";
import { BlockEditor } from "@/components/admin/editor/BlockEditor";
import { CheckboxField, Field, FormError } from "@/components/admin/form-fields";
import { TagInput } from "@/components/admin/TagInput";
import { ImageUploader } from "@/components/admin/ImageUploader";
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
  /** role นี้เผยแพร่ได้ไหม (WRITER = false → บันทึกได้เฉพาะฉบับร่าง) */
  canPublish: boolean;
  /** สถานะใน DB ตอนเปิดหน้า — บทความที่เผยแพร่อยู่จะไม่ auto-save (กันแก้ครึ่งๆ กลางๆ ขึ้นหน้าเว็บ) */
  publishedInDb?: boolean;
  /** เวลาบันทึกล่าสุดใน DB (ISO) */
  savedAt?: string;
  /** URL หน้าบ้าน (เฉพาะบทความที่มีอยู่แล้ว) */
  publicPath?: string;
  initial: ArticleFormValues;
  initialProducts: ProductPickerItem[];
  options: FormOptions;
}

const ARTICLE_TYPES: ArticleType[] = ["REVIEW", "PROMOTION", "GUIDE"];
const AUTOSAVE_INTERVAL_MS = 30_000;
const timeFormatter = new Intl.DateTimeFormat("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

type AutoSaveStatus = { kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string };

export function ArticleForm({
  id,
  canPublish,
  publishedInDb = false,
  savedAt,
  publicPath,
  initial,
  initialProducts,
  options,
}: ArticleFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [articleId, setArticleId] = useState(id);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initial));
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(savedAt ?? null);
  const [autoStatus, setAutoStatus] = useState<AutoSaveStatus>({ kind: "idle" });
  const dirty = useMemo(() => JSON.stringify(values) !== savedSnapshot, [values, savedSnapshot]);
  const autosaveEnabled = !publishedInDb;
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

  const buildPayload = useCallback(
    (v: ArticleFormValues, overrides?: { published: boolean }) => {
      const ids = [...collectProductIds(v.content)];
      return {
        ...v,
        ...overrides,
        publishedAt: fromBangkokInput(v.publishedAt),
        // ส่งเฉพาะ meta ของสินค้าที่ยังอยู่ในเนื้อหา
        productMeta: v.productMeta.filter((m) => ids.includes(m.productId)),
      };
    },
    [],
  );

  const markSaved = useCallback((snapshot: string, data: SaveArticleResult) => {
    setSavedSnapshot(snapshot);
    setLastSavedAt(data.savedAt);
  }, []);

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    const snapshot = JSON.stringify(values);
    const payload = buildPayload(values);
    submit(
      () => (articleId ? updateArticle(articleId, payload) : createArticle(payload)),
      (data) => {
        markSaved(snapshot, data);
        setAutoStatus({ kind: "idle" });
        if (articleId) router.refresh();
        else router.push(`/admin/articles/${data.id}/edit?created=1`);
      },
    );
  }

  // ---------------------------------------------------------------------------
  //  Auto-save ฉบับร่างทุก 30 วินาที (เฉพาะเมื่อมีการแก้ไข และบทความยังไม่เผยแพร่)
  // ---------------------------------------------------------------------------
  const latest = useRef({ values, dirty, articleId, pending });
  useEffect(() => {
    latest.current = { values, dirty, articleId, pending };
  });
  const autosaving = useRef(false);

  useEffect(() => {
    if (!autosaveEnabled) return;
    const timer = setInterval(async () => {
      const { values: v, dirty: isDirty, articleId: currentId, pending: manualSaving } = latest.current;
      if (!isDirty || manualSaving || autosaving.current) return;
      if (!v.title.trim() || !v.categoryId) {
        setAutoStatus({ kind: "error", message: "ใส่ชื่อบทความและหมวดหมู่ก่อน จึงจะบันทึกอัตโนมัติได้" });
        return;
      }

      autosaving.current = true;
      setAutoStatus({ kind: "saving" });
      const snapshot = JSON.stringify(v);
      // auto-save บันทึกเป็นฉบับร่างเสมอ — การเผยแพร่ต้องกดปุ่มบันทึกเอง
      const payload = buildPayload(v, { published: false });
      try {
        const result = currentId ? await updateArticle(currentId, payload) : await createArticle(payload);
        if (result.ok) {
          markSaved(snapshot, result.data);
          setAutoStatus({ kind: "idle" });
          if (!currentId) {
            setArticleId(result.data.id);
            // เปลี่ยน URL เป็นหน้าแก้ไขโดยไม่โหลดหน้าใหม่ (Next.js sync กับ history API)
            window.history.replaceState(null, "", `/admin/articles/${result.data.id}/edit`);
          }
        } else {
          setAutoStatus({ kind: "error", message: result.error });
        }
      } catch {
        setAutoStatus({ kind: "error", message: "เชื่อมต่อไม่ได้ จะลองใหม่อีกครั้ง" });
      } finally {
        autosaving.current = false;
      }
    }, AUTOSAVE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autosaveEnabled, buildPayload, markSaved]);

  // เตือนก่อนปิดแท็บ / รีเฟรช ถ้ายังมีการแก้ไขที่ไม่ได้บันทึก
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const saving = pending || autoStatus.kind === "saving";
  const statusLine = saving ? (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <CloudUpload className="size-4 animate-pulse" aria-hidden /> กำลังบันทึก…
    </span>
  ) : autoStatus.kind === "error" ? (
    <span className="flex items-center gap-1.5 text-destructive">
      <CircleAlert className="size-4" aria-hidden /> {autoStatus.message}
    </span>
  ) : dirty ? (
    <span className="flex items-center gap-1.5 text-amber-700">
      <CircleAlert className="size-4" aria-hidden />
      มีการแก้ไขที่ยังไม่บันทึก{autosaveEnabled ? " (บันทึกอัตโนมัติทุก 30 วินาที)" : ""}
    </span>
  ) : lastSavedAt ? (
    <span className="flex items-center gap-1.5 text-emerald-700">
      <CheckCircle2 className="size-4" aria-hidden /> บันทึกล่าสุดเมื่อ {timeFormatter.format(new Date(lastSavedAt))} น.
    </span>
  ) : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <FormError message={error} />
      <div role="status" aria-live="polite" className="min-h-5 text-sm">
        {statusLine}
      </div>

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
              {canPublish ? (
                <>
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
                </>
              ) : (
                <p className="flex gap-2 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  บทความของนักเขียนจะถูกบันทึกเป็นฉบับร่างเสมอ บรรณาธิการจะตรวจและกดเผยแพร่ให้
                </p>
              )}
              {publishedInDb ? (
                <p className="text-xs text-muted-foreground">บทความนี้เผยแพร่อยู่ จึงไม่บันทึกอัตโนมัติ — กดบันทึกเพื่ออัปเดตหน้าเว็บ</p>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button type="submit" disabled={saving} className="h-11 flex-1 md:h-9">
                  {saving ? "กำลังบันทึก…" : !canPublish ? "บันทึกฉบับร่าง" : articleId ? "บันทึกการแก้ไข" : "สร้างบทความ"}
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
              <Field id="coverImage" label="รูปปก" hint="แนะนำแนวนอน 16:9" error={fieldError("coverImage")}>
                <ImageUploader id="coverImage" purpose="cover" value={values.coverImage} onChange={(url) => set("coverImage", url)} invalid={!!fieldError("coverImage")} />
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
