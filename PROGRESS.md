# PROGRESS.md

> อัปเดตไฟล์นี้ทุกครั้งที่จบ task/Phase — ติ๊ก `[x]` เฉพาะสิ่งที่ตรวจสอบแล้วจริง (ดูกฎใน `CLAUDE.md`)

**Phase ปัจจุบัน:** Phase 1–4 เสร็จ — เหลืองานตรวจในเบราว์เซอร์ (ดูรายการ [ ] ด้านล่าง)

---

## Phase 1: Setup & Rules ✅

- [x] `CLAUDE.md` — บริบทโปรเจกต์, routing, coding standards, workflow
- [x] `.claude/skills/prisma-db/SKILL.md`
- [x] `.claude/skills/seo-storefront/SKILL.md`
- [x] `.claude/skills/cms-affiliate/SKILL.md`
- [x] `README.md` (ภาษาไทย)
- [x] `.gitignore`
- [x] `PROGRESS.md`
- [x] `.env.example`
- [x] `scripts/scaffold.sh` + โครงโฟลเดอร์/ไฟล์ว่างของ `src/`

## Phase 2: Database & Seed ✅

- [x] `prisma/schema.prisma` — 9 models (รวม `ArticleTag`) + 3 enums, ผ่าน `prisma validate` (Prisma 7.10.1)
- [x] `prisma.config.ts`
- [x] `prisma/seed.ts` — 12 หมวดหมู่ + แท็กยอดนิยม + ตั้ง sequence ของ Article (รันซ้ำได้ ตรวจแล้ว)
- [x] `prisma/sql/article_id_start_1000000.sql`
- [x] `src/lib/prisma.ts` (singleton + `@prisma/adapter-pg`)
- [x] `src/lib/constants/categories.ts`
- [x] `package.json` + scripts (`dev`, `build`, `start`, `lint`, `typecheck`, `check`, `db:*`, `postinstall: prisma generate`)
- [x] ติดตั้ง dependencies — next 16.4.6, react 19.3, @prisma/client + @prisma/adapter-pg 7.10.1, pg, zod 4, lucide-react, typescript ~6.0, eslint 9, tailwindcss 4.3
- [x] `tsconfig.json` (strict + `noUncheckedIndexedAccess`, alias `@/*` → `./src/*`)
- [x] `next.config.ts` — image `remotePatterns` (Shopee/Lazada/TikTok/Amazon + `NEXT_PUBLIC_IMAGE_HOST`), redirect `/shopping/latest` → `/shopping/all-latest` (308)
- [x] `eslint.config.mjs` (next core-web-vitals + typescript, `no-explicit-any: error`)
- [x] Tailwind CSS v4 (`postcss.config.mjs`, `src/app/globals.css` พร้อม token ของ shadcn/ui)
- [x] shadcn/ui: `components.json`, `src/lib/utils.ts` (`cn`, `formatPrice`, `discountPercent`, `formatThaiDate`)
- [x] `npx prisma generate` → `src/generated/prisma/` (Prisma Client 7.10.1)
- [x] Migration แรก (`20261127021107_init`) พร้อม SQL ตั้ง ID เริ่มที่ 1000000
- [x] `npx prisma db seed` สำเร็จ — บทความแรกได้ id = 1000000 (ตรวจจาก DB แล้ว)
- [x] `src/lib/queries/*` — articles, products, brands, coupons, tags, categories

## Phase 3: Storefront & SEO ✅

