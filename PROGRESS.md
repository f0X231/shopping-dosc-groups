# PROGRESS.md

> อัปเดตไฟล์นี้ทุกครั้งที่จบ task/Phase — ติ๊ก `[x]` เฉพาะสิ่งที่ตรวจสอบแล้วจริง (ดูกฎใน `CLAUDE.md`)

**Phase ปัจจุบัน:** Phase 1–9 เสร็จ — เหลืองานตรวจในเบราว์เซอร์ ทดสอบกับรายงาน/ลิงก์จริงของ Marketplace และ deploy จริง (ดูรายการ [ ] ด้านล่าง)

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
- [x] Session cookie แบบ JWT HS256 (`jose`) + รหัสผ่านเดียวจาก `ADMIN_PASSWORD` — *แทนที่ด้วยระบบผู้ใช้หลายคนใน Phase 5*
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

## Phase 5: Multi-User (RBAC), Media Upload & Mobile CMS ✅

**ผู้ใช้หลายคน & RBAC**
- [x] Schema: ตาราง `User` + enum `Role` (ADMIN/EDITOR/WRITER) + `authorId`/`updatedById` ใน `Article` และ `Product` — migration `add_user_rbac`
- [x] Seed บัญชี ADMIN ตั้งต้นจาก `ADMIN_EMAIL`/`ADMIN_PASSWORD` (ไม่เขียนทับรหัสผ่านเมื่อรันซ้ำ)
- [x] Login ด้วยอีเมล + รหัสผ่าน (scrypt), session เป็น JWE (A256GCM) เก็บ `userId` + `role`; rate limit ตาม IP และอีเมล; เวลาตอบสนองเท่ากันแม้ไม่พบอีเมล
- [x] `requireRole(CAN.xxx)` แทน `requireAdmin()` ทุก page + Server Action; ตารางสิทธิ์ใน `src/lib/permissions.ts`
- [x] WRITER: ฉบับร่างของตัวเองเท่านั้น (บังคับฝั่ง server), เพิ่มสินค้าได้, เผยแพร่/ลบไม่ได้; EDITOR: เผยแพร่ + จัดการสินค้า/แบรนด์/คูปอง; ADMIN: + `/admin/users`
- [x] `/admin/users` (สร้าง, เปลี่ยน role, ระงับ, ตั้งรหัสใหม่) + `/admin/account` (เปลี่ยนรหัสผ่านตัวเอง) — กันลดสิทธิ์/ระงับตัวเอง และต้องเหลือ ADMIN ≥ 1
- [x] ระงับบัญชี/เปลี่ยน role มีผลทันที (`getCurrentUser()` อ่านจาก DB ทุก request)
- [x] Audit trail แสดงในรายการบทความ/สินค้า และหน้าแก้ไขบทความ

**อัปโหลดรูป**
- [x] `sharp` 0.35: หมุนตาม EXIF → ย่อตาม purpose → WebP q82 → ตัด EXIF/GPS; จำกัด 5MB; ตรวจ magic bytes (ไม่รับ SVG); กัน decompression bomb
- [x] `POST /api/admin/upload` (session + สิทธิ์ + ตรวจ Origin) → `StorageDriver` (local เป็นค่าเริ่มต้น / S3-Compatible)
- [x] S3 driver (Supabase Storage / R2 / S3): `@aws-sdk/client-s3` + `forcePathStyle`, `S3_PUBLIC_URL` ใช้ร่วมกันใน `next/image`, validation และ client — ทดสอบกับ S3 จำลองในเครื่อง
- [x] ทดสอบ S3 driver กับ Supabase Storage จริง (PUT → เปิดผ่าน URL สาธารณะ → DELETE)
- [ ] ทดสอบอัปโหลดผ่านหน้า `/admin` บน Vercel
- [x] ไฟล์ local เก็บที่ `UPLOAD_DIR` (`./uploads`) และเสิร์ฟผ่าน `/uploads/[...path]` (key ต้องตรง pattern uuid — กัน path traversal)
- [x] `ImageUploader` (ลากวาง/แตะเลือก/progress/พรีวิว/ใช้ URL แทน) ในรูปปกบทความ, สินค้า, โลโก้+แบนเนอร์แบรนด์ และปุ่ม "อัปโหลดรูปภาพ" ใน toolbar ของ Tiptap
- [x] `image-hosts.ts`: path ภายในอนุญาตเฉพาะ `/uploads/YYYY/MM/<uuid>.webp` และ `/images/...`

**Staff UX**
- [x] Auto-save ฉบับร่างทุก 30 วินาทีเมื่อมีการแก้ไข + สถานะ "กำลังบันทึก…" / "บันทึกล่าสุดเมื่อ HH:mm น." + เตือนก่อนปิดแท็บ (บทความที่เผยแพร่อยู่ไม่ auto-save)
- [x] Sidebar เป็น slide-over drawer บนมือถือ (☰, Esc, แตะฉากหลังปิด)
- [x] รายการ articles / products / coupons / users เป็นการ์ดบนมือถือ, ปุ่มสูง 44px
- [x] Toolbar ของ editor เลื่อนแนวนอนบนมือถือ, ปุ่มใหญ่ขึ้น

**Verification**
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน (ไม่มี warning)
- [x] ทดสอบผ่าน HTTP จริงกับ `next start`: login ถูก/ผิด, ตารางสิทธิ์ 11 หน้า × 3 role, action ที่ WRITER/EDITOR ไม่มีสิทธิ์ถูกปฏิเสธ, WRITER ส่ง published=true แล้วถูกบันทึกเป็นร่าง, audit trail, กันลดสิทธิ์ตัวเอง, ระงับบัญชีแล้วหน้า/action/upload/login ถูกปฏิเสธทันที
- [x] ทดสอบ upload: ไม่มี session → 401, JPEG 3000×2000 → WebP 1920×1280 ไม่มี EXIF, ไฟล์ปลอม → 415, 6MB → 413, `/uploads/..` → 404, next/image ย่อรูปจาก `/uploads` ได้
- [ ] ทดสอบในเบราว์เซอร์จริง: Tiptap + อัปโหลดในเครื่องมือ, auto-save, drawer, การ์ดบนมือถือ (รอบนี้ทดสอบได้เฉพาะฝั่ง server/HTTP)

