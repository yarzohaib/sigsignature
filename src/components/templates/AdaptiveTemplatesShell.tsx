"use client";

import React, { useSyncExternalStore, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AppShell from "@/components/shell/AppShell";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

function subscribeAuthEvents(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("sig_user_update", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sig_user_update", callback);
    window.removeEventListener("storage", callback);
  };
}

function getAuthSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const token =
      localStorage.getItem("sig_access_token") ||
      (document.cookie.includes("sig_token=") ? "cookie_present" : "");
    const user = localStorage.getItem("sig_user");
    return Boolean(token && (user || token === "cookie_present"));
  } catch {
    return false;
  }
}

function getAuthServerSnapshot(): boolean {
  // Always default to public guest layout during SSR / static generation for SEO
  return false;
}

function AdaptiveTemplatesLayoutInner({
  children,
  isAuthenticated,
}: {
  children: React.ReactNode;
  isAuthenticated: boolean;
}) {
  const searchParams = useSearchParams();
  const isSidebarNav = searchParams?.get("from") === "sidebar";

  // Authenticated users navigating from within dashboard sidebar see AppShell (with sidebar).
  // When navigating via public Navbar (or unauthenticated), render clean public layout (no sidebar).
  if (isAuthenticated && isSidebarNav) {
    return <AppShell>{children}</AppShell>;
  }

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
      {/* Background ambient lighting matching Figma design system across marketing pages */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1000px] overflow-hidden"
      >
        <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-50 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
        <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-50 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
      </div>

      <Navbar />
      <div className="flex-1 w-full pt-20 sm:pt-24 lg:pt-0 flex flex-col">
        {children}
      </div>
      {/* Full-width horizontal divider line above Footer */}
      <div className="w-full border-t border-[#D7D7D7]" />
      <Footer />
    </div>
  );
}

export default function AdaptiveTemplatesShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAuthenticated = useSyncExternalStore(
    subscribeAuthEvents,
    getAuthSnapshot,
    getAuthServerSnapshot
  );

  return (
    <Suspense
      fallback={
        <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1000px] overflow-hidden"
          >
            <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-50 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
            <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-50 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
          </div>

          <Navbar />
          <div className="flex-1 w-full pt-16 md:pt-0 flex flex-col">
            {children}
          </div>
          <div className="w-full border-t border-[#D7D7D7]" />
          <Footer />
        </div>
      }
    >
      <AdaptiveTemplatesLayoutInner isAuthenticated={isAuthenticated}>
        {children}
      </AdaptiveTemplatesLayoutInner>
    </Suspense>
  );
}
