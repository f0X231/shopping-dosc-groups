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
- **เปรียบเทียบราคาหลายร้าน** — สินค้าหนึ่งชิ้นมีได้หลายร้าน (`ProductOffer`: Shopee, Lazada, TikTok Shop, ร้านทางการ ฯลฯ) ระบบหา "ราคาเริ่มต้น" (ร้านที่ถูกที่สุด) ให้อัตโนมัติ
- **ค้นหาแบบทันใจ** — พิมพ์แล้วเห็นสินค้าและบทความทันที (ช่องค้นหาบน Navbar / ปุ่มค้นหาในแถบเมนูล่างบนมือถือ)
- **สมาชิกลูกค้า** (Auth.js v5) — สมัครด้วยอีเมล หรือ Google, บันทึกสินค้า (หัวใจ), ติดตามแท็ก, เลือกหมวดที่สนใจ แยกจากบัญชีทีมงานหลังบ้านโดยสิ้นเชิง
- **แนะนำสำหรับคุณ** — เรียนรู้หมวดที่ผู้อ่านสนใจจากการอ่าน/คลิก (เก็บในเครื่องก่อน แล้วซิงก์ขึ้นบัญชีทุก 60 วินาที) ผู้ใช้ใหม่เห็นบทความยอดนิยมแทน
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
| `/shopping/products` | รวมสินค้า: กรองหมวด/แบรนด์/แพลตฟอร์ม/ช่วงราคา, เรียงตามแนะนำ/ราคา/ยอดนิยม |
| `/shopping/search?q=` | ผลการค้นหาสินค้าและบทความ |
| `/shopping/login` · `/shopping/register` | เข้าสู่ระบบ / สมัครสมาชิก (ลูกค้า) |
| `/shopping/account/profile` · `/interests` · `/wishlist` | บัญชีลูกค้า: โปรไฟล์ + รับข่าวสาร, ความสนใจ + แท็กที่ติดตาม, สินค้าที่บันทึก |
| `/admin/*` | ระบบหลังบ้าน (dashboard, articles, products, conversions, brands, coupons) |
| `/go/[productId]` | บันทึกคลิกแล้ว redirect ไปร้าน พร้อมแนบ Sub-ID `c{คลิก}-a{บทความ}` |
| `POST /api/webhooks/conversion` | รับยอดขายแบบ real-time (ต้องมี header `x-webhook-secret`) |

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
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | บัญชีผู้ดูแลระบบตั้งต้นที่ seed จะสร้าง (รหัสผ่าน ≥ 10 ตัวอักษร) |
| `SESSION_SECRET` | secret สำหรับเข้ารหัส session cookie (≥ 32 ตัว) — สร้างด้วย `openssl rand -base64 48` |
| `AUTH_SECRET` | secret ของระบบสมาชิกลูกค้า (Auth.js) — คนละค่ากับ `SESSION_SECRET`; สร้างด้วย `npx auth secret` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | (ไม่บังคับ) เปิดปุ่ม "ดำเนินการต่อด้วย Google" — redirect URI: `<เว็บ>/api/auth/callback/google` |
| `STORAGE_DRIVER` | ที่เก็บรูปที่อัปโหลด: `local` (ค่าเริ่มต้น) หรือ `s3` (Supabase Storage / R2 / S3 — จำเป็นบน Vercel) |
| `UPLOAD_DIR` | โฟลเดอร์เก็บรูปเมื่อใช้ `local` (ค่าเริ่มต้น `uploads`) — บน production ต้องเป็น disk ที่ไม่หายเมื่อ deploy |
| `S3_BUCKET` | (`s3`) ชื่อ bucket — ต้องเป็น Public bucket |
| `S3_ENDPOINT` | (`s3`) S3 endpoint เช่น `https://<project-ref>.storage.supabase.co/storage/v1/s3` |
| `S3_REGION` | (`s3`) region ของโปรเจกต์ Supabase เช่น `ap-southeast-1` (R2 ใช้ `auto`) |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | (`s3`) S3 access key — ใช้ฝั่ง server เท่านั้น |
| `S3_PUBLIC_URL` | (`s3`) URL สาธารณะของ bucket เช่น `https://<project-ref>.supabase.co/storage/v1/object/public/<bucket>` — ถูกฝังตอน build |
| `CONVERSION_WEBHOOK_SECRET` | secret ของ webhook ยอดขาย (≥ 16 ตัว, ไม่ตั้ง = webhook ปิด) — สร้างด้วย `openssl rand -hex 32` |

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

