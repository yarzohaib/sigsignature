"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef, useTransition, Suspense } from "react";
import InfinityLoader from "./InfinityLoader";

// Routes that have dedicated skeleton loaders and should NOT show the full-screen infinity loader
const SKELETON_ROUTE_PREFIXES = [
  "/dashboard",
  "/signatures",
  "/team-signatures",
  "/settings",
  "/design-studio",
  "/pricing",
  "/templates",
];

function hasDedicatedSkeleton(path: string): boolean {
  return SKELETON_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

function NavigationTransitionHandler() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);
  const [, startTransition] = useTransition();

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const showTimeRef = useRef<number>(0);

  // Reset navigation loader whenever route path or search params change
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    if (showTimeRef.current > 0) {
      const elapsed = Date.now() - showTimeRef.current;
      const minDisplayTime = 250;
      const remainingTime = Math.max(0, minDisplayTime - elapsed);

      if (remainingTime > 0) {
        hideTimeoutRef.current = setTimeout(() => {
          setIsNavigating(false);
          showTimeRef.current = 0;
        }, remainingTime);
      } else {
        setIsNavigating(false);
        showTimeRef.current = 0;
      }
    } else {
      setIsNavigating(false);
    }
  }, [pathname, searchParams]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  // Intercept click on internal links
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      // Find closest anchor tag
      const target = (e.target as HTMLElement)?.closest?.("a");
      if (!target || !target.href) return;

      // Ignore if modified click (ctrl/cmd/shift/alt or middle click) or target="_blank"
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        target.target === "_blank" ||
        target.hasAttribute("download") ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      // Check if it's an internal link
      try {
        const url = new URL(target.href);
        const currentUrl = new URL(window.location.href);

        // Same origin and different pathname/search
        if (
          url.origin === currentUrl.origin &&
          (url.pathname !== currentUrl.pathname || url.search !== currentUrl.search) &&
          !url.hash.startsWith("#") &&
          !url.pathname.startsWith("/api")
        ) {
          // EXCLUDE routes with dedicated skeletons (dashboard, design studio, pricing, templates)
          if (hasDedicatedSkeleton(url.pathname) || hasDedicatedSkeleton(currentUrl.pathname)) {
            return;
          }

          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
          }
          if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current);
          }

          const isAuthDestination =
            url.pathname === "/login" ||
            url.pathname === "/signup" ||
            url.pathname.startsWith("/login/") ||
            url.pathname.startsWith("/signup/") ||
            url.pathname.startsWith("/forgot-password") ||
            url.pathname.startsWith("/reset");

          if (isAuthDestination) {
            // For auth destinations, immediately halt momentum scrolling and show Infinity Loader
            window.scrollTo({ top: 0, left: 0, behavior: "instant" });
            showTimeRef.current = Date.now();
            startTransition(() => {
              setIsNavigating(true);
            });
          } else {
            // Delay showing the loader by 120ms to prevent jitter on instantaneous/fast page transitions
            timeoutRef.current = setTimeout(() => {
              showTimeRef.current = Date.now();
              startTransition(() => {
                setIsNavigating(true);
              });
            }, 120);
          }
        }
      } catch {
        // Ignore URL parsing errors
      }
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, []);

  // Do not render loader if on a route with its own skeleton
  if (!isNavigating || (pathname && hasDedicatedSkeleton(pathname))) return null;

  return (
    <InfinityLoader
      fullScreen
    />
  );
}

export default function PageTransitionLoader() {
  return (
    <Suspense fallback={null}>
      <NavigationTransitionHandler />
    </Suspense>
  );
}

