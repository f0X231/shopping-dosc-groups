-- CreateEnum
CREATE TYPE "ArticleType" AS ENUM ('REVIEW', 'PROMOTION', 'GUIDE');

-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('SHOPEE', 'LAZADA', 'TIKTOK_SHOP', 'AMAZON', 'OFFICIAL_STORE', 'OTHER');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'FIXED_AMOUNT', 'FREE_SHIPPING');

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "seo_title" VARCHAR(160),
    "seo_description" VARCHAR(320),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "logo_url" TEXT,
    "banner_url" TEXT,
    "description" TEXT,
    "website_url" TEXT,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "excerpt" VARCHAR(500),
    "content" JSONB NOT NULL,
    "cover_image" TEXT,
    "cover_image_alt" VARCHAR(255),
    "type" "ArticleType" NOT NULL DEFAULT 'REVIEW',
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "view_count" INTEGER NOT NULL DEFAULT 0,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "seo_title" VARCHAR(160),
    "seo_description" VARCHAR(320),
    "author_name" VARCHAR(120),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "category_id" INTEGER NOT NULL,
    "brand_id" INTEGER,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(150) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_tags" (
    "article_id" INTEGER NOT NULL,
    "tag_id" INTEGER NOT NULL,

    CONSTRAINT "article_tags_pkey" PRIMARY KEY ("article_id","tag_id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "price" DECIMAL(12,2) NOT NULL,
    "original_price" DECIMAL(12,2),
    "currency" CHAR(3) NOT NULL DEFAULT 'THB',
    "affiliate_url" TEXT NOT NULL,
    "platform" "Platform" NOT NULL DEFAULT 'OTHER',
    "sku" VARCHAR(120),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "click_count" INTEGER NOT NULL DEFAULT 0,
    "price_updated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "brand_id" INTEGER,
    "category_id" INTEGER,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "article_products" (
    "article_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "highlight" VARCHAR(255),
    "note" TEXT,

    CONSTRAINT "article_products_pkey" PRIMARY KEY ("article_id","product_id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "discount_type" "DiscountType" NOT NULL DEFAULT 'PERCENT',
    "discount_value" DECIMAL(12,2),
    "min_spend" DECIMAL(12,2),
    "max_discount" DECIMAL(12,2),
    "platform" "Platform" NOT NULL DEFAULT 'OTHER',
    "url" TEXT,
    "starts_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "brand_id" INTEGER,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "click_logs" (
    "id" BIGSERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_hash" CHAR(64),
    "user_agent" VARCHAR(512),
    "referer" VARCHAR(1024),
    "country" CHAR(2),
    "product_id" INTEGER NOT NULL,
    "article_id" INTEGER,

    CONSTRAINT "click_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_sort_order_idx" ON "categories"("sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE INDEX "brands_is_featured_sort_order_idx" ON "brands"("is_featured", "sort_order");

-- CreateIndex
CREATE INDEX "articles_published_published_at_idx" ON "articles"("published", "published_at" DESC);

-- CreateIndex
CREATE INDEX "articles_category_id_published_published_at_idx" ON "articles"("category_id", "published", "published_at" DESC);

-- CreateIndex
CREATE INDEX "articles_type_published_published_at_idx" ON "articles"("type", "published", "published_at" DESC);

-- CreateIndex
CREATE INDEX "articles_is_featured_published_published_at_idx" ON "articles"("is_featured", "published", "published_at" DESC);

-- CreateIndex
CREATE INDEX "articles_published_view_count_idx" ON "articles"("published", "view_count" DESC);

-- CreateIndex
CREATE INDEX "articles_brand_id_published_published_at_idx" ON "articles"("brand_id", "published", "published_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");

-- CreateIndex
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

-- CreateIndex
CREATE INDEX "article_tags_tag_id_idx" ON "article_tags"("tag_id");

-- CreateIndex
CREATE INDEX "products_brand_id_is_active_idx" ON "products"("brand_id", "is_active");

-- CreateIndex
CREATE INDEX "products_category_id_is_active_idx" ON "products"("category_id", "is_active");

-- CreateIndex
CREATE INDEX "products_is_active_click_count_idx" ON "products"("is_active", "click_count" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "products_platform_sku_key" ON "products"("platform", "sku");

-- CreateIndex
CREATE INDEX "article_products_article_id_sort_order_idx" ON "article_products"("article_id", "sort_order");

-- CreateIndex
CREATE INDEX "article_products_product_id_idx" ON "article_products"("product_id");

-- CreateIndex
CREATE INDEX "coupons_is_active_expires_at_idx" ON "coupons"("is_active", "expires_at");

-- CreateIndex
CREATE INDEX "coupons_brand_id_is_active_expires_at_idx" ON "coupons"("brand_id", "is_active", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "coupons_platform_code_key" ON "coupons"("platform", "code");

-- CreateIndex
CREATE INDEX "click_logs_product_id_created_at_idx" ON "click_logs"("product_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "click_logs_article_id_created_at_idx" ON "click_logs"("article_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "click_logs_created_at_idx" ON "click_logs"("created_at" DESC);

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "articles" ADD CONSTRAINT "articles_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_tags" ADD CONSTRAINT "article_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_products" ADD CONSTRAINT "article_products_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "article_products" ADD CONSTRAINT "article_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coupons" ADD CONSTRAINT "coupons_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "click_logs" ADD CONSTRAINT "click_logs_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "click_logs" ADD CONSTRAINT "click_logs_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
-- -----------------------------------------------------------------------------
-- ตั้งค่าให้ Article.id เริ่มที่ 1000000
--
-- Prisma ไม่รองรับ @default(sequence(start: ...)) บน PostgreSQL (มีแค่ CockroachDB)
-- จึงต้องเพิ่ม SQL นี้ต่อท้าย migration แรกด้วยมือ:
--
--   1) npx prisma migrate dev --name init --create-only
--   2) คัดลอกคำสั่งด้านล่างไปต่อท้าย prisma/migrations/<timestamp>_init/migration.sql
--   3) npx prisma migrate dev
--
-- ใช้ pg_get_serial_sequence เพื่อไม่ต้องเดาชื่อ sequence
-- GREATEST(...) ทำให้รันซ้ำได้อย่างปลอดภัย แม้จะมีข้อมูลอยู่แล้ว
-- -----------------------------------------------------------------------------

SELECT setval(
  pg_get_serial_sequence('"articles"', 'id'),
  GREATEST(1000000, COALESCE((SELECT MAX("id") FROM "articles"), 0) + 1),
  false
);