คำสั่งนี้สร้าง 12 หมวดหมู่ แท็กยอดนิยม **บัญชีผู้ดูแลระบบตั้งต้น** (จาก `ADMIN_EMAIL` / `ADMIN_PASSWORD`) และข้อมูลตัวอย่าง (เฉพาะ dev) — รันซ้ำได้ไม่เกิดข้อมูลซ้ำ และไม่เขียนทับรหัสผ่านของบัญชีที่มีอยู่แล้ว
(ลืมรหัสผ่าน admin: `SEED_RESET_ADMIN_PASSWORD=true npx prisma db seed`)

### 5. รันโปรเจกต์

```bash
npm run dev
```

เปิด http://localhost:3000/shopping (หน้าบ้าน) และ http://localhost:3000/admin (หลังบ้าน)

## Deploy ขึ้น Production (Shared Host / Container)

build แบบ `output: "standalone"` — ได้ `.next/standalone/` (server.js + node_modules เฉพาะที่ใช้จริง ~70MB แทน ~865MB) ใช้ RAM น้อยกว่า `next start`

```bash
# 1. ตั้ง env ของ production (ใน .env หรือ environment ของ host) — NEXT_PUBLIC_SITE_URL ต้องเป็นโดเมนจริง "ก่อน build"
npm ci
npx prisma migrate deploy        # ห้ามใช้ migrate dev / reset บน production
npm run build                    # postbuild คัดลอก public/ และ .next/static เข้า .next/standalone ให้อัตโนมัติ
npm run start                    # = node scripts/start-standalone.mjs (PORT=3000 ค่าเริ่มต้น)
```

| เรื่อง | รายละเอียด |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | ถูกฝังตอน **build** (canonical, sitemap, robots, JSON-LD, OG, ลิงก์ fallback ของ `/go`) — เปลี่ยนโดเมน = ต้อง build ใหม่; ค่าผิดรูปแบบ (ไม่มี `https://` หรือมี path) build จะหยุดพร้อมข้อความ; เป็น `https://` → ส่ง HSTS อัตโนมัติ |
| `AUTH_URL` | ไม่ตั้ง = ใช้ `NEXT_PUBLIC_SITE_URL` (ตั้งให้โดย `start-standalone.mjs`) — จำเป็นเพราะ standalone server มองเห็น URL ของ request เป็น `http://0.0.0.0:PORT` ทำให้ callback ของ Google Login ผิดโดเมน |
| `UPLOAD_DIR` | relative path ถูกแปลงเป็น absolute จาก root ของโปรเจกต์ (standalone server `chdir` เข้า `.next/standalone` — ถ้าไม่แปลง รูปจะหายทุกครั้งที่ build) — บน container ให้ mount volume ไว้ที่โฟลเดอร์นี้ |
| `.env` | `start-standalone.mjs` โหลด `.env.production.local` → `.env.local` → `.env.production` → `.env` (ค่าใน environment จริงมาก่อนเสมอ); **Next คัดลอก `.env` เข้า `.next/standalone/` ด้วย — ห้ามเผยแพร่โฟลเดอร์นี้หรือ build image ที่เปิดสาธารณะ** |
| Reverse proxy | ส่ง `Host` หรือ `X-Forwarded-Host` เป็นโดเมนจริง (ใช้ตรวจ Origin ของการอัปโหลด/นำเข้า CSV/sync) และทำ TLS ที่ proxy |
| Cache | ISR + Data Cache อยู่ใน `.next/cache` บน disk ของเครื่อง — รันหลาย instance แต่ละตัวมี cache ของตัวเอง (ดู Known Issues ใน `PROGRESS.md`) |

### ฐานข้อมูลบน Vercel (Neon PostgreSQL)

