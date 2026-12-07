---
name: seo-storefront
description: กฎการสร้างหน้าบ้าน /shopping/** ของ shopping-dosc-groups ให้ได้ SEO สูงสุด — catalog สินค้า + เปรียบเทียบราคาหลายร้าน, ค้นหา (InstantSearch, /api/search), UI มือถือ (bottom nav, sticky buy bar), generateMetadata, canonical, JSON-LD (Article, Product, Review, ItemList, BreadcrumbList), sitemap.ts/robots.ts, URL ภาษาไทย, caching/ISR และ next/image. ใช้เมื่อสร้างหรือแก้ไฟล์ใน src/app/(public)/, src/components/(layout|home|article|product|brand|coupon|seo)/ src/components/(search|product)/, src/lib/queries/(products|search).ts หรือ src/lib/seo.ts.
---

# SEO Storefront (`/shopping/**`)

## หลักการ

1. ทุกหน้าเป็น **Server Component** และ render เนื้อหาหลักเป็น HTML ครบตั้งแต่ request แรก — ห้ามดึงเนื้อหาหลักด้วย `useEffect`
2. ทุกหน้ามี `<h1>` เดียว, breadcrumb, canonical และ metadata ที่ไม่ซ้ำกับหน้าอื่น
3. Client component ใช้เฉพาะส่วนโต้ตอบ (ปุ่มคัดลอกโค้ดคูปอง, แท็บ, carousel) และต้องเป็น leaf

## Routes

| Route | ข้อมูลหลัก | Cache |
|---|---|---|
| `/shopping` | trending (viewCount), แบรนด์ดัง (`isFeatured`), บทความแนะนำ | `revalidate = 300` |
| `/shopping/all-latest` | บทความล่าสุด + pagination (`?page=`) | `revalidate = 300` |
| `/shopping/reviews` · `/promotion` | กรอง `type` | `revalidate = 600` |
| `/shopping/coupon` | `isActive && expiresAt > now` | `revalidate = 600` |
| `/shopping/[category]` | `generateStaticParams` จาก `CATEGORIES`; slug ไม่รู้จัก → `notFound()` | `revalidate = 600` |
| `/shopping/[category]/[id]` | บทความ + ArticleProduct เรียงตาม `sortOrder` | `revalidate = 3600` + `revalidatePath` ตอนแก้ใน CMS |
| `/shopping/mall/[brand]` | brand + products + articles | `revalidate = 3600` |
| `/shopping/tags/[tag]` | `decodeURIComponent(tag)` แล้วหา `Tag.slug` | `revalidate = 3600` |
| `/shopping/products` | Catalog: กรอง `category`/`brand`/`platform`/`minPrice`/`maxPrice`, เรียง `sort` (recommended, price_asc, price_desc, popular) + `?page=` | dynamic (อ่าน searchParams) |
| `/shopping/search?q=` | ผลค้นหาสินค้า + บทความ (อย่างละ 24) | dynamic, **noindex** เสมอ |
| `/shopping/login` · `/register` | Auth.js (ลูกค้า) | dynamic, noindex |
| `/shopping/account/{profile,interests,wishlist}` | บัญชีลูกค้า (redirect ไป login พร้อม `callbackUrl` ถ้ายังไม่ login) | dynamic, noindex, `Disallow` ใน robots |

### หน้าบทความ `/shopping/[category]/[id]`

```ts
type Props = { params: Promise<{ category: string; id: string }> };
```

- ตรวจ `id` ด้วย `/^\d+$/` และต้อง `>= 1000000` ไม่งั้น `notFound()`
- บทความไม่ได้ publish หรือ `publishedAt > now` → `notFound()`
- ถ้า `params.category !== article.category.slug` ให้ `permanentRedirect(articlePath(article.category.slug, article.id))` เพื่อไม่ให้เกิด duplicate content
- นับยอดวิวด้วย `<ViewTracker>` (client) → `POST /api/views/[id]` — หน้าบทความเป็น ISR จึงนับใน server render หรือ `after()` ไม่ได้ (จะนับเฉพาะตอน revalidate)
- ใช้ `React.cache()` ห่อ query บทความ เพื่อให้ `generateMetadata` กับ page ใช้ผลลัพธ์เดียวกัน

## Catalog & Multi-offer

- สินค้า 1 ชิ้นมีหลายร้าน (`ProductOffer`) — `ProductCardData.offers` เรียงถูก → แพง, `price` = ราคาเริ่มต้น (offer แรก)
- แสดงสินค้าเฉพาะที่ `sellableProductWhere` (สินค้าเปิด + มี offer ที่เปิดอย่างน้อย 1 ร้าน)
- การ์ด: `ProductCatalogCard` (catalog/ค้นหา/แบรนด์), `ProductCard` (ในบทความ — มี `OfferList` เปรียบเทียบเมื่อ > 1 ร้าน)
- ลิงก์ไปร้าน: `goPath(productId, articleId?, offerId?)` — ไม่ระบุ offer = ร้านที่ถูกที่สุด ณ ตอนคลิก
- query string ของ catalog ต้องผ่าน `parseFilters()` (whitelist ค่า, ค่าผิดถูกตัดทิ้ง ไม่ error); ช่วงราคาเทียบ "ราคาเริ่มต้น" (`products.price` + index)
- **Faceted navigation**: หน้าที่มีตัวกรองหรือการเรียง → `noIndex: true` (ตามลิงก์ได้); เฉพาะ `/shopping/products` และ `?page=N` ที่ไม่มีตัวกรองเท่านั้นที่ index
- ฟอร์มตัวกรองเป็น GET `<form>` ธรรมดา และการเรียงเป็นลิงก์ — ใช้ได้โดยไม่ต้องมี JS; มือถือพับไว้ใน `<details>`
- `pagePath()` รองรับ basePath ที่มี query string อยู่แล้ว (`&page=`)

## Search

- `src/lib/queries/search.ts` ใช้ร่วมกันระหว่าง `GET /api/search` (อย่างละ 5) และหน้า `/shopping/search` (อย่างละ 24)
- ค้นด้วย Prisma `contains` + `mode: "insensitive"` (ILIKE) ใน ชื่อ/แบรนด์/**รายละเอียด**/SKU ของสินค้า และ ชื่อ/คำโปรย/แท็ก ของบทความ — คำค้นภาษาไทยมักอยู่ในรายละเอียด
- `normalizeSearchQuery()`: NFC + ยุบช่องว่าง + 2–100 ตัวอักษร
- `/api/search` ตอบ `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`
- `InstantSearch` (client): debounce 300ms + `AbortController`, ARIA combobox (ลูกศร/Enter/Esc), Enter โดยไม่เลือก = หน้าผลค้นหาเต็ม; ฟอร์มมี `action="/shopping/search"` จึงใช้ได้แม้ JS ยังโหลดไม่เสร็จ
- ยังไม่มีหน้ารายละเอียดสินค้า — คำแนะนำสินค้าลิงก์ไป `/shopping/search?q=…#product-<id>`

