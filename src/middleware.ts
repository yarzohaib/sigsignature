import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { ADMIN_PREFIX, getAdminHosts, isAdminHost, isAdminHostPassthrough, isCanonicalAdminPath, normalizeHost } from "@/lib/admin/paths";

/*
 * SECURITY NOTE — this middleware is routing + a UX convenience, NOT authorization.
 * It only checks that *a* session cookie exists; it never verifies the token or the
 * user's admin role. Every admin read/write is authorized by the backend admin API
 * (/api/v1/admin/*, requireAdmin + per-permission checks), and /api/revalidate
 * re-verifies the caller against /api/v1/admin/me. Do not rely on the middleware
 * alone to protect admin data or actions.
 */

const NOINDEX = "noindex, nofollow, noarchive";

/** Path that matches no route, so Next renders app/not-found.tsx with a real 404 status. */
const NOT_FOUND_PATH = "/__admin-not-found";

const PROTECTED_PREFIXES = ["/dashboard", "/signatures", "/team-signatures", "/settings"];

function isStagingHost(host: string): boolean {
  return host === "staging.sigsignature.com" || host.endsWith(".staging.sigsignature.com");
}

/** Constant-time string comparison (avoids leaking credential length/prefix via timing). */
function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/**
 * HTTP Basic auth gate. Credentials come from the environment only; if they are
 * not configured the host fails closed (503) instead of falling back to a default
 * password. Returns a response to send, or null to continue.
 */
function basicAuth(
  request: NextRequest,
  expectedUser: string | undefined,
  expectedPass: string | undefined,
  realm: string
): NextResponse | null {
  if (!expectedUser || !expectedPass) {
    return new NextResponse("Access is not configured.", {
      status: 503,
      headers: { "X-Robots-Tag": NOINDEX, "Cache-Control": "no-store" },
    });
  }

  const header = request.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    try {
      const decoded = atob(header.slice("Basic ".length).trim());
      const sep = decoded.indexOf(":");
      if (sep !== -1) {
        const userOk = safeEqual(decoded.slice(0, sep), expectedUser);
        const passOk = safeEqual(decoded.slice(sep + 1), expectedPass);
        if (userOk && passOk) return null;
      }
    } catch {
      // malformed header → challenge below
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": `Basic realm="${realm}", charset="UTF-8"`,
      "X-Robots-Tag": NOINDEX,
      "Cache-Control": "no-store",
    },
  });
}

function hasSessionCookie(request: NextRequest): boolean {
  // Legacy client cookie (sig_token) and server-set HttpOnly cookies (access_token, refresh_token).
  // Presence only — the backend validates the token.
  return (
    Boolean(request.cookies.get("sig_token")?.value) ||
    Boolean(request.cookies.get("access_token")?.value) ||
    Boolean(request.cookies.get("refresh_token")?.value)
  );
}

function noindex<T extends NextResponse>(res: T): T {
  res.headers.set("X-Robots-Tag", NOINDEX);
  return res;
}

/** Last path segment has a file extension (public/ files such as /llms.txt, /ads.txt, /file.pdf). */
function looksLikeStaticFile(pathname: string): boolean {
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  return last.includes(".");
}

/**
 * Requests to the admin host (admin.sigsignature.com).
 * The panel is served at the root: "/users" is rewritten to the "/admin/users" route.
 */
function handleAdminHost(request: NextRequest, hasSession: boolean): NextResponse {
  const { pathname, search } = request.nextUrl;

  // a. Next internals, route handlers, the sign-in flow and static files pass through untouched.
  if (isAdminHostPassthrough(pathname) || looksLikeStaticFile(pathname)) {
    if (pathname === "/login") {
      // Already signed in → straight into the panel.
      if (hasSession) return noindex(NextResponse.redirect(new URL("/", request.url)));
      // Make the post-login destination the panel root rather than the user dashboard.
      if (!request.nextUrl.searchParams.has("redirect")) {
        const url = request.nextUrl.clone();
        url.searchParams.set("redirect", "/");
        return noindex(NextResponse.redirect(url));
      }
    }
    return noindex(NextResponse.next());
  }

  // b. Legacy /admin/... URLs → canonical path on this host (permanent, method-preserving).
  if (isCanonicalAdminPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(ADMIN_PREFIX.length) || "/";
    return noindex(NextResponse.redirect(url, 308));
  }

  // d. No session cookie → sign in on this host, then come back.
  if (!hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", `${pathname}${search}`);
    return noindex(NextResponse.redirect(loginUrl));
  }

  // c. Everything else is an admin page: "/" → "/admin", "/users" → "/admin/users".
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? ADMIN_PREFIX : `${ADMIN_PREFIX}${pathname}`;
  // e. Never index the admin host.
  return noindex(NextResponse.rewrite(url));
}

export function middleware(request: NextRequest) {
  const hasSession = hasSessionCookie(request);
  const { pathname } = request.nextUrl;
  const host = normalizeHost(request.headers.get("host"));

  // 0. Dedicated admin host: HTTP Basic auth (ADMIN_AUTH_USER / ADMIN_AUTH_PASS) before
  //    anything is served, then the app sign-in, then the backend admin role check.
  if (isAdminHost(host, getAdminHosts())) {
    // /api/revalidate is called with "Authorization: Bearer <admin token>", which replaces
    // the browser's Basic credentials, so it can't pass this gate. It doesn't need to:
    // the route itself verifies the caller against the backend /api/v1/admin/me.
    if (pathname === "/api/revalidate") return noindex(NextResponse.next());
    const challenge = basicAuth(request, process.env.ADMIN_AUTH_USER, process.env.ADMIN_AUTH_PASS, "Sig Signature Admin");
    if (challenge) return challenge;
    return handleAdminHost(request, hasSession);
  }

  // 1. HTTP Basic auth for staging hosts (staging.sigsignature.com).
  if (isStagingHost(host)) {
    const challenge = basicAuth(request, process.env.STAGING_AUTH_USER, process.env.STAGING_AUTH_PASS, "Sig Signature Staging Access");
    if (challenge) return challenge;
  }

  // 2. The panel is not served on the public site: /admin* is a plain 404 here
  //    (a rewrite to the not-found page, not a redirect that would advertise the admin host).
  if (isCanonicalAdminPath(pathname)) {
    return noindex(NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url)));
  }

  // 3. Session guard for the signed-in app.
  if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p)) && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 4. Redirect authenticated users away from auth pages to the dashboard.
  if ((pathname === "/login" || pathname === "/signup") && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const response = NextResponse.next();

  // 5. Pre-launch & temporary website protection:
  // If NEXT_PUBLIC_PRE_LAUNCH="true", or if accessing via a non-production host
  // (e.g. staging.sigsignature.com, *.vercel.app, private IPs), apply X-Robots-Tag: noindex.
  // Never rely on robots.txt alone to prevent indexing of temporary/staging sites.
  const isExplicitPreLaunch = process.env.NEXT_PUBLIC_PRE_LAUNCH === "true";
  const isTemporaryDomain =
    isStagingHost(host) ||
    host.endsWith(".vercel.app") ||
    host.startsWith("10.") ||
    host.startsWith("172.") ||
    host.startsWith("192.");

  const isPrivateRoute =
    PROTECTED_PREFIXES.some((p) => pathname.startsWith(p)) ||
    pathname.startsWith("/s/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/") ||
    pathname === "/reset" ||
    pathname === "/verify" ||
    pathname === "/404";

  if (isExplicitPreLaunch || isTemporaryDomain || isPrivateRoute) {
    response.headers.set("X-Robots-Tag", NOINDEX);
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