### วิธีเข้าใช้งาน /admin (บัญชี Admin ตั้งต้น)

1. ใน `.env` ตั้ง `ADMIN_EMAIL`, `ADMIN_PASSWORD` (≥ 10 ตัว) และ `SESSION_SECRET` (≥ 32 ตัว, `openssl rand -base64 48`)
2. `npx prisma migrate dev` แล้ว `npx prisma db seed` → สร้างบัญชี ADMIN
3. `npm run dev` → http://localhost:3000/admin → login ด้วย `ADMIN_EMAIL` + `ADMIN_PASSWORD`
4. เปลี่ยนรหัสผ่านที่ `/admin/account` และเพิ่มทีมงานที่ `/admin/users`
5. ลืมรหัสผ่าน admin: `SEED_RESET_ADMIN_PASSWORD=true npx prisma db seed` (ใช้ค่า `ADMIN_PASSWORD` ปัจจุบัน)

## Phase 6: Marketplace Catalog, Instant Search & Mobile-First Storefront ✅

**Multi-offer (เปรียบเทียบราคาข้ามแพลตฟอร์ม)**
- [x] ตาราง `ProductOffer` (platform, storeName, price, originalPrice, affiliateUrl, isActive, isBestPrice) + `ClickLog.offerId` — migration `add_product_offers`
- [x] Data migration ใน SQL ของ migration: ราคา/ลิงก์เดิมของทุกสินค้า → offer ตั้งต้น (ตรวจแล้ว 5/5)
- [x] คงฟิลด์ `Product.price/originalPrice/affiliateUrl/platform` ไว้เป็น "ค่าสรุปจากร้านที่ถูกที่สุด" (`recomputeProductSummary()`) — catalog เรียง/กรองราคาด้วย index ได้
- [x] `/go/[productId]?offer=` → ร้านที่เลือก (ต้องเป็น offer ของสินค้านี้และเปิดอยู่) ไม่งั้นร้านที่ถูกที่สุด; บันทึก `offerId` ใน ClickLog
- [x] ฟอร์มสินค้า: เพิ่ม/ลบ/แก้หลายร้าน, ป้าย "ถูกที่สุด", error รายแถว (`offers.0.price`); บันทึกแบบ diff (id ของ offer คงที่)
- [x] หน้าบ้าน: `OfferList` เปรียบเทียบราคาในการ์ดสินค้าของบทความ, JSON-LD `AggregateOffer`

**Catalog `/shopping/products`**
- [x] กรอง category / brand / platform / minPrice–maxPrice + เรียง แนะนำ / ราคาต่ำ-สูง / สูง-ต่ำ / ยอดนิยม (server-side, ค่าผิดถูกตัดทิ้ง)
- [x] `ProductCatalogCard` (รูป, ป้ายส่วนลด, ราคาเริ่มต้น, แพลตฟอร์มที่มีขาย, ปุ่มไปร้านที่ถูกที่สุด) — ใช้ในหน้าแบรนด์และหน้าค้นหาด้วย
- [x] หน้าที่มีตัวกรอง = noindex (faceted navigation), เมนู "รวมสินค้า" ใน Navbar/Footer/แถบล่าง, เพิ่มใน sitemap

**Instant Search**
- [x] `GET /api/search?q=` (อย่างละ 5, ILIKE ใน ชื่อ/แบรนด์/รายละเอียด/SKU และ ชื่อ/คำโปรย/แท็ก, cache 60s)
- [x] `InstantSearch` บน Navbar (md+) — debounce 300ms, ยกเลิก request เก่า, แยก "สินค้าที่เกี่ยวข้อง" (รูป+ราคา) / "บทความรีวิว", คีย์บอร์ด + ARIA combobox
- [x] หน้า `/shopping/search?q=` (noindex, ฟอร์มใช้ได้แม้ไม่มี JS)

**Mobile-first**
- [x] `MobileBottomNav` 5 ปุ่ม (หน้าแรก, รวมสินค้า, ค้นหา → `SearchDialog` เต็มจอ, คูปอง, แบรนด์ดัง) + safe-area (`viewportFit: "cover"`)
- [x] `StickyBuyBar` ในหน้าบทความที่มีสินค้า: สินค้าอันดับ 1, ราคาเริ่มต้น, ปุ่ม "เช็กราคา / สั่งซื้อ", ลิงก์ "ดูทั้งหมด N ชิ้น"
- [x] Snap scroll: แถบ 12 หมวด, เมนูหลักมือถือ, Brand Mall, การเรียงใน catalog

**Demo data & Verification**
- [x] `demo-data.ts`: 5 สินค้า / 11 offers (เช่น กันแดด: Shopee, Lazada, TikTok) — seed รันซ้ำได้
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน (ไม่มี warning)
- [x] ทดสอบผ่าน HTTP จริง: catalog 8 กรณี (ตัวกรอง/เรียง/ค่าผิด/404/noindex/canonical), `/go?offer=` 5 กรณี + ClickLog.offerId, `/api/search` (รวมคำไทย "กันแดด"), `/shopping/search`, validation ของ offer, update แบบ diff (คง id / ลบ / เพิ่ม / คำนวณราคาเริ่มต้นใหม่), offer id ของสินค้าอื่นถูกส่งมาตอนสร้าง → ไม่ถูกแย่ง
- [ ] ทดสอบในเบราว์เซอร์จริง: InstantSearch (คีย์บอร์ด/คลิกนอก), SearchDialog, แถบล่างบน iPhone (safe area), StickyBuyBar, ฟอร์มหลายร้าน

## Phase 7: Customer Membership (Auth.js v5), Profile & Smart Personalization ✅

**Schema**
- [x] `Customer`, `CustomerInterest` (+ `isSelected`), `CustomerTagFollow`, `CustomerWishlist` — migration `add_customer_membership`; แยกจาก `User` (ทีมงาน) โดยสิ้นเชิง

