/**
 * Admin host + path helpers, shared by the middleware (edge-safe: no Node APIs,
 * no React) and the admin UI.
 *
 * The admin panel lives in `src/app/admin/*` and is reachable two ways:
 *   - on the public site at `/admin/...`
 *   - on a dedicated admin host (e.g. admin.sigsignature.com) at `/...`, where the
 *     middleware rewrites `/users` → `/admin/users` internally.
 *
 * Code inside the panel always writes the canonical form (`/admin/users`); the
 * helpers below turn that into the right URL for whichever host is serving it.
 */

export const ADMIN_PREFIX = "/admin";

const DEFAULT_ADMIN_HOSTS = "admin.sigsignature.com,admin.staging.sigsignature.com";

/** Lower-cases a Host header value and strips any port. */
export function normalizeHost(host: string | null | undefined): string {
  if (!host) return "";
  const h = host.trim().toLowerCase();
  // IPv6 literal, e.g. "[::1]:3000"
  if (h.startsWith("[")) return h.slice(0, h.indexOf("]") + 1);
  return h.split(":")[0];
}

/** Hostnames from ADMIN_HOSTS (comma separated), falling back to the production defaults. */
export function getAdminHosts(raw: string | undefined = process.env.ADMIN_HOSTS): string[] {
  const value = raw && raw.trim() ? raw : DEFAULT_ADMIN_HOSTS;
  return value
    .split(",")
    .map((h) => normalizeHost(h))
    .filter(Boolean);
}

export function isAdminHost(host: string | null | undefined, adminHosts: string[] = getAdminHosts()): boolean {
  const h = normalizeHost(host);
  return Boolean(h) && adminHosts.includes(h);
}

/**
 * Paths an admin host serves as-is (not rewritten into /admin): Next internals,
 * route handlers, and the sign-in flow the panel depends on.
 */
const ADMIN_HOST_PASSTHROUGH = ["/_next", "/api", "/login", "/auth", "/forgot-password", "/reset", "/verify"];

function hasPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(`${prefix}?`);
}

export function isAdminHostPassthrough(pathname: string): boolean {
  return ADMIN_HOST_PASSTHROUGH.some((p) => hasPrefix(pathname, p));
}

/** True for `/admin`, `/admin/...` and `/admin?...` (not `/administrator`). */
export function isCanonicalAdminPath(path: string): boolean {
  return hasPrefix(path, ADMIN_PREFIX);
}

/**
 * The URL for an admin page on the current host.
 *
 *   adminPath("/users", false)        → "/admin/users"
 *   adminPath("/users", true)         → "/users"
 *   adminPath("/admin/users", true)   → "/users"   (canonical input is accepted too)
 *   adminPath("/", false)             → "/admin"
 */
export function adminPath(path: string, onAdminHost: boolean): string {
  let p = path.startsWith("/") ? path : `/${path}`;
  if (isCanonicalAdminPath(p)) p = p.slice(ADMIN_PREFIX.length); // "" | "/x" | "?q"
  if (onAdminHost) return p.startsWith("/") ? p : `/${p}`;
  if (p === "/") p = "";
  else if (p.startsWith("/?")) p = p.slice(1);
  return `${ADMIN_PREFIX}${p}`;
}

/** Maps the browser pathname back to the canonical `/admin/...` form (for nav matching). */
export function canonicalAdminPathname(pathname: string, onAdminHost: boolean): string {
  if (!onAdminHost) return pathname;
  return adminPath(pathname, false);
}

/**
 * The public site origin to use for links that leave the panel when it is served
 * from an admin host: "admin.sigsignature.com" → "https://sigsignature.com",
 * "admin.staging.sigsignature.com" → "https://staging.sigsignature.com".
 */
export function publicOriginForAdminHost(host: string, protocol = "https"): string {
  const h = normalizeHost(host);
  const site = h.startsWith("admin.") ? h.slice("admin.".length) : "www.sigsignature.com";
  return `${protocol}://${site}`;
}
