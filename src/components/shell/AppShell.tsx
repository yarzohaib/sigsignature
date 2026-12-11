"use client";

import React, { useState, Suspense, useEffect, useRef, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardTopBar from "@/components/dashboard/DashboardTopBar";
import GettingStartedModal from "@/components/dashboard/GettingStartedModal";
import { UserProvider, useOptionalUser } from "@/contexts/UserContext";
import { SidebarProvider } from "@/contexts/SidebarContext";
import { getStoredUser } from "@/app/lib/auth";

// Set when a link in the open mobile drawer starts a navigation. Pricing, Help and
// Templates mount their own AppShell, so the new shell reads this to start with the
// drawer open and slide it away, matching navigation within the same shell.
const DRAWER_NAV_KEY = "sig_drawer_nav";
const DRAWER_NAV_MAX_AGE_MS = 5000;
// Never leave the drawer open if a navigation stalls.
const DRAWER_NAV_TIMEOUT_MS = 4000;

function hasFreshDrawerNavFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const at = Number(sessionStorage.getItem(DRAWER_NAV_KEY));
    return (
      at > 0 &&
      Date.now() - at < DRAWER_NAV_MAX_AGE_MS &&
      !window.matchMedia("(min-width: 1024px)").matches
    );
  } catch {
    return false;
  }
}

function clearDrawerNavFlag() {
  try {
    sessionStorage.removeItem(DRAWER_NAV_KEY);
  } catch {}
}

function AppShellContent({ children }: { children: React.ReactNode }) {
  // A shell mounted by a drawer navigation starts with the drawer open (no animation),
  // exactly where the previous shell left it.
  const [startedOpen] = useState(hasFreshDrawerNavFlag);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(startedOpen);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const navTimeoutRef = useRef<number | null>(null);
  const mountedRouteRef = useRef(routeKey);

  const clearNavTimeout = () => {
    if (navTimeoutRef.current !== null) {
      window.clearTimeout(navTimeoutRef.current);
      navTimeoutRef.current = null;
    }
  };

  // Drawer link tapped: keep the drawer open over the current page until the new
  // page renders (below), instead of revealing the old page first.
  const handleNavigateMobile = useCallback(() => {
    try {
      sessionStorage.setItem(DRAWER_NAV_KEY, String(Date.now()));
    } catch {
      // Storage unavailable: the shell still closes the drawer on route change.
    }
    clearNavTimeout();
    navTimeoutRef.current = window.setTimeout(() => {
      navTimeoutRef.current = null;
      setMobileMenuOpen(false);
    }, DRAWER_NAV_TIMEOUT_MS);
  }, []);

  // The new page is showing: slide the drawer away.
  useEffect(() => {
    if (mountedRouteRef.current === routeKey) return;
    mountedRouteRef.current = routeKey;
    clearNavTimeout();
    clearDrawerNavFlag();
    setMobileMenuOpen(false);
  }, [routeKey]);

  // Shell mounted by a drawer navigation (Pricing, Help, Templates): once the new page
  // has painted under the open drawer, slide the drawer away.
  useEffect(() => {
    clearDrawerNavFlag();
    if (!startedOpen) return;
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => setMobileMenuOpen(false));
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [startedOpen]);

  useEffect(() => clearNavTimeout, []);
  const optionalUser = useOptionalUser();
  const userId = optionalUser?.user?.id || getStoredUser()?.id || "";

  return (
    // The document itself never scrolls, so the mobile browser's address bar never
    // shows/hides on scroll or navigation (that resize made pages jump between routes).
    // Desktop (lg+): header fixed above an inner scroll area, as before.
    // Mobile/tablet: the shell is exactly the visible viewport (dvh, not 100vh, which is
    // taller than the visible area and made the page and the inner area both scroll);
    // header and content scroll together in one area so the header scrolls fully away.
    <div className="flex h-dvh overflow-hidden bg-[#F8FAFC] lg:h-screen">
      {/* Collapsible Sidebar across all app pages */}
      <DashboardSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigateMobile={handleNavigateMobile}
      />

      {/* Persistent Top Navigation Bar + Dynamic Page Canvas */}
      <div
        data-scroll-container
        className="flex flex-1 flex-col min-w-0 overflow-y-auto overscroll-contain lg:h-screen lg:overflow-hidden lg:overscroll-auto"
      >
        <DashboardTopBar
          avatarUrl={optionalUser?.avatarUrl || undefined}
          userName={optionalUser?.displayName}
          userEmail={optionalUser?.displayEmail}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Page Scroll Canvas */}
        <div
          id="app-scroll-container"
          data-scroll-container
          className="flex-1 flex flex-col shrink-0 lg:shrink lg:min-h-0 lg:overflow-y-auto lg:scroll-smooth lg:[scrollbar-gutter:stable]"
        >
          {/* Pages that suspend while loading (code or data) wait here, so the
              sidebar and header stay on screen instead of the whole shell blanking. */}
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </div>

      {/* Global Getting Started / Onboarding Modal accessible across all app screens */}
      {userId && <GettingStartedModal userId={userId} />}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <SidebarProvider>
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
          <AppShellContent>{children}</AppShellContent>
        </Suspense>
      </SidebarProvider>
    </UserProvider>
  );
}

export default AppShell;
