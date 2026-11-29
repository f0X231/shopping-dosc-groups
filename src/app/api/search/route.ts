import { type NextRequest, NextResponse } from "next/server";
import { normalizeSearchQuery, searchArticles, searchProducts } from "@/lib/queries/search";
import { articlePath, searchPath } from "@/lib/seo";

export interface SearchSuggestion {
  products: Array<{ id: number; name: string; imageUrl: string | null; price: string; brand: string | null; offerCount: number; href: string }>;
  articles: Array<{ id: number; title: string; category: string; href: string }>;
}

const LIMIT = 5;

/** GET /api/search?q= — คำแนะนำสำหรับ InstantSearch (อย่างละ 5 รายการ) */
export async function GET(request: NextRequest): Promise<NextResponse<SearchSuggestion>> {
  const q = normalizeSearchQuery(request.nextUrl.searchParams.get("q"));
  if (!q) return NextResponse.json({ products: [], articles: [] });

  const [products, articles] = await Promise.all([searchProducts(q, LIMIT), searchArticles(q, LIMIT)]);

  const body: SearchSuggestion = {
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      price: p.price,
      brand: p.brand?.name ?? null,
      offerCount: p.offers.length,
      // ยังไม่มีหน้ารายละเอียดสินค้า → พาไปหน้าผลการค้นหาที่การ์ดสินค้านั้น
      href: `${searchPath(q)}#product-${p.id}`,
    })),
    articles: articles.map((a) => ({
      id: a.id,
      title: a.title,
      category: a.category.name,
      href: articlePath(a.category.slug, a.id),
    })),
  };

  return NextResponse.json(body, {
    // ผลค้นหาเปลี่ยนไม่บ่อย — ให้ CDN cache สั้นๆ ลดโหลด DB ตอนพิมพ์
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