**Auth.js v5 (`next-auth@5.0.0-beta.32`)**
- [x] `src/lib/customer-auth.ts` + `/api/auth/[...nextauth]` — JWT session 30 วัน, cookie `customer.*`, `AUTH_SECRET` (คนละค่ากับ `SESSION_SECRET` ของ admin)
- [x] Credentials (bcryptjs 12 rounds, dummy hash กันเดาอีเมล, rate limit 5 ครั้ง/15 นาที ต่อ IP และอีเมล)
- [x] Google provider เปิดอัตโนมัติเมื่อตั้ง `GOOGLE_CLIENT_ID`/`SECRET` (ผูกบัญชีด้วย googleId → อีเมลที่ Google ยืนยันแล้ว); ไม่ตั้ง → ปุ่มแสดงแบบปิด "Google (เร็วๆ นี้)"
- [x] `/shopping/login`, `/shopping/register` (`registerCustomerAction` → login อัตโนมัติ), ออกจากระบบ (ล้าง localStorage ด้วย); `callbackUrl` จำกัดเฉพาะ `/shopping/**`
- [x] `@types/bcryptjs` **ไม่ติดตั้ง** — bcryptjs 3 มี type ในตัว และแพ็กเกจ @types เป็น stub ที่ถูก deprecate

**บัญชีลูกค้า**
- [x] `/shopping/account/profile` — ชื่อ, เบอร์โทร, สวิตช์รับข่าวสาร (`isSubscribed`), เปลี่ยน/ตั้งรหัสผ่าน (บัญชี Google ตั้งรหัสผ่านได้)
- [x] `/shopping/account/interests` — เลือก 12 หมวด (แสดงคะแนนที่ระบบเรียนรู้), จัดการแท็กที่ติดตาม + แท็กแนะนำ
- [x] `/shopping/account/wishlist` — สินค้าที่บันทึก (ProductCatalogCard: ไปร้าน/เปรียบเทียบ/นำออก)
- [x] ปุ่มหัวใจในการ์ดสินค้า (catalog, ค้นหา, แบรนด์, ในบทความ) + ปุ่มติดตามแท็กในหน้า `/shopping/tags/[tag]`
- [x] ทุกหน้าบัญชี: dynamic, noindex, `Disallow` ใน robots, ยังไม่ login → `/shopping/login?callbackUrl=<หน้าเดิม>`

**Smart Personalization & Safe Sync**
- [x] `src/lib/client-preferences.ts` — prefs + queue ใน localStorage (ทนต่อ localStorage ปิด/ข้อมูลเสีย), `useSyncExternalStore` (ไม่มี hydration mismatch), sync ข้ามแท็บผ่าน `storage` event
- [x] บันทึกทันทีที่: เปิดบทความ/หมวด (`TrackInterest`), คลิกไปร้าน (`data-track-product` + event delegation) — ทั้ง Guest และ Member
- [x] Batch sync ทุก 60 วิ + `visibilitychange`/`pagehide` ด้วย `sendBeacon` (เฉพาะเมื่อพ้น 30 วิจากครั้งก่อน — กันโดน 429 แล้วข้อมูลหาย); ส่งไม่สำเร็จ → merge คิวคืน
- [x] Cold-start hydration: member + localStorage ว่าง/เป็นของบัญชีอื่น → ส่งคิวของ guest ก่อน แล้ว `GET` จาก DB มาเติม; บัญชีอื่นในเครื่องเดียวกัน → ล้างก่อน
- [x] `POST /api/customer/sync-preferences` — rate limit 1 ครั้ง/30 วิ/ลูกค้า (429 + `Retry-After`), ตรวจ Origin, body ≤ 16KB, zod, `$transaction` upsert `score: { increment }` + `createMany skipDuplicates`
- [x] "แนะนำสำหรับคุณ" บนหน้าแรก — server render ยอดนิยม (fallback) → client สลับตามหมวดที่สนใจ (`/api/recommendations`, cache ที่ CDN); หน้าแรกยังเป็น static ISR (ตรวจจาก build output)

**UI**
- [x] เมนูบัญชีบน Navbar (avatar + dropdown / ปุ่มเข้าสู่ระบบ) และปุ่ม "บัญชีของฉัน" ในแถบเมนูล่าง (แทน "แบรนด์ดัง" ซึ่งยังอยู่ในเมนูหลัก)

**Verification**
- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน
- [x] ทดสอบผ่าน HTTP จริง: สมัคร (สำเร็จ/ซ้ำ/ข้อมูลผิด), login (ผิด/ถูก/อีเมลตัวใหญ่/callbackUrl ภายนอก), session, cookie ลูกค้าเข้า `/admin` ไม่ได้ และ cookie admin ไม่ถือเป็นลูกค้า, หน้าบัญชี member/guest + callbackUrl, action ทั้ง 6 ตัว, sync (401 guest / 200 / 429 / หมวดปลอมและสินค้าที่ไม่มีถูกกรอง / คะแนนบวกสะสม), recommendations, ลบลูกค้า → ข้อมูลที่เกี่ยวข้อง cascade
- [ ] ทดสอบในเบราว์เซอร์จริง: localStorage tracking, batch sync 60 วิ, sendBeacon ตอนปิดแท็บ, hydration หลัง login, หัวใจแบบ guest → merge เมื่อ login, Google Login (ต้องมี OAuth client จริง)

### ใช้งานระบบสมาชิก
1. ตั้ง `AUTH_SECRET` ใน `.env` (`npx auth secret`) — ผมสร้างค่าสุ่มใส่ `.env` ในเครื่องให้แล้ว
2. (ไม่บังคับ) ตั้ง `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` และเพิ่ม redirect URI `<เว็บ>/api/auth/callback/google`
3. เปิด `/shopping/register` สมัครสมาชิก → ระบบพาไปเลือกหมวดที่สนใจ

## Phase 8: Affiliate Conversion Tracking (Sub-ID, CSV Import & Webhook) + Multi-Partner Foundation ✅

**Schema** — migration `add_conversion_tracking_and_owner_foundation`
- [x] `AffiliateConversion` + enum `ConversionStatus` (`PENDING`/`APPROVED`/`REJECTED`): unique `[platform, externalOrderId]`, index `[status, orderedAt]`, `[articleId]`, `[productId]`; FK คลิก/สินค้า/บทความ/เจ้าของ เป็น `SetNull`
- [x] Multi-Partner: `Product.ownerId`, `Brand.ownerId` (nullable, index) + `User.partnerShareRate Decimal(5,2) @default(0.00)`
- [x] Data migration ใน SQL: สินค้า 5/5 และแบรนด์ 3/3 ผูกกับ ADMIN หลัก (ตรวจแล้ว); `seed.ts` มี `backfillOwners()` สำหรับ DB ใหม่ที่ migrate ก่อนมี ADMIN
- [x] สินค้าใหม่ → เจ้าของแบรนด์ ?? ADMIN หลัก (`resolveProductOwnerId`), แบรนด์ใหม่ → ADMIN หลัก

