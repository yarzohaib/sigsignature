"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef, Suspense } from "react";
import InfinityLoader from "./InfinityLoader";
import { haltScrollMomentum, releaseScrollMomentum } from "@/lib/momentumScroll";

// Routes that have dedicated dashboard skeletons and should NOT show the full-screen infinity loader.
// Note: /pricing and /templates are public marketing pages that should show the Infinity Loader during transitions,
// UNLESS they are accessed within the dashboard (e.g. from=sidebar).
const SKELETON_ROUTE_PREFIXES = [
  "/dashboard",
  "/signatures",
  "/team-signatures",
  "/settings",
  "/design-studio",
  "/help",
];

function hasDedicatedSkeleton(path: string, search?: string): boolean {
  // If navigating to templates or pricing with ?from=sidebar, it is rendered inside the dashboard shell
  if (
    search &&
    (path === "/templates" || path === "/pricing" || path === "/help") &&
    search.includes("from=sidebar")
  ) {
    return true;
  }
  return SKELETON_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

function isAuthRoute(path: string): boolean {
  return (
    path === "/login" ||
    path === "/signup" ||
    path.startsWith("/login/") ||
    path.startsWith("/signup/") ||
    path.startsWith("/forgot-password") ||
    path.startsWith("/reset") ||
    path.startsWith("/verify")
  );
}

function NavigationTransitionHandler() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);

  const destinationRef = useRef<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const safetyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const showTimeRef = useRef<number>(0);

  // Reset navigation loader whenever route path or search params change
  useEffect(() => {
    // If route completed fast before the delay threshold, cancel the pending loader
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }

    // Only enforce display time if the loader was actually rendered on screen (i.e. slow route/internet)
    if (showTimeRef.current > 0) {
      const elapsed = Date.now() - showTimeRef.current;
      const minDisplayTime = isAuthRoute(pathname) ? 350 : 250;
      const remainingTime = Math.max(0, minDisplayTime - elapsed);

      if (remainingTime > 0) {
        hideTimeoutRef.current = setTimeout(() => {
          setIsNavigating(false);
          showTimeRef.current = 0;
          destinationRef.current = null;
          releaseScrollMomentum();
        }, remainingTime);
      } else {
        setIsNavigating(false);
        showTimeRef.current = 0;
        destinationRef.current = null;
        releaseScrollMomentum();
      }
    } else {
      // Fast transition: loader was never shown, keep UI completely flicker-free
      setIsNavigating(false);
      destinationRef.current = null;
      releaseScrollMomentum();
    }
  }, [pathname, searchParams]);

  // Handle browser back/forward buttons (popstate)
  useEffect(() => {
    const handlePopState = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
      if (safetyTimeoutRef.current) clearTimeout(safetyTimeoutRef.current);
      showTimeRef.current = 0;
      destinationRef.current = null;
      setIsNavigating(false);
      releaseScrollMomentum();
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
      if (safetyTimeoutRef.current) {
        clearTimeout(safetyTimeoutRef.current);
      }
      releaseScrollMomentum();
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
          // EXCLUDE destination routes with dedicated skeletons (dashboard, design studio, etc.)
          if (hasDedicatedSkeleton(url.pathname, url.search)) {
            return;
          }

          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
          }
          if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current);
            hideTimeoutRef.current = null;
          }
          if (safetyTimeoutRef.current) {
            clearTimeout(safetyTimeoutRef.current);
            safetyTimeoutRef.current = null;
          }

          destinationRef.current = url.pathname;

          // Safety fallback: Ensure loader is never permanently stuck even under unusual network stalls
          safetyTimeoutRef.current = setTimeout(() => {
            setIsNavigating(false);
            showTimeRef.current = 0;
            destinationRef.current = null;
            releaseScrollMomentum();
          }, 3500);

          if (isAuthRoute(url.pathname)) {
            // For auth destinations, immediately halt momentum scrolling and show Infinity Loader
            haltScrollMomentum(600);
            showTimeRef.current = Date.now();
            setIsNavigating(true);
          } else {
            // Delay showing the loader by 150ms so fast/prefetched pages transition instantly without a split-second flash.
            // If the route or network takes longer than 150ms (slow internet/un-cached page), the loader appears smoothly.
            timeoutRef.current = setTimeout(() => {
              showTimeRef.current = Date.now();
              setIsNavigating(true);
            }, 150);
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

  // Do not render loader if current page or destination has its own skeleton, or if not navigating
  if (!isNavigating) return null;
  if (pathname && hasDedicatedSkeleton(pathname, searchParams?.toString())) return null;
  if (destinationRef.current && hasDedicatedSkeleton(destinationRef.current)) return null;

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
