# PROGRESS.md

> อัปเดตไฟล์นี้ทุกครั้งที่จบ task/Phase — ติ๊ก `[x]` เฉพาะสิ่งที่ตรวจสอบแล้วจริง (ดูกฎใน `CLAUDE.md`)

**Phase ปัจจุบัน:** Phase 2 — Database & Seed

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

## Phase 2: Database & Seed

- [x] `prisma/schema.prisma` — 9 models (รวม `ArticleTag`) + 3 enums, ผ่าน `prisma validate` (Prisma 7.10.1)
- [x] `prisma.config.ts`
- [x] `prisma/seed.ts` — 12 หมวดหมู่ + แท็กยอดนิยม + ตั้ง sequence ของ Article (ยังไม่ได้รันกับ DB จริง)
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
- [x] `npx tsc --noEmit` ผ่าน (0 errors)
- [ ] `npm run lint` — ยังไม่ได้รัน (ระบบตรวจสิทธิ์คำสั่งขัดข้องระหว่าง session)
- [ ] `npm run build` — จะผ่านได้หลังเขียน `layout.tsx`/`page.tsx` ที่ยังว่างอยู่ (Phase 3)
- [ ] Migration แรก (`init`) พร้อม SQL ตั้ง ID เริ่มที่ 1000000
- [ ] รัน `npx prisma db seed` สำเร็จ และตรวจว่าบทความแรกได้ id = 1000000
- [ ] `src/lib/queries/*` — ฟังก์ชันอ่านข้อมูลพื้นฐาน

## Phase 3: Storefront & SEO

- [ ] Root layout (`lang="th"`, `metadataBase`, ฟอนต์ไทย) + `(public)/layout.tsx` (Header, CategoryNav, Footer)
- [ ] `/shopping` หน้าแรก (ฮิตติดเทรนด์, แบรนด์ดัง, บทความแนะนำ)
- [ ] `/shopping/all-latest` + pagination
- [ ] `/shopping/reviews`, `/shopping/promotion`, `/shopping/coupon`
- [ ] `/shopping/[category]` + `generateStaticParams`
- [ ] `/shopping/[category]/[id]` + redirect slug ผิด + `ArticleContent` renderer + `ProductRankingList`
- [ ] `/shopping/mall` และ `/shopping/mall/[brand]`
- [ ] `/shopping/tags/[tag]` (ภาษาไทย)
- [ ] JSON-LD: BreadcrumbList, Article, Review/Product, ItemList
- [x] `src/lib/seo.ts`, `sitemap.ts`, `robots.ts` (ร่างแรก — ยังไม่ได้ type-check)
- [ ] `opengraph-image.tsx` ของบทความ
- [ ] ตรวจ Lighthouse SEO ≥ 95 และ Core Web Vitals

## Phase 4: Admin CMS & Click Tracking

- [ ] Auth แอดมิน (`src/lib/auth.ts`, `src/proxy.ts`, `/admin/login`)
- [ ] Admin layout + sidebar
- [ ] `/admin/articles` CRUD + Tiptap `BlockEditor` + custom node `affiliateProduct` + `ProductPicker`
- [ ] `/admin/products` CRUD
- [ ] `/admin/brands` CRUD
- [ ] `/admin/coupons` CRUD
- [ ] `/admin/dashboard` สถิติคลิกและยอดวิว
- [x] `/go/[productId]/route.ts` (ร่างแรก + กรอง bot — ยังไม่ได้ type-check)
- [ ] ทดสอบ end-to-end: คลิก → ClickLog ถูกบันทึก → redirect ถูกปลายทาง

---

## Known Issues

- `npm audit` รายงาน high 3 รายการจาก `effect` (dependency ของ Prisma CLI ใช้เฉพาะตอน dev) — วิธีแก้ที่ npm เสนอคือ downgrade เป็น Prisma 6 จึงไม่ทำ; รอ Prisma ออก patch
- เลือก `typescript ~6.0` (ไม่ใช่ 7) เพราะ `typescript-eslint` รองรับ `<6.1`; เลือก `eslint 9` เพราะ `eslint-plugin-react` ยังไม่รองรับ ESLint 10
- ไฟล์ `page.tsx` / `layout.tsx` ที่สร้างจาก scaffold ยังว่างอยู่ ทำให้ `next build` ไม่ผ่านจนกว่าจะเขียน default export

## Changelog

- **2026-11-26** — Phase 2 (config): package.json, tsconfig, next.config, ESLint, Tailwind v4, shadcn/ui setup, ติดตั้ง dependencies, `prisma generate`, `tsc` ผ่าน
- **2026-11-26** — Phase 1 เสร็จ: CLAUDE.md, skills 3 ตัว, README, .gitignore, PROGRESS.md; ร่าง schema/seed/SEO/click-tracking; เปลี่ยน `Article.content` เป็นรูปแบบ Tiptap JSON