**`/go/[productId]` + Sub-ID**
- [x] สร้าง ClickLog **ก่อน** redirect (เลิกใช้ `after()`) — bot ยังกรองเหมือนเดิม (ไม่ log, ไม่มี Sub-ID), log ล้มเหลว → redirect ต่อโดยไม่มี Sub-ID
- [x] `appendAffiliateSubId()` — Shopee `sub_id`, Lazada `aff_sub` + `aff_sub2`, TikTok/อื่น ๆ `sub_id` + `utm_content` รูปแบบ `c{clickLogId}-a{articleId}`; คง query string/hash เดิม, URL ผิดรูปแบบ → คืนค่าเดิม
- [x] คง 302 + `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow`

**นำเข้ายอดขาย**
- [x] `ingestConversions()` ใช้ร่วมกันทั้ง CSV/webhook: attribution แบบ batch (ClickLog → สินค้า/บทความ/owner), upsert idempotent, ไม่ย้อน APPROVED/REJECTED → PENDING, รองรับ clawback APPROVED → REJECTED
- [x] `POST /api/webhooks/conversion` — `x-webhook-secret` (constant-time), ไม่ตั้ง secret → 503, body ≤ 1MB / ≤ 500 รายการ, ชื่อ field หลายแบบ, ผิดบางรายการ → 200 + `errors`, ผิดทั้งหมด → 422
- [x] `POST /api/admin/conversions/import` (ADMIN/EDITOR) — Column Mapping ยืดหยุ่น (อังกฤษ/ไทย, Sub_id1–5, aff_sub), CSV parser RFC 4180 + BOM + `;`/tab, รวมแถวรายสินค้าเป็นออเดอร์, วันเวลาไทย/พ.ศ., ≤ 5MB, UTF-8 เท่านั้น, สรุป ใหม่/อัปเดต/ไม่เปลี่ยน/ผูกคลิกได้/แถวผิด
- [x] `GET /api/admin/conversions/template` — ไฟล์ตัวอย่างที่ใช้คลิกจริงล่าสุดเป็น Sub-ID (นำเข้าแล้วผูกกับบทความทันที)
- [x] Server Actions `updateConversionStatus` / `deleteConversion` (`requireRole(CAN.manageConversions)`, ประวัติใน `rawPayload.manualChanges`)
- นำเข้า CSV ผ่าน route handler (ไม่ใช่ Server Action) เพราะไฟล์ ≤ 5MB เกิน body limit 1MB ของ Server Action และต้องตรวจขนาดก่อนอ่าน body

**หลังบ้าน**
- [x] สิทธิ์ใหม่ `CAN.manageConversions` (ADMIN/EDITOR) + เมนู "ยอดขาย"
- [x] `/admin/conversions` — ฟอร์มนำเข้า + ปุ่ม Template, การ์ดยอดตามสถานะ, กรองสถานะ/แพลตฟอร์ม, ที่มา (บทความ/สินค้า/เวลาคลิก), อนุมัติ/ยกเลิก/ลบ, การ์ดบนมือถือ + ตารางบน md
- [x] `/admin/dashboard` — GMV, คอมมิชชันอนุมัติแล้ว, คอมมิชชันรอยืนยัน, Conversion Rate, Top 5 บทความทำเงิน, Top 5 สินค้าทำรายได้ (groupBy ใน DB) — แสดงเฉพาะ ADMIN/EDITOR

**Verification**
- [x] `npx prisma validate`, `npx prisma generate`, `npx prisma db seed` (รันซ้ำได้), `npx tsc --noEmit`, `npm run lint`, `npm run build` ผ่าน (ไม่มี warning)
- [x] Unit (tsx): build/parse Sub-ID (ตัวพิมพ์ใหญ่, ตัวคั่น `----`, ค่าเกิน BigInt, `c0`), append URL 3 แพลตฟอร์ม, วันเวลา (ISO/พ.ศ./ไม่มี timezone/ค่าผิด), สถานะ, เงิน, CSV แบบ Shopee รายสินค้า + Lazada `;`
- [x] ทดสอบผ่าน HTTP จริง (`npm run start`): `/go` ปกติ/bot/บทความปลอม/Shopee/Lazada/TikTok + ClickLog ถูกสร้าง; webhook 401 (ไม่มี/ผิด secret), 400 JSON เสีย, สร้าง, ส่งซ้ำ = unchanged, PENDING → APPROVED, รายงานเก่า PENDING ไม่ย้อนสถานะ, batch ปนรายการผิด, 422; import: 401/403 WRITER/200 ADMIN, นำเข้าซ้ำ = unchanged, ไฟล์ Shopee รายสินค้า (รวมยอด, ไม่นับรายการยกเลิก), clawback ผ่าน CSV, UTF-16 → 415, ไม่มีคอลัมน์ → 422, ไฟล์ไม่ใช่ CSV → 415, ข้าม origin → 403; template 401/403/200; หน้า conversions (anon → login, WRITER → denied, ADMIN 200, ตัวกรองค่าผิด 200); dashboard ADMIN เห็นการ์ดรายได้, WRITER ไม่เห็น — ลบข้อมูลทดสอบแล้ว
- [ ] ทดสอบในเบราว์เซอร์จริง: ฟอร์มอัปโหลด CSV + สรุปผล, ปุ่มอนุมัติ/ยกเลิก/ลบ (Server Action — ยังไม่ได้เรียกผ่าน UI), ดาวน์โหลด Template ใน Safari/มือถือ
- [ ] ทดสอบกับของจริง: รายงาน CSV ตัวจริงจาก Shopee/Lazada/TikTok Affiliate (ชื่อคอลัมน์/รูปแบบวันที่จริง) และยืนยันว่าลิงก์ Affiliate ของแต่ละแพลตฟอร์มส่งต่อ `sub_id`/`aff_sub` ไปถึงรายงาน

