import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE, PUBLIC_ADMIN_PATHS } from "@/lib/auth/constants";

/**
 * First line of defence for /admin: no session cookie → straight to sign-in,
 * before any page renders. The session itself is verified against MongoDB on
 * the server (requireAdmin) for every page and server action — this only
 * filters obviously signed-out requests, since the edge runtime can't query
 * the database.
 *
 * Every admin response is also marked noindex, uncacheable and unframeable.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_ADMIN_PATHS.some((path) => pathname === path);

  if (!isPublic && !request.cookies.has(ADMIN_SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "same-origin");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
