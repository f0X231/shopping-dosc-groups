#!/usr/bin/env bash
# สร้างโครงสร้างโฟลเดอร์/ไฟล์ทั้งหมดของ shopping-dosc-groups
# รันจาก root ของโปรเจกต์:  bash scripts/scaffold.sh
# touch ไม่เขียนทับไฟล์ที่มีอยู่แล้ว — รันซ้ำได้ปลอดภัย
set -euo pipefail

# ---------- Directories ----------
mkdir -p \
  prisma/migrations prisma/sql \
  public/images \
  public/fonts \
  scripts \
  src/generated \
  src/types \
  "src/app/(public)/shopping/all-latest" \
  "src/app/(public)/shopping/reviews" \
  "src/app/(public)/shopping/promotion" \
  "src/app/(public)/shopping/coupon" \
  "src/app/(public)/shopping/mall/[brand]" \
  "src/app/(public)/shopping/tags/[tag]" \
  "src/app/(public)/shopping/products" \
  "src/app/(public)/shopping/search" \
  "src/app/(public)/shopping/login" \
  "src/app/(public)/shopping/register" \
  "src/app/(public)/shopping/account/profile" \
  "src/app/(public)/shopping/account/interests" \
  "src/app/(public)/shopping/account/wishlist" \
  "src/app/api/auth/[...nextauth]" \
  src/app/api/customer/sync-preferences \
  src/app/api/recommendations \
  src/components/customer \
  src/components/personalization \
  src/app/api/search \
  src/components/search \
  "src/app/(public)/shopping/[category]/[id]" \
  "src/app/(admin)/admin/login" \
  "src/app/(admin)/admin/(protected)/dashboard" \
  "src/app/(admin)/admin/(protected)/articles/new" \
  "src/app/(admin)/admin/(protected)/articles/[id]/edit" \
  "src/app/(admin)/admin/(protected)/products/new" \
  "src/app/(admin)/admin/(protected)/products/[id]/edit" \
  "src/app/(admin)/admin/(protected)/brands/new" \
  "src/app/(admin)/admin/(protected)/brands/[id]/edit" \
  "src/app/(admin)/admin/(protected)/coupons/new" \
  "src/app/(admin)/admin/(protected)/coupons/[id]/edit" \
  "src/app/(admin)/admin/(protected)/users/new" \
  "src/app/(admin)/admin/(protected)/users/[id]/edit" \
  "src/app/(admin)/admin/(protected)/account" \
  src/app/api/admin/upload \
  "src/app/uploads/[...path]" \
  src/lib/media \
  src/components/admin/editor \
  "src/app/go/[productId]" \
  "src/app/api/views/[id]" \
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
  prisma/demo-data.ts \
  prisma/sql/article_id_start_1000000.sql \
  src/proxy.ts

# ---------- App: root ----------
touch \
  src/app/layout.tsx \
  src/app/page.tsx \
  src/app/globals.css \
  src/app/not-found.tsx \
  src/app/sitemap.ts \
  src/app/opengraph-image.tsx \
  src/app/icon.svg \
  "src/app/api/views/[id]/route.ts" \
  src/app/robots.ts \
  "src/app/go/[productId]/route.ts"

# ---------- App: (public) ----------
touch \
  "src/app/(public)/layout.tsx" \
  "src/app/(public)/shopping/page.tsx" \
  "src/app/(public)/shopping/all-latest/page.tsx" \
  "src/app/(public)/shopping/reviews/page.tsx" \
  "src/app/(public)/shopping/promotion/page.tsx" \
  "src/app/(public)/shopping/coupon/page.tsx" \
  "src/app/(public)/shopping/mall/page.tsx" \
  "src/app/(public)/shopping/mall/[brand]/page.tsx" \
  "src/app/(public)/shopping/tags/[tag]/page.tsx" \
  "src/app/(public)/shopping/products/page.tsx" \
  "src/app/(public)/shopping/search/page.tsx" \
  "src/app/(public)/shopping/login/page.tsx" \
  "src/app/(public)/shopping/register/page.tsx" \
  "src/app/(public)/shopping/account/layout.tsx" \
  "src/app/(public)/shopping/account/page.tsx" \
  "src/app/(public)/shopping/account/profile/page.tsx" \
  "src/app/(public)/shopping/account/interests/page.tsx" \
  "src/app/(public)/shopping/account/wishlist/page.tsx" \
  "src/app/api/auth/[...nextauth]/route.ts" \
  src/app/api/customer/sync-preferences/route.ts \
  src/app/api/recommendations/route.ts \
  src/app/api/search/route.ts \
  "src/app/(public)/shopping/[category]/page.tsx" \
  "src/app/(public)/shopping/[category]/not-found.tsx" \
  "src/app/(public)/shopping/[category]/[id]/page.tsx" \
  "src/app/(public)/shopping/[category]/[id]/opengraph-image.tsx"

# ---------- App: (admin) ----------
touch \
  "src/app/(admin)/admin/layout.tsx" \
  "src/app/(admin)/admin/login/page.tsx" \
  "src/app/(admin)/admin/(protected)/layout.tsx" \
  "src/app/(admin)/admin/(protected)/page.tsx" \
  "src/app/(admin)/admin/(protected)/dashboard/page.tsx" \
  "src/app/(admin)/admin/(protected)/articles/page.tsx" \
  "src/app/(admin)/admin/(protected)/articles/new/page.tsx" \
  "src/app/(admin)/admin/(protected)/articles/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/(protected)/products/page.tsx" \
  "src/app/(admin)/admin/(protected)/products/new/page.tsx" \
  "src/app/(admin)/admin/(protected)/products/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/(protected)/brands/page.tsx" \
  "src/app/(admin)/admin/(protected)/brands/new/page.tsx" \
  "src/app/(admin)/admin/(protected)/brands/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/(protected)/coupons/page.tsx" \
  "src/app/(admin)/admin/(protected)/coupons/new/page.tsx" \
  "src/app/(admin)/admin/(protected)/coupons/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/(protected)/users/page.tsx" \
  "src/app/(admin)/admin/(protected)/users/new/page.tsx" \
  "src/app/(admin)/admin/(protected)/users/[id]/edit/page.tsx" \
  "src/app/(admin)/admin/(protected)/account/page.tsx" \
  src/app/api/admin/upload/route.ts \
  "src/app/uploads/[...path]/route.ts"

