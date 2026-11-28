# PROGRESS.md

> อัปเดตไฟล์นี้ทุกครั้งที่จบ task/Phase — ติ๊ก `[x]` เฉพาะสิ่งที่ตรวจสอบแล้วจริง (ดูกฎใน `CLAUDE.md`)

**Phase ปัจจุบัน:** Phase 4 — Admin CMS & Click Tracking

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
- [ ] รูป OG ต่อบทความ (`[id]/opengraph-image.tsx`) — ตัดออก: ฟอนต์เริ่มต้นของ `ImageResponse` ไม่มีภาษาไทย ต้องฝังฟอนต์ไทยก่อน
- [ ] ตรวจ Lighthouse SEO ≥ 95 และ Core Web Vitals (ต้องรันในเบราว์เซอร์)

## Phase 4: Admin CMS & Click Tracking

- [ ] Auth แอดมิน (`src/lib/auth.ts`, `src/proxy.ts`, `/admin/login`)
- [ ] Admin layout + sidebar
- [ ] `/admin/articles` CRUD + Tiptap `BlockEditor` + custom node `affiliateProduct` + `ProductPicker`
- [ ] `/admin/products` CRUD
- [ ] `/admin/brands` CRUD
- [ ] `/admin/coupons` CRUD
- [ ] `/admin/dashboard` สถิติคลิกและยอดวิว
- [x] `/go/[productId]/route.ts` + กรอง bot
- [x] ทดสอบ end-to-end: คลิก → ClickLog ถูกบันทึก (ipHash, articleId) → 302 ไปปลายทาง; bot ไม่ถูกบันทึก
- [x] `src/proxy.ts` แบบ deny-by-default (ไม่มี cookie → `/admin/login`) + หน้า placeholder ของ `/admin/**`

---

## Known Issues

- `npm audit` รายงาน high 3 รายการจาก `effect` (dependency ของ Prisma CLI ใช้เฉพาะตอน dev) — วิธีแก้ที่ npm เสนอคือ downgrade เป็น Prisma 6 จึงไม่ทำ; รอ Prisma ออก patch
- เลือก `typescript ~6.0` (ไม่ใช่ 7) เพราะ `typescript-eslint` รองรับ `<6.1`; เลือก `eslint 9` เพราะ `eslint-plugin-react` ยังไม่รองรับ ESLint 10
- URL ที่ percent-encoding เสีย (เช่น `/shopping/tags/%ZZ`) ได้ 500 จาก Next.js เองก่อนถึงโค้ดเรา (เกิดทุก route) — ถ้าต้องการ 400 ต้องดักใน `proxy.ts` แบบครอบทุก path
- หน้า listing (`all-latest`, `reviews`, `promotion`, หมวดหมู่, แท็ก) เป็น dynamic เพราะอ่าน `?page=` — query DB ทุก request; ถ้า traffic สูงให้พิจารณา `cacheComponents` / `"use cache"` หรือเปลี่ยนเป็น `/page/[n]`
- ไม่มี `loading.tsx` ใต้ `/shopping` โดยตั้งใจ — ทำให้ `notFound()` ตอบ 200 (soft-404) แม้กับ Googlebot (ทดสอบแล้ว)
- ไฟล์ว่างของ Phase 4 (`src/actions/*`, `src/lib/validations/*`, `src/lib/auth.ts`, `src/components/admin/*Form.tsx` ฯลฯ) ยังไม่มีโค้ด

## Changelog

- **2026-11-28** — Phase 2 + 3 เสร็จ: data layer, storefront ครบทุก route, Tiptap renderer, JSON-LD, view tracking, demo seed; tsc/lint/build ผ่าน; ทดสอบ runtime ด้วย curl

- **2026-11-26** — Phase 2 (config): package.json, tsconfig, next.config, ESLint, Tailwind v4, shadcn/ui setup, ติดตั้ง dependencies, `prisma generate`, `tsc` ผ่าน
- **2026-11-26** — Phase 1 เสร็จ: CLAUDE.md, skills 3 ตัว, README, .gitignore, PROGRESS.md; ร่าง schema/seed/SEO/click-tracking; เปลี่ยน `Article.content` เป็นรูปแบบ Tiptap JSON
