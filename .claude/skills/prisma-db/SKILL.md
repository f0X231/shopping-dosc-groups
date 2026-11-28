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
- **Product** — คลังสินค้า affiliate กลาง; ราคาเป็น `Decimal(12,2)`; `@@unique([platform, sku])`; `clickCount` เป็นตัวนับสะสม
- **ArticleProduct** — join พร้อม `sortOrder` (อันดับ 1–10), `highlight`, `note`
- **Coupon** — `@@unique([platform, code])`; หมดอายุดูจาก `expiresAt`
- **ClickLog** — `BigInt` id, append-only; เก็บ `ipHash` เท่านั้น (ห้ามเก็บ IP ดิบ — PDPA)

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
- ข้อมูลหมวดหมู่ต้อง import จาก `src/lib/constants/categories.ts` ห้ามคัดลอกรายการมาใส่
- ห้าม seed ข้อมูลสินค้า/ราคาปลอมลง production
