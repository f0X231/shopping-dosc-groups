---
name: cms-affiliate
description: กฎการสร้างระบบหลังบ้าน (admin) ของ shopping-dosc-groups — layout/auth ของ /admin/**, Server Actions, ฟอร์มด้วย zod, Tiptap editor ที่แทรกการ์ดสินค้า affiliate, การจัดอันดับสินค้าในบทความ, dashboard สถิติ และ route /go/[productId] สำหรับ click tracking. ใช้เมื่อแตะ src/app/(admin)/, src/components/admin/, src/actions/, src/lib/validations/, src/lib/auth.ts, src/proxy.ts หรือ src/app/go/.
---

# CMS & Affiliate

## Auth และการป้องกัน `/admin/**`

Session = JWT HS256 (`jose`) ใน cookie `admin_session` (HttpOnly, SameSite=lax, Secure ใน production, อายุ 7 วัน)
รหัสผ่านเดียวจาก `ADMIN_PASSWORD` (≥ 12 ตัว) เซ็นด้วย `SESSION_SECRET` (≥ 32 ตัว)

| ไฟล์ | หน้าที่ |
|---|---|
| `src/lib/session.ts` | sign/verify token (ไม่มี `server-only` เพราะ proxy ใช้ด้วย) |
| `src/lib/auth.ts` | `requireAdmin()`, `verifyAdminPassword()` (constant-time), สร้าง/ลบ cookie, rate limit login 5 ครั้ง/15 นาที (in-memory) |
| `src/actions/auth.actions.ts` | `loginAction` (useActionState), `logoutAction`; `next` ต้องเป็น path ใต้ `/admin` (กัน open redirect) |

ป้องกัน 3 ชั้น (ห้ามพึ่งชั้นเดียว):
1. `src/proxy.ts` — ตรวจลายเซ็น JWT (ไม่ query DB) ไม่ผ่าน → `/admin/login?next=…`
2. `src/app/(admin)/admin/(protected)/layout.tsx` — `await requireAdmin()`
   - หน้า login อยู่ **นอก** `(protected)` เพื่อไม่ให้ redirect วน
3. **ทุก Server Action** เรียก `await requireAdmin()` เป็นบรรทัดแรก — Server Action เรียกได้จากภายนอกเสมอ แม้หน้าจะถูกป้องกันอยู่

`src/app/(admin)/admin/layout.tsx`: `dynamic = "force-dynamic"` และ `robots: { index: false, follow: false }`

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

- รับ input เป็น `unknown` แล้ว validate ด้วย zod เสมอ ห้ามเชื่อ type จาก client; id ใช้ `parseId()` (ห้าม `.parse()` ที่ throw)
- error ทั้งหมดผ่าน `handleActionError()` (`src/lib/action-utils.ts`) — แปลง Prisma P2002/P2025/P2003 เป็นข้อความไทย, `ActionError` = ข้อความที่ตั้งใจให้แอดมินเห็น
- ฟอร์มหลังบ้านเป็น client component ที่ถือ state เป็น object แล้วเรียก action ตรง (`useActionForm()`) — ยกเว้น login ที่ใช้ `useActionState` + FormData
- ปุ่มในตาราง: `<RowAction action={deleteX.bind(null, id)} confirmMessage=… />`
- revalidate ผ่าน helper ใน `src/lib/revalidate.ts` เท่านั้น (`revalidateArticle(before, after)`, `revalidateProducts()`, …)
- ตาราง revalidate:

| แก้อะไร | revalidate |
|---|---|
| Article | หน้าบทความ, หน้าหมวด, `/shopping`, `/shopping/all-latest`, `/reviews` หรือ `/promotion` ตาม type, หน้าแท็กที่เกี่ยวข้อง, หน้าแบรนด์ |
| Product (ราคา/ลิงก์) | ทุกบทความที่มี product นั้น (query `ArticleProduct`) + หน้าแบรนด์ |
| Brand | `/shopping/mall/[brand]`, `/shopping` |
| Coupon | `/shopping/coupon`, หน้าแบรนด์ |

- การ publish: ถ้า `published` เปลี่ยนเป็น `true` และ `publishedAt` ว่าง → ตั้ง `publishedAt = new Date()`
- บันทึก ArticleProduct: **รายการและลำดับมาจาก node `affiliateProduct` ใน content** (ลำดับที่ปรากฏ = `sortOrder` = อันดับบนหน้าเว็บ) ส่วน `highlight`/`note` มาจาก `productMeta` ในฟอร์ม — ใน transaction: ตรวจว่าสินค้ามีจริง → `deleteMany` → `createMany`
- บันทึกแท็ก: `connectOrCreate` ด้วย slug ที่ normalize แล้ว (trim, ช่องว่าง → `-`, NFC)

## หน้า CMS

| Route | หน้าที่ |
|---|---|
| `/admin/dashboard` | คลิกวันนี้/7 วัน/30 วัน, Top 10 สินค้าตามคลิก, Top 10 บทความตาม view และคลิก, คูปองใกล้หมดอายุ |
| `/admin/articles` | ตารางพร้อมกรองตาม type/หมวด/สถานะ, ค้นหา title, แบ่งหน้า |
| `/admin/articles/new` · `[id]/edit` | `ArticleForm` = ข้อมูลหลัก + SEO + Tiptap + แผง "สินค้าในบทความ" (อันดับตามการ์ดใน editor, กรอก highlight/note) + แท็ก |
| `/admin/products` | คลังสินค้า, แก้ราคา/ลิงก์ inline, แสดง `clickCount` และจำนวนบทความที่ใช้ |
| `/admin/brands` · `/admin/coupons` | CRUD |

- UI ใช้ primitive สไตล์ shadcn/ui ใน `src/components/ui/` (`button`, `input` (Input/Textarea/Select/Label), `badge`, `card`, `table`) — modal ใช้ native `<dialog>`
- ลบ Product ที่ยังถูกใช้ในบทความ: แสดงรายการบทความที่จะได้รับผลกระทบ และแนะนำให้ตั้ง `isActive = false` แทน
- query ของ dashboard ใช้ `groupBy` / `$queryRaw` แบบ aggregate บน index `[productId, createdAt]` ห้ามดึง ClickLog ทั้งหมดมานับใน JS

## Tiptap Editor

`Article.content` เก็บเป็น **Tiptap JSON** (`editor.getJSON()`) ไม่ใช่ HTML — type อยู่ใน `src/types/article-content.ts`

- `src/components/admin/editor/BlockEditor.tsx` เป็น `'use client'`, ใช้ `immediatelyRender: false` (กัน hydration mismatch)
- Extensions (Tiptap v3): `StarterKit` (heading 2–3, มี Link/Underline ในตัว), `Image`, `Placeholder` (`@tiptap/extensions`) และ custom node **`affiliateProduct`** (`affiliate-product-extension.ts`)
- Toolbar ใช้ `useEditorState` อ่านสถานะปุ่ม (v3 ไม่ re-render ทุก transaction)
- ข้อมูลสินค้าสำหรับแสดงตัวอย่างการ์ดใน editor อยู่ใน `editor.storage.affiliateProduct.products` (Map) — ไม่ได้อยู่ใน JSON
- Custom node `affiliateProduct`:
  - `group: "block"`, `atom: true`, attrs: `{ productId: number }` **เก็บแค่ id** ห้ามเก็บราคา/ชื่อ/ลิงก์ลง content (เพื่อให้แก้สินค้าที่เดียวแล้วอัปเดตทุกบทความ)
  - ใน editor แสดงตัวอย่างการ์ดผ่าน `ReactNodeViewRenderer` (`AffiliateProductView`) และใส่ผ่านปุ่ม "แทรกการ์ดสินค้า Affiliate" ที่เปิด `ProductPickerDialog` (เรียก action `searchProducts`)
  - ตอนบันทึก: productId ทุกตัวในเนื้อหาถูก sync ลง ArticleProduct อัตโนมัติ; ถ้าอ้างสินค้าที่ไม่มีอยู่ → action คืน error
- **การแสดงผลหน้าบ้าน** (`ArticleContent.tsx`) เป็น Server Component ที่เดิน tree ของ JSON เอง (หรือใช้ `@tiptap/static-renderer`) แล้ว map `affiliateProduct` → `<ProductCard>` โดยดึงข้อมูลสินค้าทั้งหมดใน query เดียว ห้ามโหลด editor ฝั่งหน้าบ้าน
- Sanitize 2 ชั้น: `articleContentSchema` (whitelist node/mark, `href` ต้องเป็น http(s) หรือ path ภายใน, รูปต้องผ่าน `isAllowedImageUrl`, จำกัดขนาด 500KB/ความลึก 30) และ `TiptapRenderer` ตอน render
- โดเมนรูปที่อนุญาตแก้ที่ `src/lib/image-hosts.ts` ที่เดียว (ใช้ทั้ง `next.config.ts` และ validation)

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
