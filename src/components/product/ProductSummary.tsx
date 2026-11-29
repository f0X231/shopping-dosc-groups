import type { ArticleProductEntry } from "@/lib/queries/articles";
import { AffiliateButton } from "@/components/product/AffiliateButton";
import { PriceTag } from "@/components/product/PriceTag";

/** ตารางสรุปสินค้าท้ายบทความ (เรียงตาม sortOrder) */
export function ProductSummary({ entries, articleId }: { entries: ArticleProductEntry[]; articleId: number }) {
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="product-summary" className="my-10 rounded-2xl border border-border bg-muted/30 p-4 sm:p-6">
      <h2 id="product-summary" className="mb-4 text-xl font-bold">
        สรุปสินค้าในบทความนี้
      </h2>
      <ol className="divide-y divide-border">
        {entries.map(({ rank, highlight, product }) => (
          <li key={product.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
              {rank}
            </span>
            <div className="min-w-0 flex-1">
              <a href={`#product-${product.id}`} className="font-semibold hover:text-primary">
                {product.name}
              </a>
              {highlight ? <p className="text-sm text-muted-foreground">{highlight}</p> : null}
              {product.offers.length > 1 ? (
                <p className="text-xs text-muted-foreground">เปรียบเทียบ {product.offers.length} ร้าน — ดูในการ์ดสินค้าด้านบน</p>
              ) : null}
            </div>
            <PriceTag price={product.price} originalPrice={product.originalPrice} />
            <AffiliateButton
              productId={product.id}
              articleId={articleId}
              offerId={product.offers[0]?.id}
              platform={product.platform}
              categorySlug={product.category?.slug}
              className="min-h-11 sm:w-auto"
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