- [x] Root layout (`lang="th"`, `metadataBase`, Noto Sans Thai) + `(public)/layout.tsx` (Navbar + แถบ 12 หมวด, Footer)
- [x] `/shopping` หน้าแรก — ฮิตติดเทรนด์ (`isFeatured`), แบรนด์ดังโปรเด็ด, บทความล่าสุด, รีวิว, โปรโมชั่น, ยอดนิยม, แท็กยอดนิยม
- [x] `/shopping/all-latest`, `/reviews`, `/promotion` + pagination (`?page=`) + 404 เมื่อเกินหน้าสุดท้าย
- [x] `/shopping/coupon` + `CopyButton` (client)
- [x] `/shopping/[category]` (`generateStaticParams` + `dynamicParams = false`) + `not-found.tsx`
- [x] `/shopping/[category]/[id]` — `generateMetadata`, 308 เมื่อหมวดใน URL ไม่ตรง, `TiptapRenderer` (node `affiliateProduct` → `ProductCard` + `/go/[id]?a=[articleId]`), `ProductSummary`, บทความที่เกี่ยวข้อง
- [x] `/shopping/mall` และ `/shopping/mall/[brand]` (สินค้า, บทความ, คูปองของแบรนด์)
- [x] `/shopping/tags/[tag]` — decode + NFC, noindex เมื่อบทความ < 2
- [x] JSON-LD: WebSite, Organization, BreadcrumbList, CollectionPage, Article, ItemList ของ Product, Brand
- [x] `src/lib/seo.ts`, `sitemap.ts` (ไม่รวมแท็กที่ noindex), `robots.ts`
- [x] `src/app/opengraph-image.tsx` (รูป OG เริ่มต้น) + `icon.svg`
- [x] นับยอดวิว: `ViewTracker` → `POST /api/views/[id]` (กรอง bot) — ทดสอบแล้ว
- [x] ข้อมูลตัวอย่าง (`prisma/demo-data.ts`): 3 แบรนด์สมมติ, 5 สินค้า, 3 คูปอง, 3 บทความ (id 1000000–1000002) — dev เท่านั้น
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน
- [x] ทดสอบด้วย `next start` + curl: status code ทุก route, 404/308, canonical, JSON-LD, ลิงก์ `/go` + `rel="sponsored nofollow"`
- [x] รูป OG ต่อบทความ (`[id]/opengraph-image.tsx`) ด้วยฟอนต์ Sarabun — ทำใน Phase 4 (เปิดดูรูปแล้ว ภาษาไทยถูกต้อง)
- [ ] ตรวจ Lighthouse SEO ≥ 95 และ Core Web Vitals (ต้องรันในเบราว์เซอร์)

## Phase 4: Admin CMS & Click Tracking ✅

**Auth & Security**
- [x] Session cookie แบบ JWT HS256 (`jose`) — `src/lib/session.ts`, `src/lib/auth.ts`; รหัสผ่านจาก `ADMIN_PASSWORD` เทียบแบบ constant-time; rate limit 5 ครั้ง/15 นาที
- [x] `/admin/login` + `loginAction` / `logoutAction` (กัน open redirect ใน `next`)
- [x] ป้องกัน 3 ชั้น: `proxy.ts` (ตรวจลายเซ็น JWT) → `(protected)/layout.tsx` (`requireAdmin()`) → ทุก Server Action (`requireAdmin()`)
- [x] ทดสอบแล้ว: ไม่มี cookie / cookie ปลอม → 307 ไป login; รหัสผิด → แจ้งเตือน; รหัสถูก → cookie HttpOnly+Secure+SameSite=lax; เรียก action ตรงโดยไม่มี session → ถูกปฏิเสธ; logout ล้าง cookie

**Validations & Server Actions**
- [x] zod: `article` (รวม whitelist ของ Tiptap node/mark, ลิงก์, รูป), `product`, `brand`, `coupon`, `common`
- [x] CRUD + สลับสถานะ: article (publish/featured), product (active), brand, coupon (active) + `searchProducts`
- [x] Sync `ArticleProduct` จาก node `affiliateProduct` (ลำดับ = อันดับ) + `ArticleTag` (upsert ตาม slug, ตัดซ้ำ) ใน transaction เดียว
- [x] Revalidate หน้าที่เกี่ยวข้องทันที (`src/lib/revalidate.ts`) — ทดสอบแล้ว: สร้างบทความ → หน้าแรก (ISR) เห็นทันที; ย้ายหมวด → URL เก่า 308; ลบ → 404
- [x] ทดสอบ action ผ่าน HTTP จริง: validation error รายช่อง, `javascript:` link / node แปลก / รูปนอกโดเมน / สินค้าที่ไม่มีอยู่ → ถูกปฏิเสธ; ลบสินค้าที่อยู่ในบทความ → ถูกปฏิเสธพร้อมรายชื่อบทความ

