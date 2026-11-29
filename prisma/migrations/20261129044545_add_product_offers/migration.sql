-- AlterTable
ALTER TABLE "click_logs" ADD COLUMN     "offer_id" INTEGER;

-- CreateTable
CREATE TABLE "product_offers" (
    "id" SERIAL NOT NULL,
    "platform" "Platform" NOT NULL,
    "store_name" VARCHAR(120),
    "price" DECIMAL(12,2) NOT NULL,
    "original_price" DECIMAL(12,2),
    "affiliate_url" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_best_price" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "product_id" INTEGER NOT NULL,

    CONSTRAINT "product_offers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_offers_product_id_is_active_price_idx" ON "product_offers"("product_id", "is_active", "price");

-- CreateIndex
CREATE INDEX "product_offers_platform_is_active_idx" ON "product_offers"("platform", "is_active");

-- CreateIndex
CREATE INDEX "click_logs_offer_id_idx" ON "click_logs"("offer_id");

-- CreateIndex
CREATE INDEX "products_is_active_price_idx" ON "products"("is_active", "price");

-- AddForeignKey
ALTER TABLE "product_offers" ADD CONSTRAINT "product_offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "click_logs" ADD CONSTRAINT "click_logs_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "product_offers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- -----------------------------------------------------------------------------
-- Data migration: ราคา/ลิงก์เดิมใน products → offer ตั้งต้น 1 รายการต่อสินค้า
-- (products.price/original_price/affiliate_url/platform ยังคงอยู่ในฐานะ "สรุปจาก offer ที่ถูกที่สุด")
-- -----------------------------------------------------------------------------
INSERT INTO "product_offers" ("product_id", "platform", "price", "original_price", "affiliate_url", "is_active", "is_best_price", "created_at", "updated_at")
SELECT p."id", p."platform", p."price", p."original_price", p."affiliate_url", true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "products" p
WHERE NOT EXISTS (SELECT 1 FROM "product_offers" o WHERE o."product_id" = p."id");