### ใช้งาน Conversion Tracking
1. ตั้ง `CONVERSION_WEBHOOK_SECRET` ใน `.env` (`openssl rand -hex 32`) — ผมสร้างค่าสุ่มใส่ `.env` ในเครื่องให้แล้ว
2. `/admin/conversions` → **ไฟล์ตัวอย่าง CSV (Template)** → นำเข้าไฟล์นั้นเพื่อดูการผูกกับบทความ/สินค้า แล้วลบออเดอร์ตัวอย่างทิ้ง

---

## Phase 9: System Audit, Security Hardening & Performance Optimization ✅

### Audit Report — สิ่งที่พบและแก้แล้ว

**1. Security**
- [x] `npm audit`: 5 → 3 รายการ — `npm audit fix` (non-breaking) แก้ `cross-spawn`, `minimatch`; เหลือ `effect` (high ×3) ผ่าน `prisma` → `@prisma/config` (CLI อ่าน config เท่านั้น ไม่อยู่ใน runtime/standalone bundle) — วิธีแก้ของ npm คือ downgrade Prisma 6 (breaking) จึงไม่ทำ
- [x] Security headers ทุก path (`next.config.ts`): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (ปิด camera/mic/geolocation/payment/usb/bluetooth/serial/browsing-topics), CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`, `Cross-Origin-Opener-Policy: same-origin`, HSTS 2 ปี (เฉพาะเมื่อ `NEXT_PUBLIC_SITE_URL` เป็น https)
- [x] ข้อมูลรั่ว — **พบ:** `getCustomerProfile()` คืน `passwordHash` + `googleId` ไปถึงหน้าโปรไฟล์ (Server Component ไม่ส่งถึง browser แต่เสี่ยงหลุดเมื่อแก้โค้ด) → คืน `hasPassword`/`hasGoogle` แทน; `/api/recommendations` คืน `description` (Text ยาว) → ตัดออก; ตรวจทุก route handler/action แล้วไม่มี `passwordHash`, อีเมลลูกค้า หรือ `rawPayload` ใน response
- [x] Server Actions 34 ตัว: 28 ตัวเรียก `requireRole()`/`getCurrentCustomer()` ก่อน parse/DB ทุกตัว; 6 ตัวที่เปิดสาธารณะคือ login/register/logout/Google ตามหน้าที่ — ทดสอบยิง `Next-Action` โดยไม่มี session → 307 ไป login
- [x] Origin check — **พบ:** `Origin: null` (iframe sandbox / redirect ข้ามโดเมน) ทำให้ `new URL("null")` throw → 500 และ proxy ที่ส่ง `X-Forwarded-Host` ถูกปฏิเสธ → รวมเป็น `isSameOriginRequest()` (`src/lib/request-origin.ts`) ใช้ใน upload / import CSV / sync-preferences: `null`/ต่างโดเมน = 403, proxy = ผ่าน
- [x] CSV Formula Injection: `externalOrderId` ต้องขึ้นต้นด้วยตัวอักษร/ตัวเลข (CSV + webhook), `neutralizeFormula()` เติม `'` ให้ค่าที่ขึ้นต้นด้วย `= + - @` tab/CR ใน `rawPayload` จาก CSV และทุก cell ที่ export (template)
- [x] Tiptap renderer: ลิงก์ภายในใช้ `isSafeInternalPath()` (กัน `//evil.com`, `/\evil.com`), รูปที่ host ไม่อยู่ใน whitelist ถูกข้าม (เดิม `next/image` throw ทั้งหน้า), regex YouTube ไม่รับ `evilyoutube.com`, iframe มี `sandbox` + `referrerPolicy`
- [x] `/go`: ตรวจ `affiliateUrl` ซ้ำด้วย `isHttpUrl()` ก่อน redirect (กัน `javascript:` / ข้อมูลที่แก้ตรงใน DB); **พบ:** fallback สร้างจาก `request.url` → บน standalone ได้ `http://0.0.0.0:PORT` → ใช้ `absoluteUrl()` จาก `NEXT_PUBLIC_SITE_URL`

**2. Server & Database**
- [x] หน้า list ทุกหน้าไม่ select `content` (ตรวจ `articleCardSelect`, admin list, sitemap, search) — เหลือที่เดียวคือหน้าบทความ/แก้ไขบทความ
- [x] Index ตรวจกับ `where`/`orderBy` จริง — เพิ่ม migration `add_audit_indexes`: `articles(updated_at DESC)`, `products(updated_at DESC)` (admin list), `affiliate_conversions(ordered_at DESC)`, `(platform, ordered_at DESC)` (`/admin/conversions`), `(click_log_id)` (FK)
- [x] Data Cache (`src/lib/data-cache.ts`): หมวดหมู่, แบรนด์ทั้งหมด, แบรนด์ดัง, แท็กยอดนิยม, บทความแนะนำ/ยอดนิยม, คำแนะนำตามหมวด — ผูก tag และ `invalidateTags()` จาก helper ใน `src/lib/revalidate.ts` (ทดสอบ: แก้ชื่อแบรนด์ตรงใน DB → หน้ายังแสดงชื่อเดิม (cache hit); เรียก action `toggleProductActive` → อัปเดตทันที)
- [x] `output: "standalone"`, `compress: true`, `poweredByHeader: false` — standalone 70MB (เทียบ `node_modules` 865MB); `postbuild` คัดลอก `public/` + `.next/static`; `npm run start` ใช้ `scripts/start-standalone.mjs` (โหลด `.env*`, ตั้ง `AUTH_URL`, แปลง `UPLOAD_DIR` เป็น absolute)
- [x] **พบ (เกิดจาก standalone):** `UPLOAD_DIR` relative ชี้เข้า `.next/standalone` (รูปหายทุก build) และ callback ของ Auth.js เป็น `0.0.0.0` → แก้ใน launcher แล้ว ทดสอบอัปโหลด + login ลูกค้าบน standalone ผ่าน