## Mobile-first

- `MobileBottomNav` (`md:hidden`, สูง 3.5rem + `env(safe-area-inset-bottom)`) — root layout ต้องมี `viewportFit: "cover"`; `(public)/layout.tsx` เว้น padding ด้านล่างเท่ากัน
- ปุ่มค้นหาในแถบล่างเปิด `SearchDialog` (native `<dialog>` เต็มจอ)
- `StickyBuyBar` ในหน้าบทความที่มีสินค้า: อยู่เหนือแถบล่าง (`bottom-[calc(3.5rem+env(safe-area-inset-bottom))]`) → หน้าบทความต้องเพิ่ม `pb-24` บนจอ < md
- แถบที่ปัดแนวนอน (หมวดหมู่, เมนูหลักมือถือ, แบรนด์, การเรียงใน catalog): `overflow-x-auto snap-x snap-mandatory overscroll-x-contain` + ลูก `snap-start`
- ปุ่มแตะบนมือถือสูง ≥ 44px (`min-h-11`)

## สมาชิกลูกค้า & Personalization (ห้ามทำให้หน้าร้านกลายเป็น dynamic)

- **ห้ามเรียก `auth()` / `getCurrentCustomer()` ใน layout หรือหน้าที่ cache อยู่** — จะทำให้ทุกหน้าเป็น dynamic
  ส่วนที่ขึ้นกับผู้ใช้ (เมนูบัญชี, หัวใจ, ปุ่มติดตาม, "แนะนำสำหรับคุณ") เป็น client component อ่าน session ผ่าน `useSession()` (`CustomerProviders` ใน `(public)/layout.tsx`)
