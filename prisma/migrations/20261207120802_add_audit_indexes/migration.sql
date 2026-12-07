-- CreateIndex
CREATE INDEX "affiliate_conversions_ordered_at_idx" ON "affiliate_conversions"("ordered_at" DESC);

-- CreateIndex
CREATE INDEX "affiliate_conversions_platform_ordered_at_idx" ON "affiliate_conversions"("platform", "ordered_at" DESC);

-- CreateIndex
CREATE INDEX "affiliate_conversions_click_log_id_idx" ON "affiliate_conversions"("click_log_id");

-- CreateIndex
CREATE INDEX "articles_updated_at_idx" ON "articles"("updated_at" DESC);

-- CreateIndex
CREATE INDEX "products_updated_at_idx" ON "products"("updated_at" DESC);