**3. Client bundle & รูปภาพ**
- [x] ไม่มี chunk ของ Tiptap/ProseMirror หรือ component admin ใน client-reference-manifest ของหน้าบ้านทั้ง 19 หน้า (ตรวจวิธีเดียวกันกับหน้า admin แล้วเจอ — ยืนยันว่าวิธีตรวจใช้ได้)
- [x] `SearchDialog` โหลดด้วย `next/dynamic` (`ssr: false`) เฉพาะตอนเปิด + prefetch ตอน `pointerdown` — ไม่อยู่ใน initial chunks
- [x] `priority` เฉพาะรูป LCP (hero, cover บทความ, banner แบรนด์, การ์ดใบแรกของ listing/catalog); `sizes` ทุกการ์ดมีเพดาน 1280px

**4. ความถูกต้องของระบบ**
- [x] `NEXT_PUBLIC_SITE_URL` ถูกตรวจตอน build (ต้องเป็น http(s) origin) — build ด้วย `https://shop.example.co.th`: canonical, `og:url`/`og:image`, JSON-LD, robots, sitemap 25 URL ใช้โดเมนนี้ทั้งหมด (localhost = 0), HSTS ถูกส่ง, fallback `/go` และ callback Auth.js ใช้โดเมนนี้
- [x] Auth.js (cookie `customer.*`) กับ admin (`admin_session`) ไม่ปนกัน: cookie ลูกค้าเข้า `/admin` ไม่ได้, login ผิด → `/shopping/login?error=CredentialsSignin`, sync-preferences GET 200 เมื่อ login
- [x] Sub-ID: `/go` สร้าง ClickLog + แนบ Sub-ID ปกติ; approve/delete conversion ผ่าน action ถูกต้อง (`settledAt`, log `manualChanges`), สถานะผิดถูกปฏิเสธ
- [x] หน้าสาธารณะทั้งหมด 200, slug/page ผิด 404; ISR เดิมไม่เปลี่ยน (`/shopping` 5m, `/shopping/mall` 1h, บทความ ●)
- [x] `npx prisma validate`, `npx tsc --noEmit`, `npm run lint` (0 warning), `npm run build` ผ่าน
- [ ] ทดสอบ deploy จริงหลัง reverse proxy + TLS (Lighthouse / Core Web Vitals บนโดเมนจริง)
- [ ] ตรวจ header/CSP ในเบราว์เซอร์ว่าไม่บล็อก embed YouTube และ Google Login

---

## Known Issues

- **Security headers:** CSP มีแค่ `frame-ancestors`/`base-uri`/`object-src` — ยังไม่มี `script-src` (ต้องใช้ nonce ซึ่งทำให้ทุกหน้าเป็น dynamic และเสีย ISR); HSTS ไม่มี `includeSubDomains`/`preload` (ไม่รู้ว่า subdomain อื่นของโดเมนรองรับ https หรือไม่)
- **Standalone:** Next คัดลอก `.env` เข้า `.next/standalone/` → ห้ามเผยแพร่โฟลเดอร์นี้/ใส่ใน image สาธารณะ (บน production ให้ตั้ง env ผ่าน host แทนไฟล์)
- `NEXT_PUBLIC_SITE_URL` ถูกฝังตอน build — เปลี่ยนโดเมนต้อง build ใหม่
- Data Cache / ISR อยู่ใน `.next/cache` บน disk ของแต่ละ instance — รันหลาย instance แล้ว `invalidateTags()` มีผลเฉพาะ instance ที่รับ action (ต้องใช้ custom cache handler / Redis ถ้า scale ออก)
- การเรียง "แนะนำ" ใน catalog (หลายเงื่อนไข) ใช้ index ไม่ได้ — พอสำหรับหลักพันสินค้า
- `/api/views/[id]` ไม่มี rate limit (กันซ้ำด้วย `sessionStorage` ฝั่ง client เท่านั้น) — ยอดวิวปั่นได้ด้วย script
- ผลค้นหา (ILIKE) ไม่ cache โดยตั้งใจ (key เป็นข้อความอิสระ) — พึ่ง `s-maxage=60` ของ `/api/search` ที่ CDN


- **Sub-ID ขึ้นกับลิงก์ที่ใส่ในระบบ:** Shopee/Lazada จะนับ Sub-ID เฉพาะเมื่อ `affiliateUrl` เป็นลิงก์ที่ส่งต่อพารามิเตอร์ (`sub_id`/`aff_sub`) ไปยังระบบ Affiliate — short link บางแบบ (เช่น `s.shopee.co.th/...`) อาจทิ้ง query string ระหว่าง redirect; ต้องทดสอบกับบัญชี Affiliate จริง ถ้าไม่ผ่านให้ใช้ลิงก์เต็มหรือ Deep Link API ของแพลตฟอร์มแทน
- `/go` สร้าง ClickLog ก่อน redirect → เพิ่ม latency 1 round-trip ของ DB (บทความที่ระบุ `?a=` อีก 1 query) แลกกับการได้ `clickLogId` ทันที
- Conversion Rate = ออเดอร์ (ไม่รวมยกเลิก) ÷ คลิกทั้งหมดตลอดเวลา (ไม่จำกัดช่วงเวลา และนับออเดอร์ที่ไม่มี Sub-ID ด้วย) — อาจเกิน 100% ถ้ามีออเดอร์จากคลิกเดียวหลายรายการ; ยังไม่มีตัวเลือกช่วงวันที่บน dashboard
- รายงานแบบรายสินค้า: ใช้คอลัมน์ค่าคอมมิชชันรายแถวแล้วรวม — ถ้าไฟล์มีแต่คอลัมน์ "ยอดรวมทั้งออเดอร์" ซ้ำทุกแถว ยอดจะถูกนับซ้ำ (ตรวจกับไฟล์จริงก่อนใช้)
- ไฟล์ CSV ต้องเป็น UTF-8 (Excel: Save As → CSV UTF-8); ไม่รองรับ .xlsx
- Multi-Partner: มีแค่ฟิลด์ `ownerId`/`partnerShareRate` — ยังไม่มี role Partner, UI ตั้งเจ้าของ/ส่วนแบ่ง หรือรายงานส่วนแบ่ง
- `npx prisma db seed` (demo) ลบแล้วสร้าง ProductOffer ใหม่ → `ClickLog.offerId` ของคลิกเดิมกลายเป็น null (พฤติกรรมเดิมของ seed — เฉพาะข้อมูล demo ใน dev)

