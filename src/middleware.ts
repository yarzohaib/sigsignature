import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // Support both legacy client cookie (sig_token) and secure server-set HttpOnly cookies (access_token, refresh_token)
  const hasSession =
    Boolean(request.cookies.get("sig_token")?.value) ||
    Boolean(request.cookies.get("access_token")?.value) ||
    Boolean(request.cookies.get("refresh_token")?.value);

  const { pathname } = request.nextUrl;
  const host = (request.headers.get("host") || "").toLowerCase();

  // 0. HTTP Basic Authentication for Staging Environment (staging.sigsignature.com)
  if (host.includes("staging.sigsignature.com")) {
    const basicAuth = request.headers.get("authorization");
    const authUser = process.env.STAGING_AUTH_USER || "nevon";
    const authPass = process.env.STAGING_AUTH_PASS || "sigStaging78";

    let isAuthenticated = false;
    if (basicAuth?.startsWith("Basic ")) {
      try {
        const base64Credentials = basicAuth.split(" ")[1];
        const decoded = Buffer.from(base64Credentials, "base64").toString("utf-8");
        const separatorIndex = decoded.indexOf(":");
        if (separatorIndex !== -1) {
          const user = decoded.substring(0, separatorIndex);
          const pass = decoded.substring(separatorIndex + 1);
          if (user === authUser && pass === authPass) {
            isAuthenticated = true;
          }
        }
      } catch {
        isAuthenticated = false;
      }
    }

    if (!isAuthenticated) {
      return new NextResponse("Authentication required", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Sig Signature Staging Access"',
        },
      });
    }
  }

  // 1. Session Protection for authenticated dashboard & account routes
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/signatures") ||
    pathname.startsWith("/team-signatures") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/admin")
  ) {
    if (!hasSession) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Redirect authenticated users away from auth pages to dashboard
  if ((pathname === "/login" || pathname === "/signup") && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const response = NextResponse.next();

  // 3. Pre-launch & Temporary Website Protection:
  // If NEXT_PUBLIC_PRE_LAUNCH="true", or if accessing via non-production/staging host
  // (e.g. staging.sigsignature.com, *.vercel.app, IP addresses, localhost), apply X-Robots-Tag: noindex, nofollow.
  // Never rely on robots.txt alone to prevent search engine indexing of temporary/staging sites.
  const isExplicitPreLaunch = process.env.NEXT_PUBLIC_PRE_LAUNCH === "true";
  const isTemporaryDomain =
    host.includes("staging.sigsignature.com") ||
    host.includes(".vercel.app") ||
    host.startsWith("10.") ||
    host.startsWith("172.") ||
    host.startsWith("192.");

  const isPrivateRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/signatures") ||
    pathname.startsWith("/team-signatures") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/s/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/") ||
    pathname === "/reset" ||
    pathname === "/verify" ||
    pathname === "/404";

  if (isExplicitPreLaunch || isTemporaryDomain || isPrivateRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - public files with image extensions
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|BingSiteAuth.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|xml)$).*)",
  ],
};
