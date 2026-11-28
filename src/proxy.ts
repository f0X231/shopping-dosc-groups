import { type NextRequest, NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * ชั้นที่ 1 ของการป้องกัน /admin/** — ตรวจลายเซ็น JWT ใน cookie (ไม่ query DB)
 * ชั้นที่ 2-3: requireAdmin() ใน (protected)/layout.tsx และทุก Server Action
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const authed = await verifySessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);

  if (pathname === "/admin/login") {
    // login อยู่แล้ว → ไป dashboard
    return authed ? NextResponse.redirect(new URL("/admin/dashboard", request.url)) : NextResponse.next();
  }

  if (!authed) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(ADMIN_SESSION_COOKIE); // ล้าง token ที่หมดอายุ/ปลอม
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