- Rate limit (login ลูกค้า, สมัคร, sync-preferences) อยู่ใน memory ของ process — ไม่แชร์ข้าม instance; ถ้า scale ออกให้ย้ายไป Redis
- `sendBeacon` ไม่รู้ผลลัพธ์: ถ้า server ตอบ 429/ผิดพลาดตอนปิดแท็บ คะแนนรอบนั้นหายได้ (กันไว้แล้วด้วยการส่งเฉพาะเมื่อพ้น 30 วิ) — ยอมรับได้เพราะเป็นคะแนนโดยประมาณ
- Guest เก็บความสนใจได้เฉพาะในเครื่องนั้น; ล้าง localStorage = เริ่มใหม่ (member ดึงคืนจาก DB ได้)
- ออกจากระบบจะล้างคิวที่ยังไม่ส่ง (ไม่เกิน 60 วินาทีล่าสุด)
- `isSubscribed` เก็บความยินยอมไว้แล้ว แต่ยังไม่มีระบบส่งอีเมล / การแจ้งเตือนแท็กที่ติดตาม
- ยังไม่มี "ลืมรหัสผ่าน" สำหรับลูกค้า (ต้องมีระบบส่งอีเมลก่อน) และไม่มีการยืนยันอีเมลตอนสมัคร
- `next-auth` v5 ยังเป็น beta — ตรึงเวอร์ชัน `5.0.0-beta.32` ไว้ อัปเกรดต้องทดสอบ login ใหม่ทุกครั้ง

- ค้นหาใช้ `ILIKE '%q%'` (ไม่ใช้ index) — พอสำหรับหลักพัน–หมื่นรายการ; ถ้าข้อมูลโตให้เพิ่ม `pg_trgm` GIN index หรือ full-text search และยังไม่ตัดคำภาษาไทย (ค้นได้เฉพาะคำที่ตรงกันต่อเนื่อง)
- ยังไม่มีหน้ารายละเอียดสินค้า (`/shopping/products/[id]`) — คำแนะนำสินค้าใน InstantSearch พาไปหน้าผลค้นหาที่การ์ดนั้น
- ช่วงราคาในตัวกรองเทียบกับ "ราคาเริ่มต้น" (ร้านที่ถูกที่สุด) แม้จะกรองแพลตฟอร์มอื่นอยู่
- `Product.platform` เป็นค่าสรุปที่เปลี่ยนตามร้านที่ถูกที่สุด → unique `[platform, sku]` เดิมอาจชนได้ในกรณีหายาก (ข้อความแจ้งเตือนมีอยู่แล้ว) — ถ้าเกิดบ่อยควรย้าย unique ไปที่ `sku` อย่างเดียว
- หน้า catalog / ค้นหา เป็น dynamic (query DB ทุก request) เหมือนหน้า listing อื่น

- `npm audit` รายงาน high 3 รายการจาก `effect` (dependency ของ Prisma CLI ผ่าน `@prisma/config` — ไม่อยู่ใน runtime) — วิธีแก้ที่ npm เสนอคือ downgrade เป็น Prisma 6 จึงไม่ทำ; รอ Prisma ออก patch (ตรวจซ้ำ 2026-12-07)
- เลือก `typescript ~6.0` (ไม่ใช่ 7) เพราะ `typescript-eslint` รองรับ `<6.1`; เลือก `eslint 9` เพราะ `eslint-plugin-react` ยังไม่รองรับ ESLint 10
- URL ที่ percent-encoding เสีย (เช่น `/shopping/tags/%ZZ`) ได้ 500 จาก Next.js เองก่อนถึงโค้ดเรา (เกิดทุก route) — ถ้าต้องการ 400 ต้องดักใน `proxy.ts` แบบครอบทุก path
- หน้า listing (`all-latest`, `reviews`, `promotion`, หมวดหมู่, แท็ก) เป็น dynamic เพราะอ่าน `?page=` — query DB ทุก request; ถ้า traffic สูงให้พิจารณา `cacheComponents` / `"use cache"` หรือเปลี่ยนเป็น `/page/[n]`
- ไม่มี `loading.tsx` ใต้ `/shopping` โดยตั้งใจ — ทำให้ `notFound()` ตอบ 200 (soft-404) แม้กับ Googlebot (ทดสอบแล้ว)
- Rate limit การ login เก็บใน memory ของ process — รีสตาร์ตแล้วรีเซ็ต และไม่แชร์ข้ามหลาย instance (ถ้า scale ออกให้ย้ายไป DB/Redis)
- `npm run start` (production) ตั้ง cookie แบบ `Secure` — ใช้กับ http://localhost ได้ใน Chrome/Firefox แต่ Safari อาจไม่ส่ง cookie; ใช้ `npm run dev` หรือ https
- การแก้สินค้า/แบรนด์จะ revalidate หน้าบทความ/หน้าแบรนด์ "ทั้งหมด" (pattern path) — ถูกต้องแต่ทำให้ cache หลุดทั้งชุด; ถ้าบทความเยอะมากค่อยทำแบบเจาะจง
- รูปที่อัปโหลด (`STORAGE_DRIVER=local`) อยู่ใน `UPLOAD_DIR` บนเครื่อง server — ต้อง backup เอง และใช้ไม่ได้กับ hosting ที่ลบ disk ทุก deploy (เช่น serverless) → ใช้ `STORAGE_DRIVER=s3` (ดู README "เก็บรูปบน Supabase Storage"); รูปเดิมใน `uploads/` ไม่ถูกย้ายให้อัตโนมัติ
- Vercel จำกัด request body ที่ 4.5MB — รูป 4.5–5MB และไฟล์ CSV ที่ใหญ่กว่านั้นจะถูกปฏิเสธ (413) ก่อนถึงโค้ดเรา; ถ้าต้องรองรับให้ลดขนาดฝั่ง client หรืออัปโหลดตรงด้วย presigned URL
- ยังไม่มีตาราง Media: ไฟล์รูปเก่าไม่ถูกลบเมื่อเปลี่ยนรูปหรือลบบทความ
- ไม่ได้ใช้ `public/uploads/` ตามที่ระบุไว้ เพราะ `next start` ไม่เสิร์ฟไฟล์ที่เพิ่มใน `public/` หลัง build — ใช้ `./uploads` + route `/uploads/[...path]` แทน (URL ยังเป็น `/uploads/...`)
- `beforeunload` เตือนเฉพาะการปิดแท็บ/รีเฟรช — การคลิกลิงก์ภายใน (Next `<Link>`) ในหน้าแก้ไขบทความจะไม่เตือน
- Auto-save ข้ามบทความที่เผยแพร่อยู่โดยตั้งใจ (กันเนื้อหาที่แก้ไม่เสร็จขึ้นหน้าเว็บ)
- ระบบผู้ใช้ไม่มี "ลืมรหัสผ่าน" ทางอีเมล — ADMIN ตั้งรหัสใหม่ให้ที่ `/admin/users`
- ID ของ Article/Product อาจกระโดด (เช่น 1000002 → 1000004) เมื่อ transaction ถูก rollback — เป็นพฤติกรรมปกติของ PostgreSQL sequence