`next build` ต้องต่อฐานข้อมูลได้ เพราะหน้าแรก, คูปอง, แบรนด์ และ sitemap ถูกสร้างเป็น HTML ตั้งแต่ตอน build (ISR เพื่อ SEO)

1. สร้างตารางใน Neon ก่อน deploy ครั้งแรก และทุกครั้งที่มี migration ใหม่ — รันจากเครื่องของคุณด้วย **Direct connection** (host ที่ไม่มี `-pooler`):

   ```bash
   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" npx prisma migrate deploy
   ```
2. Vercel → Settings → Environment Variables → ตั้ง `DATABASE_URL` เป็น **Pooled connection** (host มี `-pooler`)
   - วางเฉพาะ URL ไม่ต้องมีเครื่องหมายคำพูดหรือคำสั่ง `psql`
   - เลือก environment ให้ตรงกับที่ deploy: branch หลักใช้ **Production**, branch อื่นใช้ **Preview**
   - ถ้า Import ทั้งไฟล์ `.env` ต้องแก้ค่านี้ด้วย เพราะใน `.env` ของเครื่องเป็น `localhost`
3. Redeploy — ค่าที่แก้มีผลกับ deployment ใหม่เท่านั้น

`Can't reach database server at 127.0.0.1:5432` = build ได้รับ `DATABASE_URL` ที่เป็น `localhost` (`src/lib/prisma.ts` จะหยุดพร้อมบอกว่า environment ไหนตั้งผิด)

### เก็บรูปบน Supabase Storage (จำเป็นบน Vercel)

disk ของ Vercel ไม่ถาวร จึงใช้ `STORAGE_DRIVER=local` ไม่ได้ ให้เก็บรูปบน Supabase Storage ผ่าน S3-Compatible API แทน:

1. Supabase Dashboard → **Storage** → สร้าง bucket (เช่น `media`) และเปิด **Public bucket**
2. หน้าตั้งค่า S3 ของ Storage → เปิด **S3 protocol** คัดลอก Endpoint กับ Region แล้วสร้าง access key (secret แสดงครั้งเดียว)
3. ตั้ง Environment Variables ใน Vercel (Project → Settings):

   ```bash
   STORAGE_DRIVER="s3"
   S3_BUCKET="media"
   S3_ENDPOINT="https://<project-ref>.storage.supabase.co/storage/v1/s3"
   S3_REGION="ap-southeast-1"
   S3_ACCESS_KEY_ID="..."
   S3_SECRET_ACCESS_KEY="..."
   S3_PUBLIC_URL="https://<project-ref>.supabase.co/storage/v1/object/public/media"
   ```
4. Deploy ใหม่ แล้วลองอัปโหลดรูปใน `/admin`

ข้อควรรู้:
- **`S3_PUBLIC_URL` ถูกฝังตอน build** (โดเมนของ `next/image` และการตรวจ URL ใน CMS) — เปลี่ยนค่าแล้วต้อง redeploy; `STORAGE_DRIVER=s3` แต่ไม่ตั้งค่านี้ หรือไม่ใช่ `https` → build จะหยุดพร้อมข้อความ
- อนุญาตเฉพาะ host ใน `S3_PUBLIC_URL` ไม่ใช่ `*.supabase.co` ทั้งหมด (กันรูปจากโปรเจกต์ของคนอื่น)
- S3 access key ของ Supabase มีสิทธิ์เต็มทุก bucket และข้าม RLS — ห้าม commit และห้ามใช้ชื่อตัวแปรที่ขึ้นต้นด้วย `NEXT_PUBLIC_`
- Vercel จำกัด request body ที่ 4.5MB — รูปที่ใหญ่กว่านั้นจะถูกปฏิเสธแม้ระบบตั้งไว้ที่ 5MB
- รูปเดิมใน `uploads/` ไม่ถูกย้ายให้อัตโนมัติ (URL ในฐานข้อมูลยังเป็น `/uploads/...`)
- อัปโหลดไม่สำเร็จ (502): ดู log `[upload] storage failed` ใน Vercel — มักเกิดจาก region, key หรือชื่อ bucket ไม่ตรง

