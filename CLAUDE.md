# CLAUDE.md — shopping-dosc-groups

อ่านไฟล์นี้และ `PROGRESS.md` ก่อนเริ่มงานทุกครั้ง

## Project Overview

เว็บไซต์ Affiliate Content & Product Review ภาษาไทย (แนวเดียวกับ Thairath Shopping) แบบ **Monolith** — หน้าบ้าน, CMS หลังบ้าน และ click tracking อยู่ใน Next.js app เดียว
เป้าหมายอันดับหนึ่งคือ **SEO**: HTML ต้อง render ฝั่ง server ครบ, metadata/JSON-LD ถูกต้อง, Core Web Vitals ดี

## Tech Stack

| Layer | เทคโนโลยี |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (`strict: true`) |
| UI | Tailwind CSS + shadcn/ui (`src/components/ui/`) |
| ORM | Prisma ORM 7 (`prisma-client` generator + `@prisma/adapter-pg`) |
| Database | PostgreSQL |
| Editor | Tiptap (เฉพาะหลังบ้าน) |
| Validation | zod |

ข้อควรระวังเรื่องเวอร์ชัน:
- **Prisma:** ติดตั้งแบบระบุ `@7` เสมอ (`npm i -D prisma@7`) — tag `latest` บน npm ชี้ไปที่ Prisma 8 RC
- **Prisma 7:** URL ของ DB อยู่ใน `prisma.config.ts` ไม่ใช่ใน `schema.prisma`; client ถูก generate ไปที่ `src/generated/prisma` (import จาก `@/generated/prisma/client`)
- **Next.js 16:** `params` / `searchParams` เป็น `Promise` ต้อง `await`; middleware ชื่อไฟล์คือ `src/proxy.ts`

## Architecture & Routing

```
src/app/
├── (public)/shopping/            หน้าบ้าน — Server Components, ISR
│   ├── page.tsx                  หน้าแรก: ฮิตติดเทรนด์, แบรนด์ดัง, บทความแนะนำ
│   ├── all-latest/               ฟีดบทความล่าสุด
│   ├── reviews/ promotion/ coupon/
│   ├── mall/  mall/[brand]/      รวมสินค้า + บทความของแบรนด์
│   ├── tags/[tag]/               แท็กภาษาไทย (decodeURIComponent)
│   ├── products/                 Catalog สินค้า + ตัวกรอง/เรียง (เปรียบเทียบราคาหลายร้าน)
│   ├── search/                   ผลการค้นหา (noindex)
│   ├── login/ register/          สมาชิกลูกค้า (Auth.js v5)
│   └── account/                  profile, interests, wishlist (ต้อง login, noindex)
│   └── [category]/               12 หมวดหลัก (ดู src/lib/constants/categories.ts)
│       └── [id]/                 บทความ — id เป็นตัวเลข เริ่มที่ 1000000
├── (admin)/admin/                CMS
│   ├── login/                    หน้า login (นอก protected)
│   └── (protected)/              requireRole() ใน layout + ทุก page: dashboard, articles, products, conversions, brands, coupons, users, account
├── go/[productId]/route.ts       Click tracking → สร้าง ClickLog ก่อน แล้ว 302 ไปร้าน (?offer= / ถูกที่สุด) + แนบ Sub-ID
├── api/search/route.ts           คำแนะนำสำหรับ InstantSearch
├── api/auth/[...nextauth]/       Auth.js (ลูกค้า) — cookie customer.*
├── api/customer/sync-preferences GET hydrate / POST batch sync ความสนใจ (rate limit 1 ครั้ง/30 วิ)
├── api/recommendations/          บทความ+สินค้าตามหมวด (สำหรับ "แนะนำสำหรับคุณ")
├── api/admin/upload/route.ts     อัปโหลดรูป (sharp → WebP)
├── api/admin/conversions/        import (POST CSV) + template (GET) — ADMIN/EDITOR
├── api/webhooks/conversion/      รับยอดขาย real-time (header x-webhook-secret)
├── uploads/[...path]/route.ts    เสิร์ฟไฟล์ที่อัปโหลด (STORAGE_DRIVER=local)
├── sitemap.ts  robots.ts
```