**Tiptap Editor**
- [x] `@tiptap/react` 3.35 + StarterKit + Image + Placeholder + custom node `affiliateProduct` (NodeView แสดงตัวอย่างการ์ด, ลากสลับอันดับได้)
- [x] Toolbar: H2, H3, ตัวหนา/เอียง/ขีดฆ่า, ลิงก์, รายการจุด/ตัวเลข, quote, เส้นคั่น, รูปภาพ, undo/redo, **แทรกการ์ดสินค้า Affiliate** (modal ค้นหาสินค้า)

**หน้า CMS**
- [x] `/admin/dashboard` — บทความ, ยอดวิวรวม, คลิกรวม/7 วัน, Top 5 สินค้า (คลิก), Top 5 บทความ (วิว), คูปองใกล้หมดอายุ
- [x] `/admin/articles` (ค้นหา/กรอง/แบ่งหน้า) + new + edit
- [x] `/admin/products` (ค้นหา/กรองแพลตฟอร์ม) + new + edit
- [x] `/admin/brands`, `/admin/coupons` + new + edit
- [x] ทุกหน้าตอบ 200 เมื่อ login (ทดสอบด้วย curl); id ที่ไม่มี → 404

**Refinements จาก Phase 3**
- [x] `ViewTracker` กันนับซ้ำด้วย `sessionStorage` (มีตั้งแต่ Phase 3 — ตรวจซ้ำแล้ว ไม่ต้องแก้)
- [x] OG image ภาษาไทย: `public/fonts/Sarabun-{Regular,Bold}.ttf` (OFL) + `src/lib/og.tsx`; ใช้กับ OG ของทั้งเว็บและต่อบทความ
- [x] `.env.example`: `ADMIN_PASSWORD`, `SESSION_SECRET` พร้อมคำอธิบาย
- [x] โดเมนรูปที่อนุญาตรวมไว้ที่ `src/lib/image-hosts.ts` (ใช้ทั้ง `next.config.ts` และ validation ของ CMS)

**Click Tracking**
- [x] `/go/[productId]/route.ts` + กรอง bot
- [x] ทดสอบ end-to-end: คลิก → ClickLog ถูกบันทึก (ipHash, articleId) → 302 ไปปลายทาง; bot ไม่ถูกบันทึก

**Verification**
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน
- [ ] ทดสอบ editor ในเบราว์เซอร์จริง (พิมพ์, toolbar, modal แทรกสินค้า, ลากการ์ด) — ยังไม่ได้ทำ: ทดสอบได้เฉพาะ server/HTTP ในรอบนี้
- [ ] ตรวจ Lighthouse SEO ≥ 95 และ Core Web Vitals

### วิธีเข้าใช้งาน /admin

1. ตั้ง `ADMIN_PASSWORD` (≥ 12 ตัว) และ `SESSION_SECRET` (≥ 32 ตัว, `openssl rand -base64 48`) ใน `.env`
2. `npm run dev` → เปิด http://localhost:3000/admin → ระบบพาไป `/admin/login`
3. ใส่รหัสผ่าน → เข้าสู่ `/admin/dashboard` (session อยู่ได้ 7 วัน; เปลี่ยน `SESSION_SECRET` = ออกจากระบบทุก session)

---

## Known Issues

