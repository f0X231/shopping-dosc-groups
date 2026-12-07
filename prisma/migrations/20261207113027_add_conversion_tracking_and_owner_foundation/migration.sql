-- CreateEnum
CREATE TYPE "ConversionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "owner_id" INTEGER;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "owner_id" INTEGER;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "partner_share_rate" DECIMAL(5,2) NOT NULL DEFAULT 0.00;

-- CreateTable
CREATE TABLE "affiliate_conversions" (
    "id" SERIAL NOT NULL,
    "external_order_id" VARCHAR(128) NOT NULL,
    "platform" "Platform" NOT NULL,
    "order_amount" DECIMAL(12,2) NOT NULL,
    "commission_amount" DECIMAL(12,2) NOT NULL,
    "status" "ConversionStatus" NOT NULL DEFAULT 'PENDING',
    "ordered_at" TIMESTAMP(3) NOT NULL,
    "settled_at" TIMESTAMP(3),
    "raw_payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "click_log_id" BIGINT,
    "product_id" INTEGER,
    "article_id" INTEGER,
    "owner_id" INTEGER,

    CONSTRAINT "affiliate_conversions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "affiliate_conversions_status_ordered_at_idx" ON "affiliate_conversions"("status", "ordered_at" DESC);

-- CreateIndex
CREATE INDEX "affiliate_conversions_article_id_idx" ON "affiliate_conversions"("article_id");

-- CreateIndex
CREATE INDEX "affiliate_conversions_product_id_idx" ON "affiliate_conversions"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "affiliate_conversions_platform_external_order_id_key" ON "affiliate_conversions"("platform", "external_order_id");

-- CreateIndex
CREATE INDEX "brands_owner_id_idx" ON "brands"("owner_id");

-- CreateIndex
CREATE INDEX "products_owner_id_idx" ON "products"("owner_id");

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_conversions" ADD CONSTRAINT "affiliate_conversions_click_log_id_fkey" FOREIGN KEY ("click_log_id") REFERENCES "click_logs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_conversions" ADD CONSTRAINT "affiliate_conversions_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_conversions" ADD CONSTRAINT "affiliate_conversions_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "affiliate_conversions" ADD CONSTRAINT "affiliate_conversions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Data migration: ผูกสินค้า/แบรนด์เดิมเข้ากับ ADMIN หลัก (ADMIN ที่เปิดใช้งานและถูกสร้างก่อนสุด)
-- ไม่มี ADMIN ในระบบ (เช่น DB ใหม่ที่ยังไม่ seed) → owner_id คงเป็น NULL และ seed จะเติมให้ภายหลัง
UPDATE "products" SET "owner_id" = (
  SELECT "id" FROM "users" WHERE "role" = 'ADMIN' ORDER BY "is_active" DESC, "id" ASC LIMIT 1
) WHERE "owner_id" IS NULL;

UPDATE "brands" SET "owner_id" = (
  SELECT "id" FROM "users" WHERE "role" = 'ADMIN' ORDER BY "is_active" DESC, "id" ASC LIMIT 1
) WHERE "owner_id" IS NULL;
