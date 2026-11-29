import { type NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, readSessionToken } from "@/lib/session";

/**
 * ชั้นที่ 1 ของการป้องกัน /admin/** — ถอดรหัส session cookie (ไม่ query DB)
 * ชั้นที่ 2-3: requireRole() ใน layout/page และทุก Server Action (อ่าน role จริงจาก DB)
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const session = await readSessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);

  if (pathname === "/admin/login") {
    return session ? NextResponse.redirect(new URL("/admin/dashboard", request.url)) : NextResponse.next();
  }

  if (!session) {
    // API ตอบ 401 แทน redirect
    if (pathname.startsWith("/api/admin/")) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(ADMIN_SESSION_COOKIE); // ล้าง token ที่หมดอายุ/ปลอม
    return response;
  }

  // กรองหยาบ: หน้าจัดการทีมงานเฉพาะ ADMIN (ตรวจซ้ำจาก DB ใน page/action)
  if (pathname.startsWith("/admin/users") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin/dashboard?denied=1", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
