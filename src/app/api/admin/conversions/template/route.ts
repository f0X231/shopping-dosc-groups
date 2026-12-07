import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildCsv, TEMPLATE_HEADERS } from "@/lib/conversions/csv";
import { buildSubId } from "@/lib/conversions/sub-id";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const BANGKOK = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** "YYYY-MM-DD HH:mm:ss" เวลาไทย — รูปแบบเดียวกับรายงานของ Shopee/Lazada */
function bangkokTime(date: Date): string {
  return BANGKOK.format(date);
}

/**
 * GET /api/admin/conversions/template — ไฟล์ตัวอย่าง CSV
 * ใช้ "คลิกจริง 3 รายการล่าสุด" เป็น Sub-ID → นำเข้าแล้วเห็นการผูกกับบทความ/สินค้าได้ทันที
 * (ยังไม่มีคลิก → ใช้ Sub-ID ตัวอย่าง ซึ่งจะนำเข้าได้แต่ไม่ผูกกับคลิก)
 */
export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  if (!can(user.role, "manageConversions")) return NextResponse.json({ error: "คุณไม่มีสิทธิ์" }, { status: 403 });

  const clicks = await prisma.clickLog.findMany({
    orderBy: { id: "desc" },
    take: 3,
    select: { id: true, articleId: true, createdAt: true, offer: { select: { platform: true } } },
  });

  const now = Date.now();
  const stamp = String(now).slice(-6);
  const samples = [
    { status: "Pending", amount: "1290.00", commission: "77.40", settle: false },
    { status: "Completed", amount: "459.00", commission: "27.54", settle: true },
    { status: "Cancelled", amount: "899.00", commission: "0.00", settle: false },
  ];

  const rows = samples.map((sample, i) => {
    const click = clicks[i];
    // ออเดอร์เกิดหลังคลิกไม่กี่นาที (ไม่เกินเวลาปัจจุบัน) / สำเร็จหลังสั่งซื้อ 1 วัน (ไม่เกินเวลาปัจจุบัน)
    const orderedAt = new Date(Math.min(now, click ? click.createdAt.getTime() + 5 * 60_000 : now - (i + 1) * 3_600_000));
    return [
      `DEMO-${stamp}-${i + 1}`,
      click ? buildSubId(click.id, click.articleId) : "c0-a0",
      click?.offer?.platform ?? "SHOPEE",
      sample.amount,
      sample.commission,
      sample.status,
      bangkokTime(orderedAt),
      sample.settle ? bangkokTime(new Date(Math.min(now, orderedAt.getTime() + 86_400_000))) : "",
    ];
  });

  return new NextResponse(buildCsv([TEMPLATE_HEADERS, ...rows]), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="conversion-template.csv"',
      "Cache-Control": "no-store",
    },
  });
}