- เรียก `auth()` ได้เฉพาะหน้าที่เป็นของผู้ใช้อยู่แล้ว: `/shopping/login`, `/shopping/register`, `/shopping/account/**` (dynamic + noindex)
- "แนะนำสำหรับคุณ": server render บทความยอดนิยม (fallback — SEO เห็น) → client สลับเป็นตามหมวดที่สนใจจาก localStorage ผ่าน `GET /api/recommendations?c=` (ผลขึ้นกับหมวด ไม่ใช่ตัวบุคคล → cache ที่ CDN ได้)
- บันทึกความสนใจ: `<TrackInterest categorySlug>` (หน้าบทความ/หมวด) และ `data-track-product` + `data-track-category` บนลิงก์ไปร้าน (event delegation ใน `usePreferenceSync`) — ลิงก์ affiliate ใหม่ต้องใส่ data attribute ทั้งสองตัว (`AffiliateButton` มี prop `categorySlug`)
- ปุ่มหัวใจ (`WishlistButton`) อยู่ใน `ProductCatalogCard` และ `ProductCard` แล้ว

## Status code และ soft-404

- **ห้ามใส่ `loading.tsx`** ใน segment ที่ page อาจเรียก `notFound()` — Suspense boundary ทำให้ response ถูกส่ง status 200 ไปก่อน กลายเป็น soft-404 (ทดสอบแล้วเกิดกับ Googlebot ด้วย)
- `generateMetadata` ต้องเรียก `notFound()` เมื่อไม่พบข้อมูล (ไม่ใช่ `return {}`)
- หน้า pagination ที่เกินจำนวนจริง → `notFound()` (ทำใน `ArticleListingPage` แล้ว)
- หน้าที่ `noIndex` ต้องไม่อยู่ใน `sitemap.ts`

## Metadata

- ใช้ `buildMetadata()` จาก `src/lib/seo.ts` เสมอ (มี canonical, OpenGraph, Twitter ครบ)
- root layout กำหนด `metadataBase: new URL(siteConfig.url)` และ `title.template: "%s | <ชื่อเว็บ>"`; `<html lang="th">`
- title ≤ 60 ตัวอักษร, description 120–160 ตัวอักษร; ใช้ `seoTitle`/`seoDescription` ก่อน ถ้าไม่มีให้ใช้ `title`/`excerpt`
- หน้า pagination `?page=2+` ให้ canonical ชี้ไปที่ตัวเองพร้อม `?page=N` (ไม่ใช่หน้าแรก)
- หน้าค้นหา/หน้าที่ไม่มีผลลัพธ์ และ tag ที่มีบทความน้อยกว่า 2 บทความ → `noIndex: true`
- รูป OG ของบทความ: ใช้ `coverImage` หรือ `opengraph-image.tsx` (1200×630)

## JSON-LD

render ด้วย `<JsonLd data={...} />` (`src/components/seo/JsonLd.tsx`) ซึ่งใช้ `<script type="application/ld+json">` และ escape `<` เป็น `<` เสมอ

| หน้า | Schema |
|---|---|
| ทุกหน้า | `BreadcrumbList` (`breadcrumbJsonLd`) |
| หน้าแรก | `WebSite` + `Organization` |
| บทความ `GUIDE` / `PROMOTION` | `Article` (`articleJsonLd`) |
| บทความที่มีสินค้า (ทุก type) | `Article` + `ItemList` ของ `Product` เรียงตาม `sortOrder` |
| บทความ `REVIEW` ที่มีคะแนนจริง (อนาคต) | `Review` + `reviewRating` + `itemReviewed: Product` — **ยังไม่ใช้** เพราะ schema ยังไม่มีฟิลด์คะแนน และ Google กำหนดให้ Review ต้องมี `reviewRating` |
| หน้าแบรนด์ | `Brand` / `Organization` + `ItemList` |
| `/shopping/products` | `ItemList` ของ `Product` |

สินค้าที่มีหลายร้าน → `offers` เป็น `AggregateOffer` (`lowPrice`, `highPrice`, `offerCount`) อัตโนมัติใน `productJsonLd()`; ร้านเดียว → `Offer`

กฎของ Product/Review (ป้องกัน Google manual action):
- `offers` ต้องมี `price`, `priceCurrency: "THB"`, `availability`, `url` (ใช้ URL ของหน้าเรา ไม่ใช่ลิงก์ affiliate)
- **ห้ามแต่ง `aggregateRating`** — ใส่ได้เฉพาะเมื่อมีข้อมูลคะแนนจริงในระบบ
- `reviewRating` ใส่ได้เมื่อบทความให้คะแนนจริง และค่าต้องตรงกับที่แสดงบนหน้า
- `author` ต้องเป็นบุคคลหรือองค์กรจริง (`authorName`)

## Data Cache (Phase 9)

