import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { CATEGORIES } from "../src/lib/constants/categories";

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

async function main(): Promise<void> {
  await seedCategories();
  await seedTags();
  await ensureArticleIdSequence();
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
