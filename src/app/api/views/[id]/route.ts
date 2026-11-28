import { after, type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BOT_UA_PATTERN = /bot|crawler|spider|preview|facebookexternalhit|headless/i;

/** POST /api/views/[id] — เพิ่ม viewCount ของบทความ (เรียกจาก ViewTracker) */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id: rawId } = await params;
  if (!/^\d{7,10}$/.test(rawId)) return new NextResponse(null, { status: 400 });
  const id = Number(rawId);

  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_UA_PATTERN.test(userAgent)) return new NextResponse(null, { status: 204 });

  after(async () => {
    try {
      // updateMany: ไม่ throw ถ้า id ไม่มีอยู่ และนับเฉพาะบทความที่ publish แล้ว
      await prisma.article.updateMany({
        where: { id, published: true },
        data: { viewCount: { increment: 1 } },
      });
    } catch (error) {
      console.error("[views] failed to increment", error);
    }
  });

  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