- `npm audit` รายงาน high 3 รายการจาก `effect` (dependency ของ Prisma CLI ใช้เฉพาะตอน dev) — วิธีแก้ที่ npm เสนอคือ downgrade เป็น Prisma 6 จึงไม่ทำ; รอ Prisma ออก patch
- เลือก `typescript ~6.0` (ไม่ใช่ 7) เพราะ `typescript-eslint` รองรับ `<6.1`; เลือก `eslint 9` เพราะ `eslint-plugin-react` ยังไม่รองรับ ESLint 10
- URL ที่ percent-encoding เสีย (เช่น `/shopping/tags/%ZZ`) ได้ 500 จาก Next.js เองก่อนถึงโค้ดเรา (เกิดทุก route) — ถ้าต้องการ 400 ต้องดักใน `proxy.ts` แบบครอบทุก path
- หน้า listing (`all-latest`, `reviews`, `promotion`, หมวดหมู่, แท็ก) เป็น dynamic เพราะอ่าน `?page=` — query DB ทุก request; ถ้า traffic สูงให้พิจารณา `cacheComponents` / `"use cache"` หรือเปลี่ยนเป็น `/page/[n]`
- ไม่มี `loading.tsx` ใต้ `/shopping` โดยตั้งใจ — ทำให้ `notFound()` ตอบ 200 (soft-404) แม้กับ Googlebot (ทดสอบแล้ว)
- Rate limit การ login เก็บใน memory ของ process — รีสตาร์ตแล้วรีเซ็ต และไม่แชร์ข้ามหลาย instance (ถ้า scale ออกให้ย้ายไป DB/Redis)
- ระบบแอดมินเป็นรหัสผ่านเดียว (ไม่มี user/role/audit log) — พอสำหรับทีมเล็ก; ถ้ามีหลายคนควรเพิ่มตาราง `AdminUser`
- `npm run start` (production) ตั้ง cookie แบบ `Secure` — ใช้กับ http://localhost ได้ใน Chrome/Firefox แต่ Safari อาจไม่ส่ง cookie; ใช้ `npm run dev` หรือ https
- การแก้สินค้า/แบรนด์จะ revalidate หน้าบทความ/หน้าแบรนด์ "ทั้งหมด" (pattern path) — ถูกต้องแต่ทำให้ cache หลุดทั้งชุด; ถ้าบทความเยอะมากค่อยทำแบบเจาะจง
- อัปโหลดรูปยังไม่มี — ใส่ได้เฉพาะ URL (โดเมนใน `image-hosts.ts`) หรือไฟล์ใน `public/`
- ID ของ Article/Product อาจกระโดด (เช่น 1000002 → 1000004) เมื่อ transaction ถูก rollback — เป็นพฤติกรรมปกติของ PostgreSQL sequence

## Changelog

- **2026-11-28** — Phase 4 เสร็จ: auth (jose) + ป้องกัน 3 ชั้น, zod + Server Actions CRUD ครบทุกโมเดล, Tiptap editor + การ์ดสินค้า, หน้า CMS ทั้งหมด, dashboard, OG ภาษาไทย; tsc/lint/build ผ่าน; ทดสอบ auth/actions/revalidate ผ่าน HTTP

- **2026-11-28** — Phase 2 + 3 เสร็จ: data layer, storefront ครบทุก route, Tiptap renderer, JSON-LD, view tracking, demo seed; tsc/lint/build ผ่าน; ทดสอบ runtime ด้วย curl

- **2026-11-26** — Phase 2 (config): package.json, tsconfig, next.config, ESLint, Tailwind v4, shadcn/ui setup, ติดตั้ง dependencies, `prisma generate`, `tsc` ผ่าน
- **2026-11-26** — Phase 1 เสร็จ: CLAUDE.md, skills 3 ตัว, README, .gitignore, PROGRESS.md; ร่าง schema/seed/SEO/click-tracking; เปลี่ยน `Article.content` เป็นรูปแบบ Tiptap JSON
