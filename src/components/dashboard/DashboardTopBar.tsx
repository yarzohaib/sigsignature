"use client";

import { useState, useRef, useEffect, useCallback, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getStoredAvatarUrl,
  getStoredRefreshToken,
  clearAuthSession,
  getStoredUser,
  AUTH_AVATAR_PREVIEW_KEY,
} from "@/app/lib/auth";
import { logoutUser, UserProfile } from "@/app/lib/api";
import { useOptionalUser } from "@/contexts/UserContext";
import { Skeleton } from "@/components/ui/Skeleton";
import { openOnboarding, hasAcknowledgedOnboarding, ONBOARDING_EVENT } from "@/lib/onboarding";

type TopBarProps = {
  userName?: string;
  userEmail?: string;
  avatarUrl?: string | null;
  notificationCount?: number;
  onOpenMobileMenu: () => void;
  onLogout?: () => void;
  isLoggingOut?: boolean;
};

export default function DashboardTopBar({
  userName,
  userEmail,
  avatarUrl,
  notificationCount = 0,
  onOpenMobileMenu,
  onLogout,
  isLoggingOut = false,
}: TopBarProps) {
  const router = useRouter();
  const optionalUser = useOptionalUser();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [internalLoggingOut, setInternalLoggingOut] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Stored user profile for fallback name, email, and subscription plan
  const [storedUser, setStoredUser] = useState<UserProfile | null>(() => getStoredUser());

  useEffect(() => {
    function handleUserUpdate(e: Event) {
      const customEvent = e as CustomEvent<UserProfile | null>;
      if (customEvent.detail !== undefined) {
        setStoredUser(customEvent.detail);
      }
    }
    window.addEventListener("sig_user_update", handleUserUpdate);
    return () => window.removeEventListener("sig_user_update", handleUserUpdate);
  }, []);

  const activeUser = optionalUser?.user || storedUser;
  const isPro = Boolean(
    activeUser?.isProTrialActive ||
    (activeUser?.proTrialUntil && new Date(activeUser.proTrialUntil).getTime() > Date.now())
  );

  const resolvedUserName =
    userName ||
    optionalUser?.displayName ||
    (storedUser
      ? [storedUser.firstName, storedUser.lastName].filter(Boolean).join(" ") ||
        storedUser.email?.split("@")[0]
      : "") ||
    "Member";

  const resolvedUserEmail = userEmail || optionalUser?.displayEmail || storedUser?.email || "";
  const userInitials = resolvedUserName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "M";

  // Avatar state resolved from props or localStorage, synchronized across pages
  const [storedAvatar, setStoredAvatar] = useState<string | null>(() => getStoredAvatarUrl());

  useEffect(() => {
    function handleAvatarUpdate(e: Event) {
      const customEvent = e as CustomEvent<string | null>;
      setStoredAvatar(customEvent.detail !== undefined ? customEvent.detail : getStoredAvatarUrl());
    }
    function handleUserUpdate(e: Event) {
      const customEvent = e as CustomEvent<UserProfile | null>;
      if (customEvent.detail) {
        setStoredAvatar(customEvent.detail.avatarUrl !== undefined ? customEvent.detail.avatarUrl : getStoredAvatarUrl());
      }
    }
    window.addEventListener("sig_avatar_update", handleAvatarUpdate);
    window.addEventListener("sig_user_update", handleUserUpdate);
    return () => {
      window.removeEventListener("sig_avatar_update", handleAvatarUpdate);
      window.removeEventListener("sig_user_update", handleUserUpdate);
    };
  }, []);

  const isExplicitlyRemoved =
    typeof window !== "undefined" &&
    localStorage.getItem(AUTH_AVATAR_PREVIEW_KEY) === "removed";

  const resolvedAvatar = isExplicitlyRemoved
    ? null
    : (avatarUrl || storedAvatar || optionalUser?.avatarUrl || null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  // Check if onboarding setup guide has been acknowledged / completed
  const guideUserId = optionalUser?.user?.id || getStoredUser()?.id || "";
  const mounted = useSyncExternalStore(
    useCallback(() => () => {}, []),
    useCallback(() => true, []),
    useCallback(() => false, []),
  );
  const isGuideAcknowledged = useSyncExternalStore(
    useCallback((onStoreChange) => {
      window.addEventListener(ONBOARDING_EVENT, onStoreChange);
      window.addEventListener("sig_count_update", onStoreChange);
      return () => {
        window.removeEventListener(ONBOARDING_EVENT, onStoreChange);
        window.removeEventListener("sig_count_update", onStoreChange);
      };
    }, []),
    useCallback(() => hasAcknowledgedOnboarding(guideUserId), [guideUserId]),
    useCallback(() => true, []),
  );

  const showSetupGuide = mounted && !isGuideAcknowledged;

  const handleInternalLogout = async () => {
    if (onLogout) {
      onLogout();
      return;
    }
    if (optionalUser?.logout) {
      setProfileDropdownOpen(false);
      await optionalUser.logout();
      return;
    }
    setInternalLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      await logoutUser(refreshToken || undefined);
    } catch (err) {
      console.warn("Logout error:", err);
    } finally {
      clearAuthSession();
      try {
        sessionStorage.setItem("sig_flash_toast", "You have been logged out successfully.");
      } catch {
        // Ignore
      }
      setProfileDropdownOpen(false);
      setInternalLoggingOut(false);
      router.replace("/login");
      router.refresh();
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(target)) {
        setProfileDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-[66px] w-full items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12 shrink-0 transition-all">
      {/* Left side: Mobile menu toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden cursor-pointer"
          aria-label="Open navigation menu"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Right: Notifications & User Profile */}
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {/* Setup guide button to reopen onboarding walkthrough */}
        {showSetupGuide && (
          <button
            type="button"
            onClick={() => openOnboarding()}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-brand hover:border-brand/40 cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            title="Reopen Getting Started walkthrough"
          >
            <svg className="h-3.5 w-3.5 text-[#245FD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="10 8 16 12 10 16 10 8" />
            </svg>
            <span>Setup guide</span>
          </button>
        )}

        {/* Notification Bell with Dropdown */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
            }}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition ${
              notificationsOpen
                ? "bg-slate-100 text-[#1E293B]"
                : "text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]"
            }`}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-haspopup="true"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {/* Active notification indicator: appears only when there is a new notification */}
            {notificationCount > 0 && (
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#245FD4] ring-2 ring-white" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {notificationsOpen && (
            <div className="absolute -right-14 sm:right-0 mt-2 w-[280px] sm:w-80 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl animate-in fade-in zoom-in-95 z-50">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3
                  className="text-sm font-bold text-[#1E293B]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Notifications
                </h3>
                {notificationCount > 0 ? (
                  <span className="rounded-full bg-[#245FD4]/10 px-2 py-0.5 text-[11px] font-semibold text-[#245FD4]">
                    {notificationCount} new
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                    0 new
                  </span>
                )}
              </div>

              {/* Empty state when zero notifications */}
              {notificationCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-[#94A3B8] mb-3">
                    <svg className="h-6 w-6 text-[#94A3B8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </div>
                  <p
                    className="text-sm font-semibold text-[#1E293B]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    No notifications yet
                  </p>
                  <p
                    className="mt-1 text-xs text-[#64748B] max-w-[220px]"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    We&apos;ll notify you when important updates, team activity, or alerts arrive.
                  </p>
                </div>
              ) : (
                <div className="py-4 text-center text-xs text-[#64748B]">
                  You have {notificationCount} unread {notificationCount === 1 ? "notification" : "notifications"}.
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Dropdown (Hidden on mobile < md to prevent visual clutter alongside hamburger menu) */}
        <div className="relative hidden md:block" ref={profileDropdownRef}>
          {!mounted || (optionalUser?.isLoadingUser && !optionalUser.user) ? (
            <div className="flex items-center gap-2.5 rounded-full py-1 pr-2.5 pl-1" aria-hidden="true">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <Skeleton className="hidden sm:inline-block h-4 w-20 rounded-md" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setProfileDropdownOpen((prev) => !prev)}
              aria-expanded={profileDropdownOpen}
              aria-haspopup="true"
              className="group flex items-center gap-3 rounded-full bg-[#F3F6FF] py-1.5 pr-3 pl-1.5 transition hover:bg-[#EAF0FF] focus:outline-none cursor-pointer"
              title="User menu"
              aria-label="User menu"
            >
              {/* Use the uploaded avatar when available, otherwise show the user's initials. */}
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ring-[3px] ring-[#245FD4] bg-slate-100 text-[11px] font-bold text-slate-600">
                {resolvedAvatar && failedUrl !== resolvedAvatar ? (
                  <Image
                    src={resolvedAvatar}
                    alt={resolvedUserName || "Profile avatar"}
                    width={64}
                    height={64}
                    unoptimized
                    onError={() => setFailedUrl(resolvedAvatar)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true">{userInitials}</span>
                )}
              </div>

              {/* User Name matching typography from Figma */}
              <span
                className="hidden sm:inline-block text-[#1E293B] font-bold text-[15px] transition group-hover:text-[#245FD4] truncate max-w-[140px] md:max-w-[180px]"
                title={resolvedUserName || undefined}
                style={{
                  fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
                  letterSpacing: "0%",
                  verticalAlign: "middle",
                }}
              >
                {resolvedUserName}
              </span>

              {/* Chevron indicator */}
              <svg
                className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                  profileDropdownOpen ? "rotate-180 text-[#245FD4]" : "group-hover:text-slate-600"
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
          )}

          {/* Profile Dropdown Menu */}
          {profileDropdownOpen && (
            <div className="absolute right-0 z-50 mt-3 w-[min(288px,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 p-1.5 text-left shadow-[0_18px_48px_-8px_rgba(15,23,42,0.16),0_4px_14px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md animate-in fade-in zoom-in-95">
              <div className="space-y-0.5">
                <Link
                  href="/settings#profile"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex min-h-10 items-center gap-3 rounded-2xl bg-slate-100/90 px-3 text-[15px] font-medium text-slate-900 transition hover:bg-slate-100"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  <svg
                    className="h-5 w-5 shrink-0 text-slate-900"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>Profile</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    openOnboarding();
                  }}
                  className="flex min-h-10 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <polygon points="10 8 16 12 10 16 10 8" />
                  </svg>
                  <span>Setup Guide</span>
                </button>

                <Link
                  href="/pricing?from=sidebar"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20" />
                    <path d="M6 15h3" />
                  </svg>
                  <span className="flex-1">Subscription</span>
                  {isPro && (
                    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#245FD4] bg-[#DBE7FF] px-2 py-1 text-xs font-semibold leading-none text-[#173B8F]">
                      <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M13 2 4 14h6l-1 8 11-13h-7l1-7z" />
                      </svg>
                      PRO
                    </span>
                  )}
                </Link>

              </div>

              <div className="my-2 border-t border-slate-200/80" />

              <div className="space-y-0.5">
                <Link
                  href="/help"
                  onClick={() => setProfileDropdownOpen(false)}
                  className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                  <span>Help center</span>
                </Link>

                <button
                  type="button"
                  onClick={handleInternalLogout}
                  disabled={isLoggingOut || internalLoggingOut}
                  className="flex min-h-10 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{isLoggingOut || internalLoggingOut ? "Signing out..." : "Sign out"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
