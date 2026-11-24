"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef, Suspense } from "react";
import InfinityLoader from "./InfinityLoader";
import { haltScrollMomentum, releaseScrollMomentum } from "@/lib/momentumScroll";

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
      // Guarantee adequate display time so the loader renders cleanly and kills momentum
      const minDisplayTime = isAuthRoute(pathname) ? 350 : 250;
      const remainingTime = Math.max(0, minDisplayTime - elapsed);

      if (remainingTime > 0) {
        hideTimeoutRef.current = setTimeout(() => {
          setIsNavigating(false);
          showTimeRef.current = 0;
          releaseScrollMomentum();
        }, remainingTime);
      } else {
        setIsNavigating(false);
        showTimeRef.current = 0;
        releaseScrollMomentum();
      }
    } else {
      setIsNavigating(false);
      releaseScrollMomentum();
    }
  }, [pathname, searchParams]);

  // Handle browser back/forward buttons (popstate)
  useEffect(() => {
    const handlePopState = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
      showTimeRef.current = 0;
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

          if (isAuthRoute(url.pathname)) {
            // For auth destinations, immediately halt momentum scrolling and show Infinity Loader
            haltScrollMomentum(600);
            showTimeRef.current = Date.now();
            setIsNavigating(true);
          } else {
            // Delay showing the loader by 120ms to prevent jitter on instantaneous/fast page transitions
            timeoutRef.current = setTimeout(() => {
              showTimeRef.current = Date.now();
              setIsNavigating(true);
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