# ---------- Components ----------
touch \
  src/components/layout/Navbar.tsx \
  src/components/layout/Footer.tsx \
  src/components/layout/Breadcrumbs.tsx \
  src/components/layout/ListingLayout.tsx \
  src/components/layout/ArticleListingPage.tsx \
  src/components/layout/MobileBottomNav.tsx \
  src/components/search/InstantSearch.tsx \
  src/components/customer/AuthForms.tsx \
  src/components/customer/GoogleButton.tsx \
  src/components/customer/AccountForms.tsx \
  src/components/customer/AccountTabs.tsx \
  src/components/personalization/CustomerProviders.tsx \
  src/components/personalization/use-preferences.ts \
  src/components/personalization/TrackInterest.tsx \
  src/components/personalization/WishlistButton.tsx \
  src/components/personalization/TagFollowButton.tsx \
  src/components/personalization/PersonalizedSection.tsx \
  src/components/personalization/AccountMenu.tsx \
  src/components/search/SearchDialog.tsx \
  src/components/product/ProductCatalogCard.tsx \
  src/components/product/OfferList.tsx \
  src/components/product/StickyBuyBar.tsx \
  src/components/home/HeroTrending.tsx \
  src/components/home/BrandMallStrip.tsx \
  src/components/home/PopularTags.tsx \
  src/components/home/PopularList.tsx \
  src/components/article/ArticleCard.tsx \
  src/components/article/ArticleGrid.tsx \
  src/components/article/ArticleHeader.tsx \
  src/components/article/TiptapRenderer.tsx \
  src/components/article/ArticleTags.tsx \
  src/components/article/AffiliateDisclosure.tsx \
  src/components/article/ViewTracker.tsx \
  src/components/product/ProductCard.tsx \
  src/components/product/ProductSummary.tsx \
  src/components/product/AffiliateButton.tsx \
  src/components/product/PriceTag.tsx \
  src/components/brand/BrandCard.tsx \
  src/components/brand/BrandLogo.tsx \
  src/components/coupon/CouponCard.tsx \
  src/components/coupon/CopyButton.tsx \
  src/components/seo/JsonLd.tsx \
  src/components/ui/CoverImage.tsx \
  src/components/ui/EmptyState.tsx \
  src/components/ui/Pagination.tsx \
  src/components/ui/SectionHeading.tsx \
  src/components/ui/button.tsx \
  src/components/ui/input.tsx \
  src/components/ui/badge.tsx \
  src/components/ui/card.tsx \
  src/components/ui/table.tsx \
  src/components/admin/AdminNav.tsx \
  src/components/admin/AdminShell.tsx \
  src/components/admin/DeniedNotice.tsx \
  src/components/admin/ImageUploader.tsx \
  src/components/admin/upload-client.ts \
  src/components/admin/UserForm.tsx \
  src/components/admin/ChangePasswordForm.tsx \
  src/components/admin/AdminPager.tsx \
  src/components/admin/PageHeader.tsx \
  src/components/admin/StatCard.tsx \
  src/components/admin/RowAction.tsx \
  src/components/admin/LoginForm.tsx \
  src/components/admin/form-fields.tsx \
  src/components/admin/use-action-form.ts \
  src/components/admin/TagInput.tsx \
  src/components/admin/ArticleForm.tsx \
  src/components/admin/ProductForm.tsx \
  src/components/admin/BrandForm.tsx \
  src/components/admin/CouponForm.tsx \
  src/components/admin/editor/BlockEditor.tsx \
  src/components/admin/editor/EditorToolbar.tsx \
  src/components/admin/editor/ProductPickerDialog.tsx \
  src/components/admin/editor/AffiliateProductView.tsx \
  src/components/admin/editor/affiliate-product-extension.ts

# ---------- Lib ----------
touch \
  src/lib/prisma.ts \
  src/lib/seo.ts \
  src/lib/auth.ts \
  src/lib/session.ts \
  src/lib/product-offers.ts \
  src/lib/customer-auth.ts \
  src/lib/client-preferences.ts \
  src/lib/rate-limit.ts \
  src/lib/queries/customer.ts \
  src/lib/validations/customer.ts \
  src/lib/queries/search.ts \
  src/lib/password.ts \
  src/lib/permissions.ts \
  src/lib/media/image.ts \
  src/lib/media/storage.ts \
  src/lib/media/local-storage.ts \
  src/lib/media/s3-storage.ts \
  src/lib/validations/user.ts \
  src/lib/action-utils.ts \
  src/lib/revalidate.ts \
  src/lib/image-hosts.ts \
  src/lib/datetime.ts \
  src/lib/og.tsx \
  src/lib/queries/admin.ts \
  src/lib/validations/common.ts \
  src/lib/utils.ts \
  src/lib/pagination.ts \
  src/lib/constants/labels.ts \
  src/lib/queries/categories.ts \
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
  src/actions/auth.actions.ts \
  src/actions/user.actions.ts \
  src/actions/customer.actions.ts

# ---------- Types ----------
touch \
  src/types/article-content.ts \
  src/types/action-result.ts \
  src/types/next-auth.d.ts

echo "✔ scaffold complete"
