---
name: cms-affiliate
description: กฎการสร้างระบบหลังบ้าน (admin) ของ shopping-dosc-groups — layout/auth ของ /admin/**, Server Actions, ฟอร์มด้วย zod, Tiptap editor ที่แทรกการ์ดสินค้า affiliate, การจัดอันดับสินค้าในบทความ, dashboard สถิติ และ route /go/[productId] สำหรับ click tracking. ใช้เมื่อแตะ src/app/(admin)/, src/components/admin/, src/actions/, src/lib/validations/, src/lib/auth.ts, src/proxy.ts หรือ src/app/go/.
---

# CMS & Affiliate

## Auth และการป้องกัน `/admin/**`

ป้องกัน 3 ชั้น (ห้ามพึ่งชั้นเดียว):
1. `src/proxy.ts` — redirect ไป `/admin/login` ถ้าไม่มี session cookie (ตรวจแบบเบา ห้าม query DB)
2. `src/app/(admin)/admin/layout.tsx` — เรียก `await requireAdmin()` ซึ่งตรวจ session จริง
3. **ทุก Server Action** เรียก `await requireAdmin()` เป็นบรรทัดแรก — Server Action เรียกได้จากภายนอกเสมอ แม้หน้าจะถูกป้องกันอยู่

หน้าหลังบ้านทั้งหมด: `export const dynamic = "force-dynamic"` และ `metadata.robots = { index: false, follow: false }`

## Server Actions (`src/actions/*.actions.ts`)

```ts
"use server";

export async function updateArticle(
  id: number,
  input: unknown,
): Promise<ActionResult<{ id: number }>> {
  await requireAdmin();
  const parsed = articleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "ข้อมูลไม่ถูกต้อง", fieldErrors: parsed.error.flatten().fieldErrors };

  // ... prisma.$transaction(...)

  revalidatePath(articlePath(categorySlug, id));
  revalidatePath(`/shopping/${categorySlug}`);
  revalidatePath("/shopping");
  return { ok: true, data: { id } };
}
```

```ts
// src/types/action-result.ts
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
```

- รับ input เป็น `unknown` แล้ว validate ด้วย zod เสมอ ห้ามเชื่อ type จาก client
- ใช้ `useActionState` ในฟอร์มฝั่ง client เพื่อแสดง `fieldErrors`
- ตาราง revalidate:

| แก้อะไร | revalidate |
|---|---|
| Article | หน้าบทความ, หน้าหมวด, `/shopping`, `/shopping/all-latest`, `/reviews` หรือ `/promotion` ตาม type, หน้าแท็กที่เกี่ยวข้อง, หน้าแบรนด์ |
| Product (ราคา/ลิงก์) | ทุกบทความที่มี product นั้น (query `ArticleProduct`) + หน้าแบรนด์ |
| Brand | `/shopping/mall/[brand]`, `/shopping` |
| Coupon | `/shopping/coupon`, หน้าแบรนด์ |

- การ publish: ถ้า `published` เปลี่ยนเป็น `true` และ `publishedAt` ว่าง → ตั้ง `publishedAt = new Date()`
- บันทึก ArticleProduct: ใน transaction ให้ `deleteMany({ where: { articleId } })` แล้ว `createMany` ใหม่ตามลำดับ (`sortOrder` = index + 1)
- บันทึกแท็ก: `connectOrCreate` ด้วย slug ที่ normalize แล้ว (trim, ช่องว่าง → `-`, NFC)

## หน้า CMS

| Route | หน้าที่ |
|---|---|
| `/admin/dashboard` | คลิกวันนี้/7 วัน/30 วัน, Top 10 สินค้าตามคลิก, Top 10 บทความตาม view และคลิก, คูปองใกล้หมดอายุ |
| `/admin/articles` | ตารางพร้อมกรองตาม type/หมวด/สถานะ, ค้นหา title, แบ่งหน้า |
| `/admin/articles/new` · `[id]/edit` | `ArticleForm` = ข้อมูลหลัก + SEO + Tiptap + `ProductPicker` (ลากเรียงอันดับ 1–10) + แท็ก |
| `/admin/products` | คลังสินค้า, แก้ราคา/ลิงก์ inline, แสดง `clickCount` และจำนวนบทความที่ใช้ |
| `/admin/brands` · `/admin/coupons` | CRUD |

- UI ใช้ shadcn/ui (`Table`, `Form`, `Dialog`, `Select`, `Sonner` toast)
- ลบ Product ที่ยังถูกใช้ในบทความ: แสดงรายการบทความที่จะได้รับผลกระทบ และแนะนำให้ตั้ง `isActive = false` แทน
- query ของ dashboard ใช้ `groupBy` / `$queryRaw` แบบ aggregate บน index `[productId, createdAt]` ห้ามดึง ClickLog ทั้งหมดมานับใน JS

## Tiptap Editor

`Article.content` เก็บเป็น **Tiptap JSON** (`editor.getJSON()`) ไม่ใช่ HTML — type อยู่ใน `src/types/article-content.ts`

- `BlockEditor.tsx` เป็น `'use client'`, ใช้ `immediatelyRender: false` (กัน hydration mismatch)
- Extensions: `StarterKit` (heading จำกัด level 2–3), `Link`, `Image`, `Placeholder`, `Youtube` และ custom node **`affiliateProduct`**
- Custom node `affiliateProduct`:
  - `group: "block"`, `atom: true`, attrs: `{ productId: number }` **เก็บแค่ id** ห้ามเก็บราคา/ชื่อ/ลิงก์ลง content (เพื่อให้แก้สินค้าที่เดียวแล้วอัปเดตทุกบทความ)
  - ใน editor แสดงตัวอย่างการ์ดผ่าน `ReactNodeViewRenderer` และใส่ผ่านปุ่ม "แทรกสินค้า" ที่เปิด dialog ค้นหาสินค้า
  - ตอนบันทึก: productId ทุกตัวในเนื้อหาต้องมีอยู่ใน ArticleProduct ของบทความด้วย (sync อัตโนมัติใน action)
- **การแสดงผลหน้าบ้าน** (`ArticleContent.tsx`) เป็น Server Component ที่เดิน tree ของ JSON เอง (หรือใช้ `@tiptap/static-renderer`) แล้ว map `affiliateProduct` → `<ProductCard>` โดยดึงข้อมูลสินค้าทั้งหมดใน query เดียว ห้ามโหลด editor ฝั่งหน้าบ้าน
- Sanitize: ตรวจ `href` ของ link ให้เป็น `http(s):` เท่านั้น และ `src` ของรูปต้องอยู่ในโดเมนที่อนุญาต ทั้งใน zod schema ตอนบันทึกและตอน render

## `/go/[productId]` — Click Tracking

ไฟล์: `src/app/go/[productId]/route.ts`

ลำดับการทำงาน (ห้ามสลับ):
1. ตรวจ `productId` เป็นจำนวนเต็มบวกในช่วง Int32 ไม่ใช่ → redirect `/shopping`
2. หา product ที่ `isActive: true` ไม่พบ → redirect `/shopping`
3. อ่าน `?a=articleId` (optional, ตรวจรูปแบบเหมือนกัน)
4. เก็บค่าจาก header **ก่อน** เรียก `after()` ได้แก่ IP แรกของ `x-forwarded-for` → hash ด้วย SHA-256 + `CLICK_IP_SALT`, user-agent (≤512), referer (≤1024), country
5. `after()` ทำ `$transaction([clickLog.create, product.update({ clickCount: { increment: 1 } })])` ถ้า articleId ไม่มีจริงให้ใส่เป็น null และ catch error ทุกตัว (การ log ล้มเหลวต้องไม่กระทบ redirect)
6. ตอบ `302` ไป `affiliateUrl` พร้อม `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`

กฎ:
- **ห้าม open redirect** — redirect ได้เฉพาะ `affiliateUrl` จาก DB เท่านั้น ห้ามรับ URL ปลายทางจาก query string
- ใช้ `302` (ไม่ใช่ 301) เพื่อไม่ให้ browser cache และเปลี่ยนลิงก์ปลายทางได้ภายหลัง
- ห้ามเก็บ IP ดิบ
- กรอง bot (user-agent ที่มี `bot|crawler|spider|preview`) ด้วยการไม่บันทึก log แต่ยัง redirect ตามปกติ
- `affiliateUrl` ต้องผ่าน zod `.url()` และขึ้นต้นด้วย `https://` ตอนบันทึกจาก CMS
