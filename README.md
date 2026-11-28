# shopping-dosc-groups

เว็บไซต์ **Affiliate Content & Product Review** ภาษาไทย — บทความรีวิว จัดอันดับสินค้า โปรโมชั่น และโค้ดส่วนลด
พร้อมลิงก์ affiliate ไปยัง Shopee, Lazada, TikTok Shop และร้านค้าทางการ ออกแบบมาเพื่อ **SEO** เป็นหลัก

## สถาปัตยกรรม

ระบบเป็น **Monolith** — หน้าบ้าน, CMS หลังบ้าน และระบบนับคลิก อยู่ใน Next.js แอปเดียว ใช้ฐานข้อมูล PostgreSQL ตัวเดียว

```
ผู้อ่าน ──► /shopping/**  (Server Components + ISR) ──┐
                                                    ├──► Prisma ──► PostgreSQL
ผู้อ่านกดซื้อ ──► /go/[productId] ──► บันทึก ClickLog ──┤
                       └──► 302 ไปยังร้านค้า (affiliate)  │
                                                    │
แอดมิน ──► /admin/**  (Server Actions) ──────────────┘
```

| ส่วน | เทคโนโลยี |
|---|---|
| Framework | Next.js 16 (App Router) |
| ภาษา | TypeScript (strict) |
| UI | Tailwind CSS + shadcn/ui |
| ฐานข้อมูล | PostgreSQL + Prisma ORM 7 |
| Editor | Tiptap |

**แนวคิดหลัก**
- **สินค้าแยกจากบทความ** — สินค้าหนึ่งชิ้นอยู่ในหลายบทความได้ (`ArticleProduct`) แก้ราคาหรือลิงก์ที่เดียว ทุกบทความอัปเดตตาม
- **ลิงก์ affiliate ทุกลิงก์ผ่าน `/go/[productId]`** เพื่อนับคลิกก่อน redirect
- **ID บทความเริ่มที่ 1000000** เช่น `/shopping/electronics/1000123`
- **12 หมวดหมู่หลัก** กำหนดไว้ใน `src/lib/constants/categories.ts`

### เส้นทาง (Routes)

| URL | หน้า |
|---|---|
| `/shopping` | หน้าแรก: ฮิตติดเทรนด์, แบรนด์ดัง, บทความแนะนำ |
| `/shopping/all-latest` | บทความล่าสุดทั้งหมด |
| `/shopping/reviews` · `/promotion` · `/coupon` | รีวิว · โปรโมชั่น · คูปอง |
| `/shopping/[category]` | หมวดหมู่ เช่น `/shopping/beauty-and-personal-care` |
| `/shopping/[category]/[id]` | อ่านบทความ |
| `/shopping/mall/[brand]` | หน้าแบรนด์ |
| `/shopping/tags/[tag]` | บทความตามแท็ก (รองรับภาษาไทย) |
| `/admin/*` | ระบบหลังบ้าน (dashboard, articles, products, brands, coupons) |
| `/go/[productId]` | นับคลิกแล้ว redirect |

## โครงสร้างโฟลเดอร์

```
shopping-dosc-groups/
├── CLAUDE.md                 กฎการทำงานสำหรับ Claude Code
├── PROGRESS.md               ความคืบหน้าแต่ละ Phase
├── .claude/skills/           คู่มือเฉพาะด้าน (prisma-db, seo-storefront, cms-affiliate)
├── prisma.config.ts          ตั้งค่า Prisma (DATABASE_URL, seed)
├── prisma/
│   ├── schema.prisma         โครงสร้างฐานข้อมูล
│   ├── seed.ts               ข้อมูลตั้งต้น (12 หมวดหมู่, แท็ก)
│   ├── sql/                  SQL เสริม (ตั้ง ID บทความเริ่มที่ 1000000)
│   └── migrations/
├── scripts/scaffold.sh       สร้างโครงไฟล์ที่ยังไม่มี
└── src/
    ├── app/
    │   ├── (public)/shopping/   หน้าบ้าน
    │   ├── (admin)/admin/       หลังบ้าน
    │   ├── go/[productId]/      click tracking
    │   ├── sitemap.ts · robots.ts
    ├── components/           UI แยกตามโดเมน (article, product, brand, coupon, admin, ui ...)
    ├── actions/              Server Actions (สร้าง/แก้/ลบข้อมูล)
    ├── lib/
    │   ├── prisma.ts         Prisma client (singleton)
    │   ├── seo.ts            metadata, JSON-LD, helper สร้าง URL
    │   ├── queries/          ฟังก์ชันอ่านข้อมูล
    │   ├── validations/      zod schema
    │   └── constants/        ค่าคงที่ (หมวดหมู่)
    ├── types/
    └── generated/prisma/     Prisma client ที่ generate อัตโนมัติ (ไม่ commit)
```

## การติดตั้งและรันโปรเจกต์

### สิ่งที่ต้องมี

- Node.js 20.19+ (แนะนำ 22 LTS)
- PostgreSQL 15+ (ติดตั้งในเครื่อง หรือรันด้วย Docker)

```bash
# ตัวเลือก: รัน PostgreSQL ด้วย Docker
docker run -d --name shopping-db -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=shopping_dosc postgres:17
```

### 1. ติดตั้ง dependencies

```bash
npm install
```