กฎ routing:
- **12 หมวดหมู่** อยู่ใน `src/lib/constants/categories.ts` ไฟล์เดียว — ห้าม hard-code slug ที่อื่น; seed, `generateStaticParams` และ nav อ่านจากไฟล์นี้
- segment แบบ static (`all-latest`, `reviews`, `promotion`, `coupon`, `mall`, `tags`, `products`, `search`) ห้ามใช้เป็น category slug (`RESERVED_SHOPPING_SEGMENTS`)
- URL บทความคือ `/shopping/{category.slug}/{article.id}` ถ้า slug ใน URL ไม่ตรงกับหมวดจริงของบทความ ให้ `permanentRedirect` ไป URL ที่ถูก
- สร้าง path ด้วย helper ใน `src/lib/seo.ts` (`articlePath`, `tagPath`, `goPath`) ห้ามประกอบ string เอง
- ลิงก์ affiliate ทุกจุดต้องผ่าน `goPath(productId, articleId?, offerId?)` → `/go/...` และมี `rel="sponsored nofollow noopener"` ห้ามลิงก์ไป `affiliateUrl` ตรง ๆ
- ราคา/ร้านของสินค้าอยู่ใน `ProductOffer` — `Product.price` ฯลฯ เป็นค่าสรุปที่คำนวณด้วย `recomputeProductSummary()` ห้ามเขียนตรง
- ยอดขายจริง (`AffiliateConversion`) เข้าระบบผ่าน `ingestConversions()` (`src/lib/conversions/ingest.ts`) ที่เดียว — ทั้ง CSV และ webhook; Sub-ID สร้าง/ถอดด้วย `buildSubId`/`parseSubId`/`appendAffiliateSubId` (`src/lib/conversions/sub-id.ts`) ห้ามประกอบเอง
- Multi-Partner: `Product.ownerId`/`Brand.ownerId` (เจ้าของ) ≠ `authorId` (ผู้สร้าง) — สินค้าใหม่ใช้ `resolveProductOwnerId()` (`src/lib/owners.ts`); ออเดอร์คัดลอก owner ของสินค้า ณ ตอนเกิดออเดอร์

## สองระบบผู้ใช้ — ห้ามปนกัน

| | ทีมงาน (CMS) | ลูกค้า (หน้าร้าน) |
|---|---|---|
| ตาราง | `User` (role ADMIN/EDITOR/WRITER) | `Customer` |
| Auth | `src/lib/auth.ts` (`requireRole`) — JWE เอง | `src/lib/customer-auth.ts` (Auth.js v5, `getCurrentCustomer`) |
| Cookie / Secret | `admin_session` / `SESSION_SECRET` | `customer.*` / `AUTH_SECRET` |
| รหัสผ่าน | scrypt (`src/lib/password.ts`) | bcryptjs |
| Route | `/admin/**`, `/api/admin/**` (ผ่าน `proxy.ts`) | `/shopping/account/**`, `/api/auth/**`, `/api/customer/**` |

- หน้าร้านที่ cache อยู่ **ห้าม** อ่าน session ฝั่ง server — ใช้ client component + `useSession()` (ดู skill `seo-storefront`)
- Server Action ของลูกค้า (`src/actions/customer.actions.ts`) เรียก `getCurrentCustomer()` บรรทัดแรก และคืน `ActionResult` (ไม่ redirect)

## Coding Standards

- **Server Components เป็นค่าเริ่มต้น** ใส่ `'use client'` เฉพาะ component ที่ต้องใช้ state, effect, event handler หรือ browser API และทำให้ client component เล็กที่สุด (leaf)
- **อ่านข้อมูล** ผ่านฟังก์ชันใน `src/lib/queries/*` (มี `import "server-only"`) ห้ามเรียก `prisma` ใน component โดยตรง
  - query ที่หลายหน้าใช้ร่วมกันและเปลี่ยนไม่บ่อย ห่อด้วย `cachedQuery(fn, key, { tags, revalidate })` (`src/lib/data-cache.ts`) และให้ helper ใน `src/lib/revalidate.ts` เรียก `invalidateTags()` ของ tag นั้น — ห้าม cache query ที่ key มาจากข้อความอิสระของผู้ใช้ (คำค้นหา) หรือข้อมูลรายบุคคล
  - หน้า list ห้าม select `content` / `description` ยาว ๆ; ข้อมูลลูกค้า/ทีมงานที่ส่งออกจาก server ห้ามมี `passwordHash`, `googleId`; `rawPayload` ของ conversion ใช้เฉพาะใน server