## การใช้งานระบบหลังบ้าน (/admin)

1. ตั้ง `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` ใน `.env` แล้วรัน `npx prisma db seed`
2. เปิด `/admin` → หน้า `/admin/login` → เข้าสู่ระบบด้วยอีเมลและรหัสผ่านของ admin
3. เปลี่ยนรหัสผ่านที่ **บัญชีของฉัน** (`/admin/account`) แล้วเพิ่มทีมงานที่ **ทีมงาน** (`/admin/users`)

### บทบาทของทีมงาน

| บทบาท | ทำอะไรได้ |
|---|---|
| ผู้ดูแลระบบ (ADMIN) | ทุกอย่าง รวมถึงสร้างบัญชี เปลี่ยนบทบาท และระงับการใช้งานทีมงาน |
| บรรณาธิการ (EDITOR) | ตรวจแก้และเผยแพร่/ซ่อนบทความทุกชิ้น, ปักหมุด, ลบ, จัดการสินค้า แบรนด์ คูปอง และยอดขาย |
| นักเขียน (WRITER) | เขียนและแก้ไข **ฉบับร่างของตัวเอง**, เพิ่มสินค้าใหม่, อัปโหลดรูป — เผยแพร่หรือลบไม่ได้ |

ระงับบัญชีหรือเปลี่ยนบทบาทแล้วมีผลทันที (ไม่ต้องรอให้ผู้ใช้ออกจากระบบ)

### เมนูหลังบ้าน

| เมนู | ทำอะไรได้ |
|---|---|
| แดชบอร์ด | (ADMIN/EDITOR) ยอดขายรวม GMV, คอมมิชชันอนุมัติแล้ว/รอยืนยัน, Conversion Rate, Top 5 บทความทำเงิน, Top 5 สินค้าทำรายได้ — และ (ทุกคน) จำนวนบทความ, ยอดวิว, คลิก Affiliate, Top 5 สินค้า/บทความ, คูปองใกล้หมดอายุ |
| บทความ | ค้นหา/กรอง, เผยแพร่/ซ่อน, ปักหมุดฮิตติดเทรนด์, ลบ, เขียน/แก้ไขด้วย Tiptap |
| สินค้า | คลังสินค้า Affiliate — เพิ่มได้หลายร้านต่อสินค้า (ราคา/ราคาปกติ/ลิงก์/เปิด-ปิดรายร้าน) ระบบเลือกร้านที่ถูกที่สุดเป็นราคาเริ่มต้นให้, ทุกบทความอัปเดตตาม |
| ยอดขาย | (ADMIN/EDITOR) ออเดอร์จริงจาก Marketplace — กรองสถานะ/แพลตฟอร์ม, ดูที่มา (บทความ/สินค้า/เวลาคลิก), นำเข้า CSV, อนุมัติ/ยกเลิก/ลบด้วยมือ |
| แบรนด์ | แบรนด์ใน Mall, ตั้งเป็น "แบรนด์ดัง" บนหน้าแรก |
| ทีมงาน | (ADMIN) บัญชีทีมงาน บทบาท และการระงับใช้งาน |
| บัญชีของฉัน | เปลี่ยนรหัสผ่านของตัวเอง |
| คูปอง | โค้ดส่วนลด, วันเริ่ม/หมดอายุ (เวลาไทย) |

**การแทรกสินค้าในบทความ:** กดปุ่ม "แทรกการ์ดสินค้า Affiliate" ใน editor → ค้นหาสินค้า → คลิกเพื่อวาง
ลำดับการ์ดในเนื้อหา = อันดับที่แสดงบนหน้าเว็บ (ลากการ์ดเพื่อสลับอันดับ) และกรอก "จุดเด่น" ของแต่ละสินค้าได้ที่แผง "สินค้าในบทความ"

