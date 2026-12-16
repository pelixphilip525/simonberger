import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtRole } from "@/lib/session-token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("sb_session")?.value;
  const session = await jwtRole(token).catch(() => null);

  if (pathname.startsWith("/account")) {
    if (!session) {
      const login = new URL("/login", request.url);
      login.searchParams.set("next", pathname);
      return NextResponse.redirect(login);
    }
    return NextResponse.next();
  }

  if (!pathname.startsWith("/admin") || pathname.startsWith("/admin/login")) return NextResponse.next();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account", "/account/:path*"] };
