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
    // Desktop (lg+): fixed-height shell with an inner scroll area, as before.
    // Mobile/tablet: the page itself scrolls (no nested scroll area). Nested scrolling
    // inside a 100vh shell fought the mobile browser toolbar and caused scroll jitter.
    <div className="flex min-h-dvh bg-[#F8FAFC] lg:h-screen lg:min-h-0 lg:overflow-hidden">
      {/* Collapsible Sidebar across all app pages */}
      <DashboardSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Persistent Top Navigation Bar + Dynamic Page Canvas */}
      <div className="flex flex-1 flex-col min-w-0 lg:h-screen lg:overflow-hidden">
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
          className="flex-1 flex flex-col lg:min-h-0 lg:overflow-y-auto lg:scroll-smooth lg:[scrollbar-gutter:stable]"
        >
          {children}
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