- **Route Handler:** ห้ามสร้าง URL จาก `request.url` (standalone server เห็น host เป็น `0.0.0.0`) — ใช้ `absoluteUrl()` จาก `src/lib/seo.ts`; route ที่รับ POST จาก browser พร้อม cookie ต้องตรวจ `isSameOriginRequest()` (`src/lib/request-origin.ts`)
- **URL จากผู้ใช้/DB** ที่จะใส่ใน `href`/redirect: ใช้ `isHttpUrl()` หรือ `isSafeInternalPath()` (`src/lib/validations/common.ts`) — ห้ามเขียน regex เอง
- **เขียนข้อมูล** ผ่าน Server Actions ใน `src/actions/*.actions.ts` เท่านั้น ทุก action ต้อง:
  1. ตรวจสิทธิ์ก่อนด้วย `requireRole(CAN.xxx)` (`src/lib/auth.ts` + `src/lib/permissions.ts`) — ไม่มีข้อยกเว้น รวมถึง action ที่แค่อ่านข้อมูล; การเขียนข้อมูล Article/Product ต้องตั้ง `updatedById`
  2. validate input ด้วย zod schema จาก `src/lib/validations/*`
  3. คืนค่าเป็น `ActionResult<T>` (`src/types/action-result.ts`) ไม่ throw ไปถึง client
  4. เรียก helper ใน `src/lib/revalidate.ts` เพื่อ revalidate หน้าที่ได้รับผลกระทบ
- **ห้ามใช้ `any`** ให้ใช้ `unknown` แล้ว narrow, หรือใช้ type จาก Prisma (`Prisma.ArticleGetPayload<...>`)
- ห้ามใช้ `@ts-ignore`; ถ้าจำเป็นจริงให้ใช้ `@ts-expect-error` พร้อมเหตุผล
- เงินเป็น `Decimal` ใน DB — แปลงเป็น string/number ที่ขอบเขต query ก่อนส่งให้ client component
- รูปภาพใช้ `next/image` เสมอ (`alt` ภาษาไทยที่สื่อความหมาย); โดเมนรูปภายนอกเพิ่มที่ `src/lib/image-hosts.ts` เท่านั้น; รูปที่ทีมงานใส่ต้องผ่าน `ImageUploader` → `/api/admin/upload` (ห้ามเขียนไฟล์ลง `public/` ตอน runtime)
- สิทธิ์ใน UI (ซ่อนปุ่ม) ใช้ `can()` จาก `src/lib/permissions.ts` — แต่ต้องตรวจซ้ำฝั่ง server เสมอ
- ข้อความที่ผู้ใช้เห็นเป็นภาษาไทย; ชื่อตัวแปร/ฟังก์ชัน/คอมเมนต์โค้ดเป็นภาษาอังกฤษหรือไทยก็ได้ แต่ให้สม่ำเสมอในไฟล์

## Skills

ก่อนทำงานในแต่ละส่วน ให้โหลด skill ที่ตรงบริบท:
- `prisma-db` — schema, migration, seed, query, index
- `seo-storefront` — หน้า `/shopping/**`, metadata, JSON-LD, sitemap, รูปภาพ
- `cms-affiliate` — หน้า `/admin/**`, Tiptap editor, server actions, `/go/[productId]`

## Workflow & Verification

1. เริ่มงาน: อ่าน `PROGRESS.md` เพื่อดูว่าอยู่ Phase ไหน
2. ทำงานทีละ task เล็ก ๆ ตาม Phase
3. **ก่อนบอกว่างานเสร็จ ต้องรันและผ่านทั้งหมด:**
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
   ถ้ามีการแก้ schema ให้รัน `npx prisma validate` และ `npx prisma generate` ด้วย
   ถ้ารันไม่ผ่านหรือรันไม่ได้ (เช่นยังไม่มี DB) ให้รายงานตามจริง ห้ามติ๊กว่าเสร็จ
4. จบงานแต่ละ task/Phase: อัปเดต `PROGRESS.md` — ติ๊ก `[x]` เฉพาะสิ่งที่ตรวจสอบแล้ว, เพิ่มบรรทัดใน Changelog (วันที่ YYYY-MM-DD) และบันทึกปัญหาค้างไว้ในหัวข้อ Known Issues
5. ห้าม commit ไฟล์ `.env*` (ยกเว้น `.env.example`) และห้าม commit `src/generated/`

## Commands

```bash
npm run dev                         # dev server
npx prisma migrate dev --name <x>   # สร้าง + apply migration
npx prisma db seed                  # seed (ใช้ tsx ตาม prisma.config.ts)
npx prisma studio                   # ดูข้อมูล
npm run build && npm run start      # production (standalone — ดู README "Deploy")
bash scripts/scaffold.sh            # สร้างโครงไฟล์ที่ขาด (ไม่เขียนทับ)
```