**รูปภาพ:** แตะเพื่อเลือกรูป (มือถือเลือกจากคลังรูปหรือถ่ายใหม่ได้) หรือลากไฟล์มาวาง — JPEG/PNG/WebP/GIF/AVIF ไม่เกิน 5MB
ระบบย่อขนาด แปลงเป็น WebP และลบข้อมูล EXIF (รวมพิกัด GPS) ให้อัตโนมัติ หรือกด "ใช้ URL รูปแทน" สำหรับรูปจากโดเมนที่อนุญาตใน `src/lib/image-hosts.ts`

**บันทึกอัตโนมัติ:** ฉบับร่างถูกบันทึกทุก 30 วินาทีเมื่อมีการแก้ไข (บทความที่เผยแพร่แล้วต้องกดบันทึกเอง) และระบบจะเตือนก่อนปิดแท็บถ้ายังมีการแก้ไขที่ไม่ได้บันทึก

### ติดตามยอดขายจริง (Conversion Tracking)

1. ทุกคลิกที่ `/go/[productId]` สร้าง ClickLog แล้วแนบ Sub-ID ไปกับลิงก์ร้าน — Shopee: `sub_id`, Lazada: `aff_sub` + `aff_sub2`, อื่น ๆ: `sub_id` + `utm_content`
   ลิงก์ Affiliate ที่ใส่ในระบบต้องเป็นลิงก์ที่ Marketplace นั้น "ส่งต่อพารามิเตอร์ Sub-ID" ได้ (ดู Known Issues ใน `PROGRESS.md`)
2. **นำเข้า CSV:** เมนู **ยอดขาย** → เลือกไฟล์รายงาน Conversion (.csv UTF-8 ≤ 5MB) + แพลตฟอร์ม → **นำเข้า**
   - กด **ไฟล์ตัวอย่าง CSV (Template)** เพื่อดูรูปแบบ — ไฟล์ตัวอย่างใช้คลิกจริงล่าสุดเป็น Sub-ID จึงนำเข้าแล้วเห็นการผูกกับบทความได้ทันที (ลบออเดอร์ตัวอย่างได้ในตาราง)
   - ชื่อคอลัมน์ยืดหยุ่น (Order ID, Sub ID/Sub_id1–5/aff_sub, Order Amount/Purchase Value, Commission/Payout, Status, Order Time, Complete Time, Platform — ภาษาไทยได้)
   - นำเข้าไฟล์เดิมซ้ำได้: ออเดอร์เดิมจะถูกอัปเดตสถานะ/ยอด ไม่สร้างซ้ำ และรายงานเก่าที่ยัง "รอยืนยัน" จะไม่ย้อนสถานะออเดอร์ที่อนุมัติ/ยกเลิกแล้ว
3. **Webhook (real-time):** ตั้ง `CONVERSION_WEBHOOK_SECRET` แล้วให้ระบบต้นทาง `POST /api/webhooks/conversion`

```bash
curl -X POST https://<เว็บ>/api/webhooks/conversion \
  -H "content-type: application/json" -H "x-webhook-secret: $CONVERSION_WEBHOOK_SECRET" \
  -d '{"platform":"SHOPEE","orderId":"2512070001","subId":"c1523-a1000004","orderAmount":1290,
       "commission":77.4,"status":"completed","orderedAt":"2026-12-07 10:15:00"}'
# → {"ok":true,"created":1,"updated":0,"unchanged":0,"attributed":1,"errors":[]}
```

   รับได้ทั้งออเดอร์เดียว, array หรือ `{ "conversions": [...] }` (≤ 500 รายการ, ≤ 1MB); เวลาที่ไม่ระบุ timezone ถือเป็นเวลาไทย

**มือถือ:** เมนูหลังบ้านเปิดจากปุ่ม ☰ มุมซ้ายบน, หน้ารายการแสดงเป็นการ์ด และแถบเครื่องมือของ editor เลื่อนซ้าย-ขวาได้

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ใช้ทำอะไร |
|---|---|
| `npm run dev` | รัน development server |
| `npm run build` | build สำหรับ production (standalone + คัดลอก assets) |
| `npm run start` | รัน production server แบบ standalone (ต้อง build ก่อน) |
| `npm audit --omit=dev` | ตรวจช่องโหว่ dependency (ดูผลล่าสุดใน `PROGRESS.md`) |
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
