import { type NextRequest, NextResponse } from "next/server";

/**
 * ด่านแรกของ /admin/** — ตรวจแค่ว่ามี session cookie (ไม่ query DB)
 * การตรวจสิทธิ์จริงอยู่ที่ requireAdmin() ใน layout และทุก Server Action (Phase 4)
 * ปัจจุบันยังไม่มีระบบ login → ทุกหน้าใน /admin ยกเว้น /admin/login จะถูกส่งไปหน้า login (deny by default)
 */
const ADMIN_SESSION_COOKIE = "admin_session";

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  if (!request.cookies.has(ADMIN_SESSION_COOKIE)) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