## Changelog

- **2026-12-16** — แก้ build บน Vercel: `src/lib/prisma.ts` ตรวจ `DATABASE_URL` (รูปแบบผิด / ชี้ localhost บน Vercel → หยุดพร้อมสาเหตุ), `sslmode=require` → `verify-full` สำหรับ Neon, README หัวข้อ Neon; คง ISR ของหน้าแรก/คูปอง/แบรนด์/sitemap ไว้ (build ต้องต่อ DB ได้); tsc/lint/build ผ่านกับ DB ชั่วคราว (ยังไม่ได้ deploy จริงกับ Neon)

- **2026-12-15** — เปิดใช้ S3 storage (Supabase Storage เป็นหลัก) สำหรับ deploy บน Vercel: `S3Storage` ด้วย `@aws-sdk/client-s3`, ฝัง/ตรวจ `S3_PUBLIC_URL` ตอน build, แยก error ของ storage (502) ออกจากรูปเสีย (422), `.env.example` + README; tsc/lint/build ผ่าน; ทดสอบ upload ผ่าน HTTP กับ S3 จำลอง และทดสอบ driver กับ Supabase จริง

- **2026-12-07** — Phase 9 เสร็จ (System Audit): security headers + HSTS, `npm audit fix` (5 → 3 เหลือ `effect` ของ Prisma CLI), ปิดช่องรั่ว `passwordHash`/`googleId` ในโปรไฟล์ลูกค้า, `isSameOriginRequest()` (แก้ 500 จาก `Origin: null`), CSV formula injection, sanitize URL ใน Tiptap renderer + `/go`, Data Cache (`cachedQuery` + `invalidateTags`), index จาก audit, standalone output + launcher (`AUTH_URL`, `UPLOAD_DIR`), SearchDialog แบบ dynamic, `priority`/`sizes` ของรูป, ตรวจ `NEXT_PUBLIC_SITE_URL` ตอน build; prisma validate/tsc/lint/build ผ่าน; ทดสอบบน standalone ผ่าน HTTP

- **2026-12-07** — Phase 8 เสร็จ: AffiliateConversion + ConversionStatus, Multi-Partner foundation (ownerId, partnerShareRate + data migration), `/go` สร้าง ClickLog ก่อน redirect + แนบ Sub-ID ตามแพลตฟอร์ม, `ingestConversions()` (attribution + upsert idempotent), webhook `/api/webhooks/conversion`, นำเข้า CSV (column mapping ยืดหยุ่น) + Template, หน้า `/admin/conversions`, การ์ดรายได้ + Top 5 บน dashboard; tsc/lint/build ผ่าน; ทดสอบผ่าน HTTP

- **2026-11-29** — Phase 7 เสร็จ: สมาชิกลูกค้าด้วย Auth.js v5 (Credentials + โครง Google) แยกจาก admin, หน้าบัญชี (โปรไฟล์/ความสนใจ/wishlist), ปุ่มหัวใจ + ติดตามแท็ก, Smart Personalization (localStorage + batch sync + cold-start hydration + rate limit), "แนะนำสำหรับคุณ"; tsc/lint/build ผ่าน; ทดสอบผ่าน HTTP

- **2026-11-29** — Phase 6 เสร็จ: ProductOffer + เปรียบเทียบราคาหลายร้าน (data migration, /go?offer=, ฟอร์มหลายร้าน, AggregateOffer), catalog `/shopping/products`, InstantSearch + `/api/search` + หน้าค้นหา, MobileBottomNav, StickyBuyBar, snap scroll; tsc/lint/build ผ่าน; ทดสอบผ่าน HTTP

- **2026-11-28** — Phase 5 เสร็จ: ผู้ใช้หลายคน + RBAC (ADMIN/EDITOR/WRITER) + audit trail, session JWE, อัปโหลดรูป (sharp → WebP, local/S3 driver), ImageUploader, auto-save ฉบับร่าง, admin UI บนมือถือ; tsc/lint/build ผ่าน; ทดสอบ RBAC/upload ผ่าน HTTP

- **2026-11-28** — Phase 4 เสร็จ: auth (jose) + ป้องกัน 3 ชั้น, zod + Server Actions CRUD ครบทุกโมเดล, Tiptap editor + การ์ดสินค้า, หน้า CMS ทั้งหมด, dashboard, OG ภาษาไทย; tsc/lint/build ผ่าน; ทดสอบ auth/actions/revalidate ผ่าน HTTP

- **2026-11-28** — Phase 2 + 3 เสร็จ: data layer, storefront ครบทุก route, Tiptap renderer, JSON-LD, view tracking, demo seed; tsc/lint/build ผ่าน; ทดสอบ runtime ด้วย curl

- **2026-11-26** — Phase 2 (config): package.json, tsconfig, next.config, ESLint, Tailwind v4, shadcn/ui setup, ติดตั้ง dependencies, `prisma generate`, `tsc` ผ่าน
- **2026-11-26** — Phase 1 เสร็จ: CLAUDE.md, skills 3 ตัว, README, .gitignore, PROGRESS.md; ร่าง schema/seed/SEO/click-tracking; เปลี่ยน `Article.content` เป็นรูปแบบ Tiptap JSON
