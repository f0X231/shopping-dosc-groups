import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { type Prisma, PrismaClient } from "../src/generated/prisma/client";
import { CATEGORIES } from "../src/lib/constants/categories";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/password";
import { recomputeProductSummary } from "../src/lib/product-offers";
import { DEMO_ARTICLES, DEMO_BRANDS, DEMO_COUPONS, DEMO_PRODUCTS } from "./demo-data";

const ARTICLE_ID_START = 1_000_000;

const POPULAR_TAGS = [
  "ครีมกันแดด",
  "เซรั่ม",
  "หูฟังไร้สาย",
  "หม้อทอดไร้น้ำมัน",
  "อาหารแมว",
  "รองเท้าวิ่ง",
  "ของขวัญ",
  "ลดราคา",
] as const;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

/** slug ภาษาไทย: ตัดช่องว่างเป็น "-" และคงตัวอักษรไทยไว้ (URL จะ encode ให้อัตโนมัติ) */
function toTagSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: requireEnv("DATABASE_URL") }),
});

async function seedCategories(): Promise<void> {
  await prisma.$transaction(
    CATEGORIES.map((category, index) =>
      prisma.category.upsert({
        where: { slug: category.slug },
        update: { name: category.name, description: category.description, sortOrder: index + 1 },
        create: {
          slug: category.slug,
          name: category.name,
          description: category.description,
          sortOrder: index + 1,
          seoTitle: `${category.name} รีวิว แนะนำ ซื้ออะไรดี`,
          seoDescription: category.description,
        },
      }),
    ),
  );
  console.log(`✔ categories: ${CATEGORIES.length}`);
}

async function seedTags(): Promise<void> {
  await prisma.tag.createMany({
    data: POPULAR_TAGS.map((name) => ({ name, slug: toTagSlug(name) })),
    skipDuplicates: true,
  });
  console.log(`✔ tags: ${POPULAR_TAGS.length}`);
}

/** Safety net: ถ้าลืมแก้ migration ก็ยังได้ ID เริ่มที่ 1000000 (idempotent) */
async function ensureArticleIdSequence(): Promise<void> {
  await prisma.$executeRaw`
    SELECT setval(
      pg_get_serial_sequence('"articles"', 'id'),
      GREATEST(${ARTICLE_ID_START}::bigint, COALESCE((SELECT MAX("id") FROM "articles"), 0) + 1),
      false
    )
  `;
  console.log(`✔ articles.id sequence >= ${ARTICLE_ID_START}`);
}

/**
 * บัญชี ADMIN ตั้งต้นจาก ADMIN_EMAIL + ADMIN_PASSWORD
 * - ยังไม่มี → สร้าง
 * - มีแล้ว → ยืนยันว่าเป็น ADMIN และเปิดใช้งาน แต่ "ไม่" เขียนทับรหัสผ่าน
 *   (ถ้าต้องการรีเซ็ต: SEED_RESET_ADMIN_PASSWORD=true npx prisma db seed)
 */
async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn("• skip admin: ตั้ง ADMIN_EMAIL และ ADMIN_PASSWORD ใน .env เพื่อสร้างบัญชีผู้ดูแลระบบ");
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`ADMIN_PASSWORD ต้องยาวอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`);
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    const reset = process.env.SEED_RESET_ADMIN_PASSWORD === "true";
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: "ADMIN", isActive: true, ...(reset ? { passwordHash: await hashPassword(password) } : {}) },
    });
    console.log(`✔ admin: ${email} (มีอยู่แล้ว${reset ? " — รีเซ็ตรหัสผ่านแล้ว" : ""})`);
    return;
  }

  await prisma.user.create({
    data: { email, name: "ผู้ดูแลระบบ", role: "ADMIN", passwordHash: await hashPassword(password) },
  });
  console.log(`✔ admin: ${email} (สร้างใหม่)`);
}

const DAY_MS = 86_400_000;

/** ข้อมูลตัวอย่าง: dev เท่านั้น หรือบังคับด้วย SEED_DEMO=true */
function shouldSeedDemo(): boolean {
  if (process.env.SEED_DEMO === "false") return false;
  return process.env.SEED_DEMO === "true" || process.env.NODE_ENV !== "production";
}

