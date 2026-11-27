#!/usr/bin/env bash
# สร้างโครงสร้างโฟลเดอร์/ไฟล์ทั้งหมดของ shopping-dosc-groups
# รันจาก root ของโปรเจกต์:  bash scripts/scaffold.sh
# touch ไม่เขียนทับไฟล์ที่มีอยู่แล้ว — รันซ้ำได้ปลอดภัย
set -euo pipefail

# ---------- Directories ----------
mkdir -p \
  prisma/migrations prisma/sql \
  public/images \
  scripts \
  src/generated \
  src/types \
  "src/app/(public)/shopping/all-latest" \
  "src/app/(public)/shopping/reviews" \
  "src/app/(public)/shopping/promotion" \
  "src/app/(public)/shopping/coupon" \
  "src/app/(public)/shopping/mall/[brand]" \
  "src/app/(public)/shopping/tags/[tag]" \
  "src/app/(public)/shopping/[category]/[id]" \
  "src/app/(admin)/admin/login" \
  "src/app/(admin)/admin/dashboard" \
  "src/app/(admin)/admin/articles/new" \
  "src/app/(admin)/admin/articles/[id]/edit" \
  "src/app/(admin)/admin/products/new" \
  "src/app/(admin)/admin/products/[id]/edit" \
  "src/app/(admin)/admin/brands/new" \
  "src/app/(admin)/admin/brands/[id]/edit" \
  "src/app/(admin)/admin/coupons/new" \
  "src/app/(admin)/admin/coupons/[id]/edit" \
  "src/app/go/[productId]" \
  src/components/layout \
  src/components/home \
  src/components/article \
  src/components/product \
  src/components/brand \
  src/components/coupon \
  src/components/seo \
  src/components/ui \
  src/components/admin \
  src/lib/constants \
  src/lib/queries \
  src/lib/validations \
  src/actions

# ---------- Root config ----------
touch \
  .env.example \
  prisma.config.ts \
  prisma/schema.prisma \
  prisma/seed.ts \
  prisma/sql/article_id_start_1000000.sql \
  src/proxy.ts

# ---------- App: root ----------
touch \
  src/app/layout.tsx \
  src/app/page.tsx \
  src/app/globals.css \
  src/app/not-found.tsx \
  src/app/sitemap.ts \
  src/app/robots.ts \
  "src/app/go/[productId]/route.ts"

# ---------- App: (public) ----------
touch \
  "src/app/(public)/layout.tsx" \
  "src/app/(public)/shopping/page.tsx" \
  "src/app/(public)/shopping/loading.tsx" \
  "src/app/(public)/shopping/all-latest/page.tsx" \
  "src/app/(public)/shopping/reviews/page.tsx" \
  "src/app/(public)/shopping/promotion/page.tsx" \
  "src/app/(public)/shopping/coupon/page.tsx" \
  "src/app/(public)/shopping/mall/page.tsx" \
  "src/app/(public)/shopping/mall/[brand]/page.tsx" \
  "src/app/(public)/shopping/tags/[tag]/page.tsx" \
  "src/app/(public)/shopping/[category]/page.tsx" \
  "src/app/(public)/shopping/[category]/not-found.tsx" \
  "src/app/(public)/shopping/[category]/[id]/page.tsx" \
  "src/app/(public)/shopping/[category]/[id]/opengraph-image.tsx"

# ---------- App: (admin) ----------
touch \
  "src/app/(admin)/admin/layout.tsx" \
  "src/app/(admin)/admin/page.tsx" \
  "src/app/(admin)/admin/login/page.tsx" \
  "src/app/(admin)/admin/dashboard/page.tsx" \
  "src/app/(admin)/admin/articles/page.tsx" \
  "src/app/(admin)/admin/articles/new/page.tsx" \
  "src/app/(admin)/admin/articles/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/products/page.tsx" \
  "src/app/(admin)/admin/products/new/page.tsx" \
  "src/app/(admin)/admin/products/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/brands/page.tsx" \
  "src/app/(admin)/admin/brands/new/page.tsx" \
  "src/app/(admin)/admin/brands/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/coupons/page.tsx" \
  "src/app/(admin)/admin/coupons/new/page.tsx" \
  "src/app/(admin)/admin/coupons/[id]/edit/page.tsx"

# ---------- Components ----------
touch \
  src/components/layout/Header.tsx \
  src/components/layout/Footer.tsx \
  src/components/layout/CategoryNav.tsx \
  src/components/layout/Breadcrumbs.tsx \
  src/components/home/TrendingSection.tsx \
  src/components/home/FeaturedBrands.tsx \
  src/components/home/RecommendedArticles.tsx \
  src/components/article/ArticleCard.tsx \
  src/components/article/ArticleGrid.tsx \
  src/components/article/ArticleHero.tsx \
  src/components/article/ArticleContent.tsx \
  src/components/article/ArticleTags.tsx \
  src/components/article/RelatedArticles.tsx \
  src/components/product/ProductCard.tsx \
  src/components/product/ProductRankingList.tsx \
  src/components/product/AffiliateButton.tsx \
  src/components/product/PriceTag.tsx \
  src/components/brand/BrandCard.tsx \
  src/components/brand/BrandHeader.tsx \
  src/components/coupon/CouponCard.tsx \
  src/components/coupon/CopyCodeButton.tsx \
  src/components/seo/JsonLd.tsx \
  src/components/ui/Button.tsx \
  src/components/ui/Badge.tsx \
  src/components/ui/Pagination.tsx \
  src/components/ui/Skeleton.tsx \
  src/components/admin/AdminSidebar.tsx \
  src/components/admin/DataTable.tsx \
  src/components/admin/StatCard.tsx \
  src/components/admin/ArticleForm.tsx \
  src/components/admin/BlockEditor.tsx \
  src/components/admin/ProductPicker.tsx \
  src/components/admin/ProductForm.tsx \
  src/components/admin/BrandForm.tsx \
  src/components/admin/CouponForm.tsx \
  src/components/admin/ImageUploader.tsx

# ---------- Lib ----------
touch \
  src/lib/prisma.ts \
  src/lib/seo.ts \
  src/lib/auth.ts \
  src/lib/utils.ts \
  src/lib/constants/categories.ts \
  src/lib/queries/articles.ts \
  src/lib/queries/products.ts \
  src/lib/queries/brands.ts \
  src/lib/queries/coupons.ts \
  src/lib/queries/tags.ts \
  src/lib/queries/stats.ts \
  src/lib/validations/article.ts \
  src/lib/validations/product.ts \
  src/lib/validations/brand.ts \
  src/lib/validations/coupon.ts

# ---------- Server Actions ----------
touch \
  src/actions/article.actions.ts \
  src/actions/product.actions.ts \
  src/actions/brand.actions.ts \
  src/actions/coupon.actions.ts \
  src/actions/tag.actions.ts \
  src/actions/auth.actions.ts

# ---------- Types ----------
touch \
  src/types/article-content.ts \
  src/types/action-result.ts

echo "✔ scaffold complete"
