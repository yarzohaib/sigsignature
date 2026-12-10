"use client";

import React, { useState, Suspense } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardTopBar from "@/components/dashboard/DashboardTopBar";
import GettingStartedModal from "@/components/dashboard/GettingStartedModal";
import { UserProvider, useOptionalUser } from "@/contexts/UserContext";
import { SidebarProvider } from "@/contexts/SidebarContext";
import { getStoredUser } from "@/app/lib/auth";

function AppShellContent({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
