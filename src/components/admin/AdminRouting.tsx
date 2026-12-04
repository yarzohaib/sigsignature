"use client";

/**
 * Host-aware links for the admin panel.
 *
 * Panel code keeps writing canonical paths ("/admin/users", including links the
 * backend sends in notifications); these helpers map them to the URL that works on
 * the host serving the panel:
 *   - public site:  "/admin/users" (unchanged)
 *   - admin host:   "/users"
 * Links that leave the panel ("/dashboard", "/blog/x", "/") are sent to the public
 * site origin when on the admin host, since the admin host serves only the panel.
 */

import React, { createContext, useCallback, useContext, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adminPath, canonicalAdminPathname, isAdminHostPassthrough, isCanonicalAdminPath } from "@/lib/admin/paths";

interface AdminRouting {
  onAdminHost: boolean;
  /** Public site origin ("https://sigsignature.com") when on an admin host, "" otherwise. */
  publicOrigin: string;
}

const AdminRoutingContext = createContext<AdminRouting>({ onAdminHost: false, publicOrigin: "" });

export function AdminRoutingProvider({ onAdminHost, publicOrigin, children }: AdminRouting & { children: React.ReactNode }) {
  const value = useMemo(() => ({ onAdminHost, publicOrigin }), [onAdminHost, publicOrigin]);
  return <AdminRoutingContext.Provider value={value}>{children}</AdminRoutingContext.Provider>;
}

export function resolveAdminHref(href: string, { onAdminHost, publicOrigin }: AdminRouting): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href; // absolute / external / relative
  if (isCanonicalAdminPath(href)) return adminPath(href, onAdminHost);
  if (onAdminHost && publicOrigin && !isAdminHostPassthrough(href)) return `${publicOrigin}${href}`;
  return href;
}

/** `const href = useAdminHref(); href("/admin/users")` → the right URL for this host. */
export function useAdminHref(): (href: string) => string {
  const ctx = useContext(AdminRoutingContext);
  return useCallback((href: string) => resolveAdminHref(href, ctx), [ctx]);
}

/** Current pathname in canonical "/admin/..." form, whichever host serves the panel. */
export function useAdminPathname(): string {
  const { onAdminHost } = useContext(AdminRoutingContext);
  return canonicalAdminPathname(usePathname() || "/", onAdminHost);
}

/** `useRouter()` whose push/replace accept canonical "/admin/..." paths. */
export function useAdminRouter() {
  const router = useRouter();
  const href = useAdminHref();
  return useMemo(
    () => ({
      ...router,
      push: (path: string, opts?: Parameters<typeof router.push>[1]) => navigate(router, "push", href(path), opts),
      replace: (path: string, opts?: Parameters<typeof router.replace>[1]) => navigate(router, "replace", href(path), opts),
    }),
    [router, href]
  );
}

function navigate(router: ReturnType<typeof useRouter>, kind: "push" | "replace", url: string, opts?: Parameters<ReturnType<typeof useRouter>["push"]>[1]) {
  // Cross-origin targets (public site from the admin host) need a full navigation.
  if (/^https?:\/\//i.test(url)) {
    if (kind === "replace") window.location.replace(url);
    else window.location.assign(url);
    return;
  }
  router[kind](url, opts);
}

/** Opens a public-site page (e.g. a published post) in a new tab from either host. */
export function useOpenPublic(): (path: string) => void {
  const href = useAdminHref();
  return useCallback((path: string) => window.open(href(path), "_blank", "noopener"), [href]);
}

/** Drop-in for next/link inside the panel: string hrefs are mapped with resolveAdminHref. */
export const AdminLink = React.forwardRef<HTMLAnchorElement, React.ComponentProps<typeof Link>>(function AdminLink({ href, ...rest }, ref) {
  const resolve = useAdminHref();
  return <Link ref={ref} href={typeof href === "string" ? resolve(href) : href} {...rest} />;
});
