---
name: prisma-db
description: กฎการออกแบบและแก้ไข Prisma schema, migration, seed และ query ของ shopping-dosc-groups (PostgreSQL). ใช้เมื่อแตะ prisma/schema.prisma, prisma/seed.ts, prisma/migrations/, src/lib/prisma.ts หรือ src/lib/queries/*, เพิ่มตาราง/ฟิลด์/index, หรือแก้ปัญหา Article ID sequence.
---

# Prisma & Database

## ไฟล์ที่เกี่ยวข้อง

| ไฟล์ | หน้าที่ |
|---|---|
| `prisma/schema.prisma` | schema หลัก (ไม่มี `url` — Prisma 7) |
| `prisma.config.ts` | `DATABASE_URL`, path ของ migrations, คำสั่ง seed |
| `prisma/seed.ts` | seed 12 หมวด + แท็กยอดนิยม + ตั้ง sequence ของ Article |
| `prisma/sql/article_id_start_1000000.sql` | SQL ที่ต้องต่อท้าย migration แรก |
| `src/lib/prisma.ts` | singleton client (ใช้ไฟล์นี้ที่เดียว) |
| `src/lib/constants/categories.ts` | รายการ 12 หมวดหมู่ (single source of truth) |

## Models และหน้าที่

- **Category** — 12 หมวดหลัก; `slug` unique, `sortOrder` ใช้เรียง nav
- **Brand** — แบรนด์ใน Mall; `isFeatured` = "แบรนด์ดัง" บนหน้าแรก
- **Article** — `id Int @default(autoincrement())` เริ่มที่ **1000000**; `content` เป็น `Json` (Tiptap JSON, ดู `src/types/article-content.ts`); `type` = `REVIEW | PROMOTION | GUIDE`
- **Tag / ArticleTag** — many-to-many แบบ explicit (composite PK + index ที่ `tagId`); `slug` เป็นภาษาไทยได้
- **Product** — คลังสินค้า affiliate กลาง; `clickCount` เป็นตัวนับสะสม; `price`/`originalPrice`/`affiliateUrl`/`platform` เป็น **ค่าสรุปจาก offer ที่ถูกที่สุด** (denormalized เพื่อ index `[isActive, price]` ของ catalog) — ห้ามแก้ตรง ให้เรียก `recomputeProductSummary(tx, productId)` (`src/lib/product-offers.ts`) ทุกครั้งหลังแก้ offer ใน transaction เดียวกัน
- **ProductOffer** — ร้านค้าของสินค้า (หลายแพลตฟอร์ม): `platform`, `storeName?`, `price`, `originalPrice?`, `affiliateUrl`, `isActive`, `isBestPrice` (คำนวณ — มีได้ 1 ต่อสินค้า); แก้แบบ diff ตาม id (ห้ามลบทั้งหมดแล้วสร้างใหม่ — `ClickLog.offerId` จะหลุด)
- **ArticleProduct** — join พร้อม `sortOrder` (อันดับ 1–10), `highlight`, `note`
- **Coupon** — `@@unique([platform, code])`; หมดอายุดูจาก `expiresAt`
- **ClickLog** — `BigInt` id, append-only; เก็บ `ipHash` เท่านั้น (ห้ามเก็บ IP ดิบ — PDPA); `offerId` = ร้านที่ถูกคลิก (SetNull); id ถูกส่งไปเป็น Sub-ID ของลิงก์ร้าน
- **AffiliateConversion** — ยอดขายจริง: `@@unique([platform, externalOrderId])`, `orderAmount`/`commissionAmount` `Decimal(12,2)`, `status` = `ConversionStatus` (`PENDING | APPROVED | REJECTED`), `rawPayload` JSONB; FK `clickLogId` (BigInt)/`productId`/`articleId`/`ownerId` ทั้งหมด `SetNull` (ลบคลิก/สินค้า/บทความแล้วยอดขายยังอยู่); เขียนผ่าน `ingestConversions()` เท่านั้น
- **Multi-Partner** — `Product.ownerId`, `Brand.ownerId` → `User` (`ProductOwner`/`BrandOwner`, SetNull, มี index) ≠ `authorId`; `User.partnerShareRate Decimal(5,2) @default(0.00)`; ข้อมูลเดิมถูกผูกกับ ADMIN หลักใน migration และ `seed.ts` (`backfillOwners`) เติมให้ DB ใหม่
- **User** — ทีมงาน CMS; `email` unique (เก็บตัวพิมพ์เล็ก), `passwordHash` (scrypt — `src/lib/password.ts`), `role` = `ADMIN | EDITOR | WRITER`, `isActive`, `lastLoginAt`
- **Audit trail** — `Article` และ `Product` มี `authorId` / `updatedById` → `User` (`onDelete: SetNull`) ใช้ relation name `ArticleAuthor`/`ArticleUpdatedBy`/`ProductAuthor`/`ProductUpdatedBy`
- ห้ามลบ User ที่เคยเขียนบทความ ให้ตั้ง `isActive = false` แทน (เก็บประวัติไว้)
- **Customer** — สมาชิกฝั่งลูกค้า แยกจาก `User` (ทีมงาน) เด็ดขาด: `email` unique ตัวพิมพ์เล็ก, `passwordHash` (bcrypt, null = Google อย่างเดียว), `googleId` unique, `isSubscribed`
- **CustomerInterest** `@@id([customerId, categoryId])` — `score` บวกด้วย `{ increment }` จาก `/api/customer/sync-preferences`, `isSelected` = เลือกเองในหน้า interests
- **CustomerTagFollow** / **CustomerWishlist** — composite PK กันแถวซ้ำ; เพิ่มด้วย `createMany({ skipDuplicates: true })`; ลบ Customer → cascade ทั้งหมด

## กฎการแก้ schema

1. ตั้งชื่อ field เป็น camelCase แล้ว `@map("snake_case")`; ตั้งชื่อ model เป็น PascalCase แล้ว `@@map("plural_snake")`
2. ทุก foreign key ต้องระบุ `onDelete` ชัดเจน:
   - ลูกที่ไม่มีความหมายถ้าไม่มีแม่ → `Cascade` (ArticleTag, ArticleProduct)
   - ความสัมพันธ์แบบ optional → `SetNull` (Article.brand, Product.brand, ClickLog.article)
   - ห้ามลบแม่ถ้ายังมีลูก → `Restrict` (Article.category)
3. **Index ต้องมาจาก query จริง** — ก่อนเพิ่ม index ให้ระบุว่า query/หน้าไหนใช้ และเรียงคอลัมน์เป็น equality ก่อน แล้วตามด้วย sort (`[categoryId, published, publishedAt(sort: Desc)]`)
4. เงินใช้ `Decimal` เสมอ ห้ามใช้ `Float`
5. หลังแก้: `npx prisma validate` → `npx prisma format` → `npx prisma migrate dev --name <ชื่อที่สื่อความหมาย>` → `npx prisma generate`
6. ห้ามแก้ไฟล์ migration ที่ถูก apply ไปแล้ว ให้สร้าง migration ใหม่แทน
7. Index ที่เพิ่มจากการ audit (Phase 9, `add_audit_indexes`): `articles(updated_at DESC)` (admin list), `products(updated_at DESC)` (admin list), `affiliate_conversions(ordered_at DESC)` + `(platform, ordered_at DESC)` (`/admin/conversions`), `affiliate_conversions(click_log_id)` (FK lookup) — ตรวจด้วย `EXPLAIN` ก่อนเพิ่ม index ใหม่

## Article ID เริ่มที่ 1000000

Prisma รองรับ `@default(sequence(start: …))` เฉพาะ CockroachDB จึงต้องทำเองบน PostgreSQL:

```bash
npx prisma migrate dev --name init --create-only
cat prisma/sql/article_id_start_1000000.sql >> prisma/migrations/*_init/migration.sql
npx prisma migrate dev
```

`seed.ts` รัน `setval(pg_get_serial_sequence('"articles"','id'), GREATEST(1000000, MAX(id)+1), false)` ซ้ำอีกชั้นเผื่อลืมขั้นนี้ รันซ้ำได้ปลอดภัย
**ห้าม**ใช้ `TRUNCATE ... RESTART IDENTITY` กับ `articles` เพราะ sequence จะกลับไปเริ่มที่ 1

## Singleton Client

```ts
import { prisma } from "@/lib/prisma"; // ใช้ฝั่ง server เท่านั้น
```

- ห้าม `new PrismaClient()` ในไฟล์อื่น (ยกเว้น `prisma/seed.ts` ที่รันนอก Next)
- Prisma 7 ต้องส่ง `adapter: new PrismaPg({ connectionString })` เสมอ
- `src/lib/prisma.ts` มี `import "server-only"` ห้าม import จาก client component

## กฎการเขียน query (`src/lib/queries/*`)

- ใช้ `select` ระบุเฉพาะ field ที่หน้านั้นใช้ ไม่ดึงทั้ง row โดยเฉพาะ `content` (JSON ใหญ่) ในหน้า list
- query สาธารณะต้องกรอง `published: true, publishedAt: { lte: new Date() }` เสมอ
- แบ่งหน้าด้วย `take`/`skip` ไม่เกิน 50 ต่อหน้า; ฟีดยาวให้ใช้ cursor (`cursor: { id }`)
- query ที่ใช้หลายหน้าให้ export type ผลลัพธ์ด้วย `Prisma.ArticleGetPayload<{ select: typeof articleCardSelect }>`
- แปลง `Decimal` → `string` ก่อนคืนค่า ถ้าข้อมูลจะถูกส่งเข้า client component
- ตัวนับ (`viewCount`, `clickCount`) ใช้ `{ increment: 1 }` เสมอ ห้ามอ่าน-บวก-เขียนเอง (race condition)
- ทำงานหลายตารางที่ต้องสำเร็จพร้อมกันให้ใช้ `prisma.$transaction([...])`

## Seed

- ใช้ `upsert` ด้วย `slug` หรือ `createMany({ skipDuplicates: true })` เพื่อให้รันซ้ำได้
- บัญชี ADMIN ตั้งต้นมาจาก `ADMIN_EMAIL`/`ADMIN_PASSWORD` — seed ซ้ำไม่เขียนทับรหัสผ่าน (ยกเว้น `SEED_RESET_ADMIN_PASSWORD=true`)
- Prisma 7: `migrate dev` ไม่ generate client ให้อัตโนมัติ → รัน `npx prisma generate` ต่อทุกครั้ง
- ข้อมูลหมวดหมู่ต้อง import จาก `src/lib/constants/categories.ts` ห้ามคัดลอกรายการมาใส่
- ห้าม seed ข้อมูลสินค้า/ราคาปลอมลง production
