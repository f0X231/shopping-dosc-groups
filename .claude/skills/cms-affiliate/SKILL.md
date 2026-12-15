---
name: cms-affiliate
description: กฎการสร้างระบบหลังบ้าน (admin) ของ shopping-dosc-groups — ผู้ใช้หลายคน + RBAC (ADMIN/EDITOR/WRITER), auth ของ /admin/**, อัปโหลดรูป (sharp → WebP), auto-save, UI มือถือ, Server Actions, ฟอร์มด้วย zod, Tiptap editor ที่แทรกการ์ดสินค้า affiliate, การจัดอันดับสินค้าในบทความ, dashboard สถิติ และ route /go/[productId] สำหรับ click tracking. ใช้เมื่อแตะ src/app/(admin)/, src/components/admin/, src/actions/, src/lib/validations/, src/lib/auth.ts, src/lib/permissions.ts, src/lib/media/, src/proxy.ts, src/app/api/admin/ หรือ src/app/go/.
---

# CMS & Affiliate

## ผู้ใช้ สิทธิ์ (RBAC) และการป้องกัน `/admin/**`

ทีมงานหลายคน (ตาราง `User`) login ด้วยอีเมล + รหัสผ่าน (scrypt) — session เป็น **JWE** (`jose`, A256GCM, key = SHA-256 ของ `SESSION_SECRET`)
เก็บ `userId` + `role` ใน cookie `admin_session` (HttpOnly, SameSite=lax, Secure ใน production, อายุ 7 วัน)

| ไฟล์ | หน้าที่ |
|---|---|
| `src/lib/permissions.ts` | ตารางสิทธิ์ `CAN`, `can(role, permission)`, `canEditArticle()` — ใช้ได้ทั้ง server/client |
| `src/lib/session.ts` | เข้ารหัส/ถอดรหัส session (ไม่มี `server-only` เพราะ proxy ใช้ด้วย) |
| `src/lib/auth.ts` | `getCurrentUser()` (อ่าน role/isActive จาก **DB ทุก request**, `cache()`), `requireRole(roles)`, สร้าง/ลบ cookie, rate limit |
| `src/lib/password.ts` | `hashPassword` / `verifyPassword` (scrypt, constant-time) + dummy hash กันเดาอีเมล |
| `src/actions/auth.actions.ts` | `loginAction`, `logoutAction`, `changeOwnPassword` |
| `src/actions/user.actions.ts` | `createUser`, `updateUser`, `toggleUserActive` (ADMIN) |

### ตารางสิทธิ์

| ความสามารถ (`CAN.*`) | WRITER | EDITOR | ADMIN |
|---|:-:|:-:|:-:|
| `accessCms` dashboard, บัญชีของฉัน | ✅ | ✅ | ✅ |
| `writeArticle` สร้าง/แก้ **ฉบับร่างของตัวเอง** | ✅ | ✅ (ทุกบทความ) | ✅ |
| `publishArticle` เผยแพร่/ซ่อน, ปักหมุด, ลบ, แก้บทความคนอื่น/ที่เผยแพร่แล้ว | ❌ | ✅ | ✅ |
| `createProduct` เพิ่มสินค้า | ✅ | ✅ | ✅ |
| `manageProducts` แก้ราคา/ลิงก์, ปิด, ลบสินค้า | ❌ | ✅ | ✅ |
| `manageBrands` / `manageCoupons` | ❌ | ✅ | ✅ |
| `uploadMedia` อัปโหลดรูป | ✅ | ✅ | ✅ |
| `manageConversions` `/admin/conversions`, นำเข้า CSV, ตัวเลขรายได้บน dashboard | ❌ | ✅ | ✅ |
| `manageUsers` `/admin/users` | ❌ | ❌ | ✅ |

กฎของ WRITER (บังคับใน `applyRoleRules()` ของ `article.actions.ts` ไม่ใช่แค่ซ่อนปุ่ม):
- บันทึกได้เฉพาะ `published: false` — `isFeatured`/`publishedAt` คงค่าเดิมเสมอ
- แก้ได้เฉพาะบทความที่ `authorId === user.id` **และยังไม่เผยแพร่** (ถ้าให้แก้บทความที่เผยแพร่แล้ว การบันทึกจะดึงบทความลงจากหน้าเว็บ)
- หน้ารายการบทความแสดงเฉพาะบทความของตัวเอง

กันล็อกตัวเองออก: ลดสิทธิ์/ระงับบัญชีตัวเองไม่ได้ และต้องเหลือ ADMIN ที่ใช้งานได้ ≥ 1 บัญชี

### ป้องกัน 3 ชั้น (ห้ามพึ่งชั้นเดียว)
1. `src/proxy.ts` — ถอดรหัส session (ไม่ query DB) ไม่ผ่าน → `/admin/login?next=…` (API → 401 JSON); `/admin/users` กรอง role หยาบ
2. `(protected)/layout.tsx` + **ทุก page** — `await requireRole(CAN.xxx)` ตามความสามารถของหน้านั้น
   - หน้า login อยู่ **นอก** `(protected)` เพื่อไม่ให้ redirect วน
3. **ทุก Server Action** — `const user = await requireRole(CAN.xxx)` บรรทัดแรก แล้วตรวจเงื่อนไขละเอียด (เจ้าของ/สถานะ) ต่อใน action
   - Route handler (`/api/admin/*`) ใช้ `getCurrentUser()` + `can()` แล้วตอบ 401/403 เป็น JSON (ห้าม redirect)

`requireRole` ไม่ผ่าน: ยังไม่ login/ถูกระงับ → `/admin/login`; role ไม่พอ → `/admin/dashboard?denied=1` (แสดง `DeniedNotice`)
ระงับบัญชี / เปลี่ยน role มีผล **ทันที** เพราะ `getCurrentUser()` อ่านจาก DB (role ใน cookie ใช้แค่กรองหยาบใน proxy)

### Audit trail
`Article` และ `Product` มี `authorId` (ผู้สร้าง) และ `updatedById` (ผู้แก้ล่าสุด) — ทุก action ที่เขียนต้องตั้ง `updatedById: user.id`
`authorName` (ชื่อที่แสดงหน้าเว็บ) ว่าง → ใช้ชื่อเดิมของบทความ → ถ้าบทความใหม่ใช้ชื่อผู้สร้าง

`src/app/(admin)/admin/layout.tsx`: `dynamic = "force-dynamic"` และ `robots: { index: false, follow: false }`

## Server Actions (`src/actions/*.actions.ts`)

```ts
"use server";

export async function updateProduct(id: number, input: unknown): Promise<ActionResult<{ id: number }>> {
  const user = await requireRole(CAN.manageProducts); // 1. สิทธิ์
  const productId = parseId(id);                       // 2. id
  if (productId === null) return { ok: false, error: "id ไม่ถูกต้อง" };
  const parsed = productSchema.safeParse(input);        // 3. zod
  if (!parsed.success) return validationError(parsed.error);
  try {
    await prisma.product.update({ where: { id: productId }, data: { ...fields, updatedById: user.id } }); // 4. audit
    revalidateProducts();                               // 5. revalidate
    return ok({ id: productId });
  } catch (error) {
    return handleActionError(error);
  }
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
- revalidate ผ่าน helper ใน `src/lib/revalidate.ts` เท่านั้น (`revalidateArticle(before, after)`, `revalidateProducts()`, …) — helper เหล่านี้เรียก `invalidateTags()` ของ Data Cache (`src/lib/data-cache.ts`) ด้วย ถ้าเพิ่ม query ที่ cache ใหม่ ต้องเพิ่ม tag ที่ helper ที่เกี่ยวข้อง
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
| `/admin/dashboard` | (manageConversions) GMV, คอมมิชชันอนุมัติ/รอยืนยัน, Conversion Rate, Top 5 บทความ/สินค้าตามคอมมิชชัน + (ทุก role) จำนวนบทความ, ยอดวิวรวม, คลิกรวม/7 วัน, Top 5 สินค้าตามคลิก, Top 5 บทความตามวิว, คูปองใกล้หมดอายุ |
| `/admin/conversions` | ออเดอร์จริง กรองสถานะ/แพลตฟอร์ม (chip ลิงก์), ที่มา (บทความ/สินค้า/เวลาคลิก), ฟอร์มนำเข้า CSV + ปุ่ม Template, อนุมัติ/ยกเลิก/ลบด้วยมือ |
| `/admin/articles` | ตารางพร้อมกรองตาม type/หมวด/สถานะ, ค้นหา title, แบ่งหน้า |
| `/admin/articles/new` · `[id]/edit` | `ArticleForm` = ข้อมูลหลัก + SEO + Tiptap + แผง "สินค้าในบทความ" (อันดับตามการ์ดใน editor, กรอก highlight/note) + แท็ก |
| `/admin/products` | คลังสินค้า, แสดงราคาเริ่มต้น + จำนวนร้าน, `clickCount` และจำนวนบทความที่ใช้; ฟอร์มมีส่วน "ร้านค้า / ราคา" เพิ่ม/ลบ/แก้ได้หลายร้าน (สูงสุด 10) พร้อมป้าย "ถูกที่สุด" |
| `/admin/brands` · `/admin/coupons` | CRUD (EDITOR ขึ้นไป) |
| `/admin/users` | ทีมงาน: สร้างบัญชี, เปลี่ยน role, ระงับ, ตั้งรหัสผ่านใหม่ (ADMIN) |
| `/admin/account` | เปลี่ยนรหัสผ่านของตัวเอง (ทุก role) |

### Mobile-friendly
- `AdminShell` = sidebar ถาวรบน `lg` / slide-over drawer บนมือถือ (ปุ่ม ☰, Esc/แตะฉากหลังปิด, ล็อก scroll)
- หน้ารายการ: `md:hidden` การ์ด + `hidden md:block` ตาราง — ใช้ JSX ของปุ่ม action ชุดเดียวกันทั้งสองแบบ
- ปุ่มแตะ (RowAction, ปุ่มในฟอร์ม, เมนู) สูง ≥ 44px บนมือถือ (`h-11 md:h-8`)
- Toolbar ของ editor: แถวเดียวเลื่อนแนวนอนบนมือถือ (`overflow-x-auto`), ตัดบรรทัดบน `md`

- UI ใช้ primitive สไตล์ shadcn/ui ใน `src/components/ui/` (`button`, `input` (Input/Textarea/Select/Label), `badge`, `card`, `table`) — modal ใช้ native `<dialog>`
- ลบ Product ที่ยังถูกใช้ในบทความ: แสดงรายการบทความที่จะได้รับผลกระทบ และแนะนำให้ตั้ง `isActive = false` แทน
- query ของ dashboard ใช้ `count`/`aggregate` ใน DB ห้ามดึง ClickLog ทั้งหมดมานับใน JS

## อัปโหลดรูป (Media)

| ไฟล์ | หน้าที่ |
|---|---|
| `src/app/api/admin/upload/route.ts` | `POST` multipart (`file`, `purpose`) → `{ url, width, height }` |
| `src/lib/media/image.ts` | ตรวจ magic bytes (JPEG/PNG/WebP/GIF/AVIF — **ไม่รับ SVG**), `processImage()` ด้วย sharp |
| `src/lib/media/storage.ts` | `StorageDriver` + `getStorage()` เลือกตาม `STORAGE_DRIVER` (`local` / `s3`) |
| `src/lib/media/local-storage.ts` | เขียนไฟล์ที่ `UPLOAD_DIR` (ค่าเริ่มต้น `./uploads`) |
| `src/lib/media/s3-storage.ts` | S3-Compatible (Supabase/R2/S3) ด้วย `@aws-sdk/client-s3`, `forcePathStyle: true`; `S3_PUBLIC_URL` ถูกฝังตอน build ผ่าน `env` ใน `next.config.ts` (client ใช้ใน `isAllowedImageUrl()`) |
| `src/app/uploads/[...path]/route.ts` | เสิร์ฟไฟล์ local (`Cache-Control: immutable`) |
| `src/components/admin/ImageUploader.tsx` | ลากวาง/แตะเลือก (มือถือ), progress, พรีวิว, ใช้ URL แทนได้ |

ขั้นตอนของ upload: session + `can(uploadMedia)` → Origin ตรงกับ host → ≤ 5MB (ตรวจ `content-length` ก่อนอ่าน body) → magic bytes → sharp `rotate()` (ตาม EXIF) → ย่อด้านยาวตาม `purpose` (content 1600, cover 1920, product 1200, logo 512, banner 2400) → WebP q82 (ตัด EXIF/GPS ทิ้ง) → `uploads/YYYY/MM/<uuid>.webp`

- **ห้ามเก็บไฟล์อัปโหลดใน `public/`** — production server (standalone) เสิร์ฟเฉพาะไฟล์ใน `public/` ที่คัดลอกไว้ตอน build
- `UPLOAD_DIR` แบบ relative ถูกแปลงเป็น absolute จาก root โปรเจกต์โดย `scripts/start-standalone.mjs` (standalone server `chdir` เข้า `.next/standalone`)
- Route handler ที่รับ POST พร้อม cookie (upload, import CSV, sync-preferences) ต้องผ่าน `isSameOriginRequest()` (`src/lib/request-origin.ts`) — Origin ว่าง = ผ่าน, `null`/ต่างโดเมน = 403
- `UPLOAD_DIR` ต้องเป็น persistent disk บน production (container ที่ลบทิ้งทุก deploy = รูปหาย → ใช้ `STORAGE_DRIVER=s3`)
- path ภายในที่ `isAllowedImageUrl()` ยอมรับ: `/uploads/YYYY/MM/<uuid>.webp` และ `/images/...` เท่านั้น
- ไม่มีตาราง Media / ไม่ลบไฟล์อัตโนมัติเมื่อเปลี่ยนรูป (ไฟล์เก่ายังอยู่ใน `UPLOAD_DIR`)

## Auto-save ฉบับร่าง (`ArticleForm`)
- ทุก 30 วินาที **ถ้ามีการแก้ไข** (`setInterval` + ref — ไม่ใช่ debounce เพื่อให้บันทึกได้แม้พิมพ์ต่อเนื่อง)
- auto-save ส่ง `published: false` เสมอ และ **ไม่ทำงานกับบทความที่เผยแพร่อยู่** (กันเนื้อหาที่แก้ไม่เสร็จขึ้นหน้าเว็บ)
- ยังไม่มีชื่อ/หมวดหมู่ → ข้ามพร้อมแจ้งสถานะ; บทความใหม่ที่ auto-save ครั้งแรก → `history.replaceState` ไป `/admin/articles/[id]/edit`
- สถานะ: "กำลังบันทึก…" / "บันทึกล่าสุดเมื่อ HH:mm น." / "มีการแก้ไขที่ยังไม่บันทึก" (`role="status"`)
- `beforeunload` เตือนเมื่อยังมีการแก้ไขที่ไม่ได้บันทึก (ไม่ครอบคลุมการคลิกลิงก์ภายในของ Next)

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
1. ตรวจ `productId` เป็นจำนวนเต็มบวกในช่วง Int32 ไม่ใช่ → redirect `/shopping/products`
2. หา product ที่ `isActive: true` พร้อม offer ที่เปิดอยู่ → เลือก `?offer=` ถ้าเป็นของสินค้านี้ ไม่งั้นใช้ร้านที่ถูกที่สุด; ไม่มีร้านเลย → redirect `/shopping/products`
3. bot (user-agent ว่าง หรือมี `bot|crawler|spider|preview|facebookexternalhit|headless`) → 302 ไป `affiliateUrl` เดิม **ไม่ log ไม่มี Sub-ID**
4. อ่าน `?a=articleId` (optional, ตรวจรูปแบบเหมือนกัน; ไม่มีจริงใน DB → null) — IP แรกของ `x-forwarded-for` → hash ด้วย SHA-256 + `CLICK_IP_SALT`, user-agent (≤512), referer (≤1024), country
5. **สร้าง ClickLog ก่อน redirect** (Phase 8 — ต้องได้ `clickLog.id` ไปใส่ Sub-ID): `$transaction([clickLog.create, product.update({ clickCount: { increment: 1 } })])` ใน try/catch — ล้มเหลว → redirect ต่อโดยไม่มี Sub-ID (ห้ามทำให้ผู้ใช้ไปร้านไม่ได้)
6. `appendAffiliateSubId(url, offer.platform, clickLogId, articleId)` แล้วตอบ `302` พร้อม `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`

กฎ:
- **ห้าม open redirect** — redirect ได้เฉพาะ `affiliateUrl` จาก DB เท่านั้น ห้ามรับ URL ปลายทางจาก query string
- ใช้ `302` (ไม่ใช่ 301) เพื่อไม่ให้ browser cache และเปลี่ยนลิงก์ปลายทางได้ภายหลัง
- ห้ามเก็บ IP ดิบ
- กรอง bot ด้วยการไม่บันทึก log แต่ยัง redirect ตามปกติ
- `affiliateUrl` ต้องผ่าน zod `.url()` และขึ้นต้นด้วย `https://` ตอนบันทึกจาก CMS — และ `/go` ตรวจซ้ำด้วย `isHttpUrl()` ก่อน redirect (ข้อมูลเก่า/แก้ตรงใน DB) ไม่ผ่าน → log + fallback
- fallback ทุกกรณีคือ `absoluteUrl("/shopping/products")` — **ห้ามใช้ `request.url`** (standalone server เห็นเป็น `http://0.0.0.0:PORT`)

## Conversion Tracking (Phase 8)

ยอดขายจริงจาก Marketplace → ตาราง `AffiliateConversion` (unique `[platform, externalOrderId]`)

| ไฟล์ | หน้าที่ |
|---|---|
| `src/lib/conversions/sub-id.ts` | `buildSubId` (`c{clickLogId}-a{articleId}`, ไม่มีบทความ = `a0`), `parseSubId` (ทนต่อตัวพิมพ์/ตัวคั่นที่ Marketplace แปลง), `appendAffiliateSubId` |
| `src/lib/conversions/normalize.ts` | สถานะ (อังกฤษ/ไทย → PENDING/APPROVED/REJECTED), แพลตฟอร์ม, เงิน (`"฿1,290.50"` → `"1290.50"`), วันเวลา (ไม่มี timezone = เวลาไทย, รองรับ พ.ศ./DD/MM/YYYY/epoch) |
| `src/lib/conversions/csv.ts` | parser RFC 4180 (BOM, quote, `,` `;` tab), Column Mapping ด้วย alias, รวมแถวรายสินค้าเป็นออเดอร์เดียว, `buildCsv` |
| `src/lib/conversions/ingest.ts` | `ingestConversions()` — attribution + upsert (จุดเดียวที่เขียนตารางนี้ นอกจาก action แก้มือ) |
| `src/lib/conversions/import-csv.ts` | CSV → ingest → `ImportSummary` |
| `src/lib/validations/conversion.ts` | `parseWebhookPayload()` (รับชื่อ field หลายแบบ), `conversionStatusSchema` |
| `src/app/api/webhooks/conversion/route.ts` | webhook — `x-webhook-secret` เทียบแบบ constant-time กับ `CONVERSION_WEBHOOK_SECRET` (ไม่ตั้ง/สั้นกว่า 16 → 503), body ≤ 1MB, ≤ 500 รายการ, ผิดบางรายการ → 200 + `errors` |
| `src/app/api/admin/conversions/import/route.ts` | multipart `file` + `platform` — session + `can(manageConversions)` → Origin → ≤ 5MB → UTF-8 เท่านั้น |
| `src/app/api/admin/conversions/template/route.ts` | ไฟล์ตัวอย่าง (Sub-ID จากคลิกจริง 3 รายการล่าสุด) |
| `src/actions/conversion.actions.ts` | `updateConversionStatus`, `deleteConversion` — แก้มือ บันทึกประวัติใน `rawPayload.manualChanges` |

กฎของ `ingestConversions()`:
- Attribution: `clickLogId` ที่ส่งตรง ?? จาก Sub-ID → ClickLog → `productId`, `articleId` (ClickLog ว่าง → ใช้ของ Sub-ID ถ้ามีจริง), `ownerId = Product.ownerId`; ไม่พบคลิก → `productId`/`articleId` ที่ส่งมาถ้ามีจริงใน DB
- ดึง ClickLog/Product/Article แบบ batch (`in`) ห้าม query ทีละแถว; เขียนเป็น `$transaction` ชุดละ 200
- รันซ้ำได้: ไม่เปลี่ยน = `unchanged`; ออเดอร์ที่ปิดแล้ว (APPROVED/REJECTED) ไม่ย้อนเป็น PENDING จากรายงานเก่า; APPROVED → REJECTED ได้ (clawback)
- attribution เดิมไม่ถูกเขียนทับ (เติมเฉพาะช่องว่าง); `settledAt` = ค่าที่ส่งมา → ค่าเดิม → now (เมื่อสถานะปิดแล้ว), PENDING = null
- CSV แบบรายสินค้า: รวมยอดเฉพาะแถวที่ไม่ถูกยกเลิก, สถานะ = มี PENDING → PENDING, มี APPROVED → APPROVED, ไม่งั้น REJECTED
- Conversion Rate บน dashboard = ออเดอร์ (ไม่รวม REJECTED) ÷ ClickLog ทั้งหมด × 100

Multi-Partner foundation: `Product.ownerId` / `Brand.ownerId` (สินค้าใหม่ = เจ้าของแบรนด์ ?? ADMIN หลัก — `resolveProductOwnerId()`), `User.partnerShareRate` (`Decimal(5,2)`, 0 = เว็บรับ 100%) — ยังไม่มี UI/การคำนวณส่วนแบ่ง

### CSV / Formula Injection (Phase 9)
- `externalOrderId` (CSV + webhook) ต้องตรง `ORDER_ID_PATTERN` (ขึ้นต้นด้วยตัวอักษร/ตัวเลข ไม่มีอักขระควบคุม)
- ทุก cell ที่ส่งออกเป็น CSV และค่าใน `rawPayload` จาก CSV ผ่าน `neutralizeFormula()` (`src/lib/conversions/normalize.ts`) — ขึ้นต้นด้วย `= + - @` tab/CR → เติม `'` (ยกเว้นตัวเลขล้วน)