async function seedDemo(): Promise<void> {
  const categoryIds = new Map(
    (await prisma.category.findMany({ select: { id: true, slug: true } })).map((c) => [c.slug, c.id]),
  );
  const categoryId = (slug: string): number => {
    const id = categoryIds.get(slug);
    if (id === undefined) throw new Error(`Unknown category: ${slug}`);
    return id;
  };

  // --- Brands ---
  const brandIds = new Map<string, number>();
  for (const brand of DEMO_BRANDS) {
    const { id } = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name, description: brand.description, isFeatured: brand.isFeatured, sortOrder: brand.sortOrder },
      create: brand,
      select: { id: true },
    });
    brandIds.set(brand.slug, id);
  }
  const brandId = (slug: string): number => {
    const id = brandIds.get(slug);
    if (id === undefined) throw new Error(`Unknown brand: ${slug}`);
    return id;
  };

  // --- Products ---
  const productIds = new Map<string, number>();
  for (const { key, brandSlug, categorySlug, offers, ...product } of DEMO_PRODUCTS) {
    const affiliateUrl = (platform: string) =>
      `https://example.com/affiliate/${product.sku.toLowerCase()}/${platform.toLowerCase()}`;
    const best = [...offers].sort((a, b) => Number(a.price) - Number(b.price))[0];
    if (!best) throw new Error(`Demo product ${key} has no offers`);
    const data = {
      ...product,
      // ค่าสรุปตั้งต้น — recomputeProductSummary() คำนวณให้ตรงอีกครั้งด้านล่าง
      price: best.price,
      originalPrice: best.originalPrice,
      platform: best.platform,
      affiliateUrl: affiliateUrl(best.platform),
      brandId: brandId(brandSlug),
      categoryId: categoryId(categorySlug),
      priceUpdatedAt: new Date(),
    };
    // หาด้วย sku (platform ในตารางเป็นค่าสรุปที่เปลี่ยนได้ จึงไม่ใช้ unique platform+sku)
    const existing = await prisma.product.findFirst({ where: { sku: product.sku }, select: { id: true } });
    const { id } = existing
      ? await prisma.product.update({ where: { id: existing.id }, data, select: { id: true } })
      : await prisma.product.create({ data, select: { id: true } });

    await prisma.$transaction(async (tx) => {
      await tx.productOffer.deleteMany({ where: { productId: id } });
      await tx.productOffer.createMany({
        data: offers.map((o) => ({
          productId: id,
          platform: o.platform,
          storeName: o.storeName ?? null,
          price: o.price,
          originalPrice: o.originalPrice,
          affiliateUrl: affiliateUrl(o.platform),
        })),
      });
      await recomputeProductSummary(tx, id);
    });
    productIds.set(key, id);
  }
  const productId = (key: string): number => {
    const id = productIds.get(key);
    if (id === undefined) throw new Error(`Unknown product: ${key}`);
    return id;
  };

  // --- Coupons ---
  for (const { brandSlug, expiresInDays, ...coupon } of DEMO_COUPONS) {
    const data = { ...coupon, brandId: brandId(brandSlug), expiresAt: new Date(Date.now() + expiresInDays * DAY_MS) };
    await prisma.coupon.upsert({
      where: { platform_code: { platform: coupon.platform, code: coupon.code } },
      update: data,
      create: data,
    });
  }

  // --- Articles (idempotent ด้วย title) ---
  const tagIds = new Map(
    (await prisma.tag.findMany({ select: { id: true, slug: true } })).map((t) => [t.slug, t.id]),
  );

  for (const article of DEMO_ARTICLES) {
    const data = {
      title: article.title,
      excerpt: article.excerpt,
      type: article.type,
      content: article.buildContent(productId) as unknown as Prisma.InputJsonValue,
      isFeatured: article.isFeatured,
      viewCount: article.viewCount,
      published: true,
      publishedAt: new Date(Date.now() - article.publishedDaysAgo * DAY_MS),
      authorName: "ทีมบรรณาธิการ",
      categoryId: categoryId(article.categorySlug),
      brandId: article.brandSlug ? brandId(article.brandSlug) : null,
    };

    const existing = await prisma.article.findFirst({ where: { title: article.title }, select: { id: true } });
    const { id } = existing
      ? await prisma.article.update({ where: { id: existing.id }, data, select: { id: true } })
      : await prisma.article.create({ data, select: { id: true } });

    await prisma.$transaction([
      prisma.articleProduct.deleteMany({ where: { articleId: id } }),
      prisma.articleProduct.createMany({
        data: article.products.map((p, index) => ({
          articleId: id,
          productId: productId(p.key),
          sortOrder: index + 1,
          highlight: p.highlight,
        })),
      }),
      prisma.articleTag.deleteMany({ where: { articleId: id } }),
      prisma.articleTag.createMany({
        data: article.tagSlugs.flatMap((slug) => {
          const tagId = tagIds.get(slug);
          return tagId === undefined ? [] : [{ articleId: id, tagId }];
        }),
      }),
    ]);
  }

  console.log(
    `✔ demo: ${DEMO_BRANDS.length} brands, ${DEMO_PRODUCTS.length} products (${DEMO_PRODUCTS.reduce((n, p) => n + p.offers.length, 0)} offers), ${DEMO_COUPONS.length} coupons, ${DEMO_ARTICLES.length} articles`,
  );
}

/**
 * Multi-Partner: สินค้า/แบรนด์ที่ยังไม่มีเจ้าของ → ผูกกับ ADMIN หลัก (เหมือน data migration
 * ใน add_conversion_tracking_and_owner_foundation — เผื่อ DB ใหม่ที่ migrate ก่อนมี ADMIN) รันซ้ำได้
 */
async function backfillOwners(): Promise<void> {
  const mainAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: [{ isActive: "desc" }, { id: "asc" }],
    select: { id: true },
  });
  if (!mainAdmin) return;
  const [products, brands] = await Promise.all([
    prisma.product.updateMany({ where: { ownerId: null }, data: { ownerId: mainAdmin.id } }),
    prisma.brand.updateMany({ where: { ownerId: null }, data: { ownerId: mainAdmin.id } }),
  ]);
  if (products.count + brands.count > 0) {
    console.log(`✓ owner: ผูกสินค้า ${products.count} / แบรนด์ ${brands.count} รายการกับ ADMIN หลัก`);
  }
}

async function main(): Promise<void> {
  await seedCategories();
  await seedTags();
  await ensureArticleIdSequence();
  await seedAdmin();
  if (shouldSeedDemo()) await seedDemo();
  else console.log("• skip demo data (production)");
  await backfillOwners();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
