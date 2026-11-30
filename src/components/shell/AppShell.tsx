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
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC]">
      {/* Collapsible Sidebar across all app pages */}
      <DashboardSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Persistent Top Navigation Bar + Dynamic Page Canvas */}
      <div className="flex flex-1 flex-col min-w-0 h-screen overflow-hidden">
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
          className="flex-1 min-h-0 overflow-y-auto flex flex-col scroll-smooth [scrollbar-gutter:stable]"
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