> ถ้าติดตั้ง Prisma เอง ให้ระบุเวอร์ชัน `prisma@7` และ `@prisma/client@7` เสมอ เพราะ `latest` บน npm ตอนนี้ชี้ไปที่ Prisma 8 RC

### 2. ตั้งค่า `.env`

```bash
cp .env.example .env
```

| ตัวแปร | คำอธิบาย |
|---|---|
| `DATABASE_URL` | เช่น `postgresql://postgres:postgres@localhost:5432/shopping_dosc?schema=public` |
| `NEXT_PUBLIC_SITE_URL` | URL ของเว็บ (ใช้ทำ canonical และ sitemap) เช่น `http://localhost:3000` |
| `CLICK_IP_SALT` | ค่าสุ่มสำหรับ hash IP ใน ClickLog — สร้างด้วย `openssl rand -hex 32` |
| `ADMIN_PASSWORD` | รหัสผ่านเข้าหลังบ้าน (อย่างน้อย 12 ตัวอักษร) |
| `SESSION_SECRET` | secret สำหรับเซ็น session cookie (อย่างน้อย 32 ตัว) — สร้างด้วย `openssl rand -base64 48` |

### 3. สร้างฐานข้อมูล

ครั้งแรก ต้องเพิ่ม SQL ที่ทำให้ ID บทความเริ่มที่ 1000000 เข้าไปใน migration แรกก่อน:

```bash
npx prisma migrate dev --name init --create-only
cat prisma/sql/article_id_start_1000000.sql >> prisma/migrations/*_init/migration.sql
npx prisma migrate dev
```

ครั้งต่อ ๆ ไป (หลังแก้ `schema.prisma`):

```bash
npx prisma migrate dev --name <ชื่อการเปลี่ยนแปลง>
```

### 4. ใส่ข้อมูลตั้งต้น

```bash
npx prisma db seed
```

คำสั่งนี้สร้าง 12 หมวดหมู่และแท็กยอดนิยม และตรวจว่า ID บทความเริ่มที่ 1000000 รันซ้ำได้ไม่เกิดข้อมูลซ้ำ

### 5. รันโปรเจกต์

```bash
npm run dev
```

เปิด http://localhost:3000/shopping (หน้าบ้าน) และ http://localhost:3000/admin (หลังบ้าน)

## การใช้งานระบบหลังบ้าน (/admin)

1. ตั้ง `ADMIN_PASSWORD` และ `SESSION_SECRET` ใน `.env` แล้วรีสตาร์ต server
2. เปิด `/admin` → ระบบจะพาไปหน้า `/admin/login` → ใส่รหัสผ่าน
3. เมนูหลังบ้าน

| เมนู | ทำอะไรได้ |
|---|---|
| แดชบอร์ด | จำนวนบทความ, ยอดวิวรวม, คลิก Affiliate (รวม / 7 วัน), Top 5 สินค้า, Top 5 บทความ, คูปองใกล้หมดอายุ |
| บทความ | ค้นหา/กรอง, เผยแพร่/ซ่อน, ปักหมุดฮิตติดเทรนด์, ลบ, เขียน/แก้ไขด้วย Tiptap |
| สินค้า | คลังสินค้า Affiliate — แก้ราคา/ลิงก์ครั้งเดียว ทุกบทความอัปเดตตาม, ปิดใช้งาน, ทดสอบลิงก์ `/go` |
| แบรนด์ | แบรนด์ใน Mall, ตั้งเป็น "แบรนด์ดัง" บนหน้าแรก |
| คูปอง | โค้ดส่วนลด, วันเริ่ม/หมดอายุ (เวลาไทย) |

**การแทรกสินค้าในบทความ:** กดปุ่ม "แทรกการ์ดสินค้า Affiliate" ใน editor → ค้นหาสินค้า → คลิกเพื่อวาง
ลำดับการ์ดในเนื้อหา = อันดับที่แสดงบนหน้าเว็บ (ลากการ์ดเพื่อสลับอันดับ) และกรอก "จุดเด่น" ของแต่ละสินค้าได้ที่แผง "สินค้าในบทความ"

**รูปภาพ:** ใช้ได้เฉพาะ URL จากโดเมนที่อนุญาตใน `src/lib/image-hosts.ts` หรือไฟล์ใน `public/` (path ขึ้นต้นด้วย `/`)

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm run dev` | รัน development server |
| `npm run build` | build สำหรับ production |
| `npm run lint` | ตรวจ lint |
| `npx tsc --noEmit` | ตรวจ type |
| `npx prisma studio` | เปิด GUI ดูและแก้ข้อมูล |
| `npx prisma generate` | generate Prisma client ใหม่ |
| `npx prisma migrate reset` | ล้างฐานข้อมูลแล้วรัน migration + seed ใหม่ (**ห้ามใช้กับ production**) |

## กฎการพัฒนา

รายละเอียดอยู่ใน [CLAUDE.md](CLAUDE.md) โดยสรุป:
- ใช้ Server Components เป็นหลัก และใส่ `'use client'` เฉพาะส่วนที่โต้ตอบได้
- แก้ข้อมูลผ่าน Server Actions ใน `src/actions/` เท่านั้น
- ห้ามใช้ `any`
- ก่อนส่งงาน ต้องผ่าน `npx tsc --noEmit`, `npm run lint` และ `npm run build`
- อัปเดต [PROGRESS.md](PROGRESS.md) ทุกครั้งที่จบงาน
