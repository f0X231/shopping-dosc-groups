import { type NextRequest, NextResponse } from "next/server";
import { isCategorySlug } from "@/lib/constants/categories";
import { getRecommendations } from "@/lib/queries/customer";

/**
 * GET /api/recommendations?c=slug1,slug2,slug3
 * ผลลัพธ์ขึ้นกับหมวดหมู่เท่านั้น (ไม่ใช่ตัวบุคคล) → cache ที่ CDN ได้
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const slugs = (request.nextUrl.searchParams.get("c") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(isCategorySlug)
    .slice(0, 3);

  const data = await getRecommendations([...new Set(slugs)]);
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