- query ที่ใช้ร่วมหลายหน้า (หมวดหมู่, แบรนด์, แบรนด์ดัง, แท็กยอดนิยม, บทความแนะนำ/ยอดนิยม, `/api/recommendations`) ห่อด้วย `cachedQuery()` (`src/lib/data-cache.ts`) ผูก tag `categories`/`brands`/`tags`/`articles`/`products`
- CMS แก้ข้อมูล → helper ใน `src/lib/revalidate.ts` เรียก `invalidateTags()` หมดอายุทันที; ค่า `revalidate` ของ cache เป็นแค่เพดาน (ยอดวิว, บทความตั้งเวลา)
- `unstable_cache` เก็บเป็น JSON — `cachedQuery` แปลง ISO string กลับเป็น `Date` ให้แล้ว แต่ `Decimal`/`BigInt` ต้องแปลงเป็น string/number ก่อนคืนจาก query ที่ cache
- ห้าม cache ผลค้นหา (key = ข้อความอิสระ) และข้อมูลรายบุคคล
- Search modal (`SearchDialog`) โหลดผ่าน `next/dynamic` เมื่อเปิดเท่านั้น; ห้าม import อะไรจาก `src/components/admin/**` หรือ `@tiptap/*` ใน component หน้าบ้าน

## Sitemap & Robots

- `src/app/sitemap.ts` — static pages + categories + brands + tags ที่มีบทความ + บทความที่ publish แล้ว; `revalidate = 3600`
- เกิน ~45,000 URL ให้เปลี่ยนเป็น `generateSitemaps()` แบ่งตาม id ช่วงละ 40,000
- `robots.ts` ต้อง disallow `/admin/`, `/go/`, `/api/`
- URL ทั้งหมด (canonical, sitemap, robots, JSON-LD, OG) มาจาก `NEXT_PUBLIC_SITE_URL` ผ่าน `absoluteUrl()` — ค่านี้ถูกฝังตอน build และ `next.config.ts` ตรวจรูปแบบ (origin เท่านั้น)
- ใส่ URL ของ tag ด้วย `tagPath()` (encode ภาษาไทยให้แล้ว)

## URL ภาษาไทย

- slug หมวดหมู่/แบรนด์ใช้ภาษาอังกฤษ kebab-case; slug แท็กเป็นภาษาไทยได้
- รับค่าจาก params: `const slug = decodeURIComponent(tag)` แล้ว `.normalize("NFC")` ก่อน query
- สร้างลิงก์: ใช้ `tagPath(slug)` เสมอ ห้ามใส่ภาษาไทยดิบใน `href`
- ห้ามมีช่องว่างใน slug (แทนด้วย `-`)

## รูปภาพ

- ใช้ `next/image` ทุกจุด และกำหนดโดเมนรูปภายนอกใน `images.remotePatterns` ของ `next.config.ts`
- รูป hero/cover ที่อยู่ above-the-fold: `priority` (หรือ `fetchPriority="high"`) และ `sizes` ที่ถูกต้อง — **priority เฉพาะรูป LCP เดียวต่อหน้า** (hero, cover ของบทความ, banner แบรนด์, การ์ดใบแรกของ listing/catalog) ห้ามใส่ทุกการ์ด
- `sizes` ต้องมีเพดานตามความกว้าง container (`max-w-7xl` = 1280px) เช่น `"(max-width: 640px) 50vw, (max-width: 1280px) 25vw, 320px"` — ไม่งั้นจอใหญ่จะโหลดรูปเกินขนาด
- รูปในการ์ด: กำหนด `sizes` เช่น `"(max-width: 768px) 50vw, 25vw"` ห้ามปล่อย default `100vw`
- กำหนด `width`/`height` หรือใช้ `fill` + container ที่มี aspect-ratio เพื่อกัน CLS
- `alt` ภาษาไทยที่อธิบายภาพ (ใช้ `coverImageAlt` ถ้ามี)

## ลิงก์ Affiliate บนหน้าบ้าน

```tsx
<a href={goPath(product.id, article.id, offer.id)} rel="sponsored nofollow noopener" target="_blank">
```

- ใช้ `<AffiliateButton>` เท่านั้น และห้ามลิงก์ไป `affiliateUrl` ตรง ๆ
- แสดงคำเปิดเผย (disclosure) ว่าเว็บไซต์อาจได้รับค่าคอมมิชชันในทุกบทความที่มีลิงก์ affiliate

## Checklist ก่อนส่งงานหน้าใหม่

- [ ] มี `generateMetadata` และ canonical
- [ ] มี `<h1>` เดียว + breadcrumb + JSON-LD
- [ ] ไม่มี client fetch สำหรับเนื้อหาหลัก
- [ ] รูปทุกภาพมี `sizes` และ `alt`
- [ ] slug/id ที่ไม่ถูกต้อง → `notFound()`
- [ ] `npx tsc --noEmit && npm run lint && npm run build` ผ่าน
