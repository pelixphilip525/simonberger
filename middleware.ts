import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtRole } from "@/lib/session-token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/admin") || pathname.startsWith("/admin/login")) return NextResponse.next();
  const token = request.cookies.get("sb_session")?.value;
  const session = await jwtRole(token).catch(() => null);
  if (!session || session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
