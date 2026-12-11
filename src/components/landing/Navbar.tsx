"use client";

import { useState, useEffect, useRef, useSyncExternalStore, useMemo, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { UserProfile, getCurrentUser, logoutUser } from "@/app/lib/api";
import SignOutConfirmModal from "@/components/common/SignOutConfirmModal";
import {
  getStoredUser,
  getStoredToken,
  setStoredUser,
  getStoredRefreshToken,
  clearAuthSession,
} from "@/app/lib/auth";
import { haltScrollMomentum } from "@/lib/momentumScroll";

import ScrollLock from "@/components/common/ScrollLock";
function subscribeAuthEvents(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("sig_user_update", callback);
  window.addEventListener("sig_avatar_update", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sig_user_update", callback);
    window.removeEventListener("sig_avatar_update", callback);
    window.removeEventListener("storage", callback);
  };
}

function getAuthSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    const token = localStorage.getItem("sig_access_token") || "";
    const rawUser = localStorage.getItem("sig_user") || "";
    const avatar = localStorage.getItem("sig_user_avatar_preview") || "";
    return `${token}:::${rawUser}:::${avatar}`;
  } catch {
    return "";
  }
}

function getAuthServerSnapshot(): string {
  return "";
}

// Hydration-safe "are we on the client yet" flag.
// During the initial hydration React uses the server snapshot (false), so the
// markup matches the server HTML. On later client-side mounts (route changes)
// it reads the client snapshot (true) immediately, so there is no header pop-in.
const noopSubscribe = () => () => {};
const getHydratedSnapshot = () => true;
const getHydratedServerSnapshot = () => false;

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidePill, setHidePill] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const authHydrated = useSyncExternalStore(
    noopSubscribe,
    getHydratedSnapshot,
    getHydratedServerSnapshot
  );

  const buttonRef = useRef<HTMLButtonElement>(null);
  const prevOpenRef = useRef(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const handleESignatureNavClick = () => {
    if (pathname === "/e-signature") {
      window.dispatchEvent(new Event("reset-esignature-flow"));
    }
  };

  const isNavActive = (href: string) => {
    if (href === "/blog") return pathname === href || pathname.startsWith(`${href}/`);
    if (href === "/templates") {
      return pathname === "/templates" || pathname.startsWith("/templates/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const desktopNavClass = (href: string) =>
    `font-body text-[13.5px] lg:text-[14.5px] xl:text-[15px] 3xl:text-[17px] font-semibold transition-colors duration-150 min-h-[40px] lg:min-h-[44px] flex items-center rounded-full border px-2.5 lg:px-3 py-1.5 whitespace-nowrap shrink-0 ${
      isNavActive(href)
        ? "border-[#245FD4]/20 bg-[#EBF2FE] text-[#245FD4] shadow-xs"
        : "border-transparent text-slate-600 hover:text-[#245FD4]"
    }`;

  const mobileNavClass = (href: string) =>
    `flex min-h-[48px] items-center rounded-full border border-transparent px-4 font-body text-base font-semibold transition-colors duration-150 ${
      isNavActive(href)
        ? "bg-[#EBF2FE] border-[#245FD4]/20 text-[#245FD4]"
        : "text-slate-800 hover:text-[#245FD4]"
    }`;

  // Synchronize auth state with localStorage and custom window events
  const authRaw = useSyncExternalStore(
    subscribeAuthEvents,
    getAuthSnapshot,
    getAuthServerSnapshot
  );

  const { user, avatarUrl } = useMemo(() => {
    if (!authRaw) return { user: null, avatarUrl: null };
    const parts = authRaw.split(":::");
    const token = parts[0];
    const userStr = parts[1];
    const avatar = parts[2] || null;
    if (!token || !userStr) return { user: null, avatarUrl: null };
    try {
      const parsedUser = JSON.parse(userStr) as UserProfile;
      return {
        user: parsedUser,
        avatarUrl: avatar || parsedUser.avatarUrl || null,
      };
    } catch {
      return { user: null, avatarUrl: null };
    }
  }, [authRaw]);

  const isPro = Boolean(
    user?.isProTrialActive ||
    (user?.proTrialUntil && new Date(user.proTrialUntil).getTime() > Date.now())
  );

  function handleBrandClick(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (window.location.pathname !== "/") return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    event.preventDefault();
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: shouldReduceMotion ? "auto" : "smooth",
    });
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  // Validate session with backend in background
  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;

    getCurrentUser()
      .then((freshUser) => {
        const currentStored = getStoredUser();
        if (JSON.stringify(freshUser) !== JSON.stringify(currentStored)) {
          setStoredUser(freshUser);
        }
      })
      .catch(() => {
        clearAuthSession();
      });
  }, []);

  // Close desktop user dropdown on click outside or Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setUserDropdownOpen(false);
      }
    }
    if (userDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userDropdownOpen]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      await logoutUser(refreshToken || undefined);
    } catch (err) {
      console.warn("Logout error:", err);
    } finally {
      clearAuthSession();
      setUserDropdownOpen(false);
      setIsLoggingOut(false);
      try {
        sessionStorage.setItem("sig_flash_toast", "You have been logged out successfully.");
      } catch {
        // Ignore
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("sig_flash_toast", {
            detail: "You have been logged out successfully.",
          })
        );
      }
      router.refresh();
    }
  }

  const displayName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email.split("@")[0]
    : "";
  const displayEmail = user?.email || "";
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const hasValidAvatar = Boolean(avatarUrl && failedUrl !== avatarUrl);

  const userInitials = useMemo(() => {
    if (!displayName) return "M";
    return (
      displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "M"
    );
  }, [displayName]);

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const nextScrolled = currentScrollY > 20;
          setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

          // Fast scroll down detection below md
          const deltaY = currentScrollY - lastScrollY;
          if (deltaY > 10 && currentScrollY > 60) {
            setHidePill(true);
          } else if (deltaY < -4 || currentScrollY <= 20) {
            setHidePill(false);
          }

          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close when viewport expands past md breakpoint (768px)
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setMobileMenuOpen(false);
      }
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Close on Escape key press
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // Return focus to the hamburger button when mobile menu closes
  useEffect(() => {
    if (prevOpenRef.current && !mobileMenuOpen) {
      buttonRef.current?.focus();
    }
    prevOpenRef.current = mobileMenuOpen;
  }, [mobileMenuOpen]);

  // Smooth anchor scrolling on landing page
  const handleNavAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
    align: ScrollLogicalPosition = "start"
  ) => {
    if (typeof window === "undefined") return;

    if (window.location.pathname !== "/" && window.location.pathname !== "") {
      return;
    }

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    e.preventDefault();
    setMobileMenuOpen(false);

    if (targetId === "pricing") {
      const cardsEl = document.getElementById("pricing-cards") || document.getElementById("pricing");
      if (cardsEl) {
        cardsEl.scrollIntoView({ behavior: "smooth", block: "center" });
        history.pushState(null, "", "pricing");
        return;
      }
    }

    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: align });
      history.pushState(null, "", `#${targetId}`);
    }
  };

  // Align hash anchor smoothly on direct load or hashchange
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash === "pricing") {
        const cardsEl = document.getElementById("pricing-cards") || document.getElementById("pricing");
        if (cardsEl) {
          cardsEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      } else if (hash === "features" || hash === "how-it-works") {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    };

    const timer1 = setTimeout(handleHash, 100);
    const timer2 = setTimeout(handleHash, 500);
    window.addEventListener("load", handleHash);
    window.addEventListener("hashchange", handleHash);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      window.removeEventListener("load", handleHash);
      window.removeEventListener("hashchange", handleHash);
    };
  }, []);

  return (
    <>
      {/* =========================================================================
          1. MOBILE FLOATING PILL (< 1024px lg)
          - Inset 12px from top & sides (+ safe-area insets)
          - Fully rounded, translucent backdrop-blur pill
          - Subtle at top, opaque with soft shadow after >8px scroll
          - 44px tap target hamburger button (no border)
          - Animated fade/scale dropdown panel (180ms)
         ========================================================================= */}
      <div
        className={`fixed z-50 lg:hidden pointer-events-none transition-transform duration-300 ease-out ${
          hidePill && !mobileMenuOpen ? "-translate-y-28" : "translate-y-0"
        }`}
        style={{
          top: "calc(12px + env(safe-area-inset-top, 0px))",
          left: "calc(12px + env(safe-area-inset-left, 0px))",
          right: "calc(12px + env(safe-area-inset-right, 0px))",
        }}
      >
        <div
          className={`pointer-events-auto flex h-[52px] w-full items-center justify-between rounded-full px-4 transition-all duration-300 ease-out ${
            scrolled || mobileMenuOpen
              ? "border border-slate-200/80 bg-white/95 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md"
              : "border border-white/40 bg-white/50 shadow-none backdrop-blur-sm"
          }`}
        >
          {/* Mobile Logo & Wordmark */}
          <Link
            href="/"
            onClick={(event) => {
              handleBrandClick(event);
              setMobileMenuOpen(false);
            }}
            className="flex min-h-[44px] min-w-[44px] items-center gap-2 transition hover:opacity-90"
            data-intro-logo
          >
            <Image
              src="/logo.svg"
              alt="Sig Signature logo"
              width={40}
              height={22}
              className="h-6 w-auto"
              priority
              data-intro-mark
            />
            <span data-intro-text className="font-heading text-base font-semibold text-[#022977]">
              Sig Signature
            </span>
          </Link>

          {/* Mobile Right: Hamburger Toggle (Avatar is hidden on mobile pill to avoid crowding; full profile is inside menu drawer) */}
          <div className="flex items-center gap-2">
            {/* Mobile Hamburger Toggle (44px tap target, borderless) */}
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-panel"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="flex h-11 w-11 items-center justify-center rounded-full text-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand hover:bg-black/5 active:bg-black/10"
            >
              {mobileMenuOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Panel: 24px radius, soft shadow, 180ms fade & scale */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-panel"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="pointer-events-auto mt-2.5 max-h-[calc(100dvh-6rem)] w-full overflow-y-auto overscroll-contain rounded-[24px] border border-slate-200/80 bg-white/95 p-3.5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] backdrop-blur-xl"
            >
              {/* Lock page scroll while the menu is open; the menu itself can still scroll */}
              <ScrollLock />
              <nav className="flex flex-col">
                <Link
                  href="/e-signature"
                  onClick={() => {
                    handleESignatureNavClick();
                    setMobileMenuOpen(false);
                  }}
                  className={mobileNavClass("/e-signature")}
                >
                  E-Signature
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/about")}
                >
                  About Us
                </Link>
                <Link
                  href="/team"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/team")}
                >
                  Our Team
                </Link>
                <Link
                  href="/blog"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/blog")}
                >
                  Blog
                </Link>
                <Link
                  href="/use-cases"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/use-cases")}
                >
                  Use Cases
                </Link>
                <Link
                  href="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/pricing")}
                >
                  Pricing
                </Link>
                <Link
                  href="/templates"
                  onClick={() => setMobileMenuOpen(false)}
                  className={mobileNavClass("/templates")}
                >
                  Templates
                </Link>

                {!authHydrated ? (
                  <div aria-hidden="true" className="mt-2.5 h-12 border-t border-slate-200/80 pt-3" />
                ) : user ? (
                  <div className="mt-2.5 flex flex-col gap-2 border-t border-slate-200/80 pt-3">
                    {/* User Credentials Card */}
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50/80 p-3 border border-slate-100">
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-brand/30 bg-slate-100 text-xs font-bold text-slate-700">
                        {hasValidAvatar ? (
                          <Image
                            src={avatarUrl!}
                            alt={displayName || "Profile photo"}
                            width={40}
                            height={40}
                            unoptimized
                            onError={() => avatarUrl && setFailedUrl(avatarUrl)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span aria-hidden="true">{userInitials}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="font-heading text-sm font-bold text-slate-900 truncate"
                          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                        >
                          {displayName}
                        </p>
                        <p
                          className="font-body text-xs text-slate-500 truncate"
                          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                          title={displayEmail}
                        >
                          {displayEmail}
                        </p>
                      </div>
                    </div>

                    <Link
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-body text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand"
                    >
                      <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                      </svg>
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/settings#profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-body text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand"
                    >
                      <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/pricing?from=sidebar"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-body text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand"
                    >
                      <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <path d="M2 10h20" />
                        <path d="M6 15h3" />
                      </svg>
                      <span className="flex-1">Subscription</span>
                      {isPro && (
                        <span className="shrink-0 inline-flex items-center gap-1 rounded-lg border-2 border-[#245FD4] bg-[#DBE7FF] px-2 py-1 text-xs font-semibold leading-none text-[#173B8F]">
                          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M13 2 4 14h6l-1 8 11-13h-7l1-7z" />
                          </svg>
                          PRO
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/help"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-body text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 hover:text-brand"
                    >
                      <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                      </svg>
                      <span>Help Center</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setIsSignOutModalOpen(true);
                      }}
                      disabled={isLoggingOut}
                      className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/60 px-3 text-left font-body text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-100/80 active:scale-98 disabled:opacity-60 cursor-pointer"
                    >
                      <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-2.5 flex flex-col gap-2 border-t border-slate-200/80 pt-3">
                    <Link
                      href="/login"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        haltScrollMomentum(600);
                      }}
                      className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#C1C1C1] font-body text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      Log In
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        haltScrollMomentum(600);
                      }}
                      className="flex min-h-[48px] items-center justify-center rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] font-body text-sm font-semibold text-white shadow-sm transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      Start Free
                    </Link>
                  </div>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Backdrop for Outside Click */}
      {mobileMenuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px] transition-opacity lg:hidden"
        />
      )}

      {/* =========================================================================
          2. DESKTOP NAVBAR (>= 1024px lg)
          - Sticky scroll container with dynamic backdrop blur and border
         ========================================================================= */}
      <header
        className={`sticky top-0 z-50 hidden w-full lg:block transition-[background-color,border-color,box-shadow] duration-200 ease-in-out ${
          scrolled
            ? "bg-white/95 border-b border-slate-200/80 shadow-xs"
            : "bg-transparent border-b border-transparent"
        }`}
      >

        <div className="mx-auto flex h-16 sm:h-18 items-center justify-between px-4 sm:px-6 lg:px-8 max-w-[1440px] xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
          {/* Brand Logo pointing back to landing page */}
          <Link
            href="/"
            onClick={handleBrandClick}
            className="flex items-center gap-2.5 transition hover:opacity-90 min-h-[44px] min-w-[44px]"
            data-intro-logo
          >
            <Image
              src="/logo.svg"
              alt="Sig Signature logo"
              width={48}
              height={26}
              className="h-7 w-auto sm:h-8"
              priority
              data-intro-mark
            />
            <span data-intro-text className="font-heading text-lg font-semibold sm:text-xl 3xl:text-2xl text-[#022977]">
              Sig Signature
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="flex items-center gap-0.5 xl:gap-1.5 2xl:gap-2">
            <Link
              href="/e-signature"
              onClick={handleESignatureNavClick}
              className={desktopNavClass("/e-signature")}
            >
              E-Signature
            </Link>
            <Link
              href="/about"
              className={desktopNavClass("/about")}
            >
              About Us
            </Link>
            <Link
              href="/team"
              className={desktopNavClass("/team")}
            >
              Our Team
            </Link>
            <Link
              href="/blog"
              className={desktopNavClass("/blog")}
            >
              Blog
            </Link>
            <Link
              href="/use-cases"
              className={desktopNavClass("/use-cases")}
            >
              Use Cases
            </Link>
            <Link
              href="/pricing"
              className={desktopNavClass("/pricing")}
            >
              Pricing
            </Link>
            <Link
              href="/templates"
              className={desktopNavClass("/templates")}
            >
              Templates
            </Link>
          </nav>

          {/* Desktop Action Buttons / User Menu */}
          {!authHydrated ? (
            <div aria-hidden="true" className="h-11 w-[180px]" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                aria-expanded={userDropdownOpen}
                aria-haspopup="true"
                className="group flex items-center gap-2.5 bg-transparent py-1.5 px-1 transition hover:opacity-90 active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-full cursor-pointer"
              >
                {/* User Avatar Photo or Dynamic Initials */}
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-brand/20 bg-slate-100 text-[11px] font-bold text-slate-700 transition group-hover:ring-brand">
                  {hasValidAvatar ? (
                    <Image
                      src={avatarUrl!}
                      alt={displayName || "Profile photo"}
                      width={32}
                      height={32}
                      unoptimized
                      onError={() => avatarUrl && setFailedUrl(avatarUrl)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span aria-hidden="true">{userInitials}</span>
                  )}
                </div>

                {/* Name */}
                <span
                  className="font-heading text-sm font-semibold text-slate-900 transition group-hover:text-brand max-w-[150px] truncate text-left"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  {displayName}
                </span>

                {/* Chevron icon */}
                <svg
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    userDropdownOpen ? "rotate-180 text-brand" : "group-hover:text-slate-600"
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

              {/* Dropdown Menu */}
              <AnimatePresence>
                {userDropdownOpen && (
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                    animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className="absolute right-0 top-full mt-2 w-max min-w-[220px] max-w-[calc(100vw-32px)] rounded-3xl border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_18px_48px_-8px_rgba(15,23,42,0.16),0_4px_14px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md z-50 text-left"
                  >
                    <div className="space-y-0.5">
                      <Link
                        href="/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="7" height="7" rx="1.5" />
                          <rect x="14" y="3" width="7" height="7" rx="1.5" />
                          <rect x="14" y="14" width="7" height="7" rx="1.5" />
                          <rect x="3" y="14" width="7" height="7" rx="1.5" />
                        </svg>
                        <span>Dashboard</span>
                      </Link>
                      <Link
                        href="/settings#profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        <svg className="h-5 w-5 shrink-0 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                        <span>My Profile</span>
                      </Link>

                      <Link
                        href="/pricing?from=sidebar"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="2" y="5" width="20" height="14" rx="2" />
                          <path d="M2 10h20" />
                          <path d="M6 15h3" />
                        </svg>
                        <span className="flex-1 whitespace-nowrap">Subscription</span>
                        {isPro && (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-lg border-2 border-[#245FD4] bg-[#DBE7FF] px-2 py-1 text-xs font-semibold leading-none text-[#173B8F]">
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
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex min-h-10 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium text-slate-700 transition hover:bg-slate-100"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <span>Help Center</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setIsSignOutModalOpen(true);
                        }}
                        disabled={isLoggingOut}
                        className="flex min-h-10 w-full items-center gap-3 rounded-2xl px-3 text-left text-[15px] font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                          <polyline points="16 17 21 12 16 7" />
                          <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex items-center gap-6">
              <Link
                href="/login"
                onClick={() => haltScrollMomentum(600)}
                className="font-body text-[15px] 3xl:text-[17px] font-normal text-[#000000] transition hover:text-brand min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                onClick={() => haltScrollMomentum(600)}
                className="rounded-full bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-6 py-2.5 min-h-[44px] inline-flex items-center justify-center font-body text-sm 3xl:text-base font-semibold text-white shadow-none transition hover:opacity-95"
              >
                Start Free
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Sign Out Confirmation Modal */}
      <SignOutConfirmModal
        isOpen={isSignOutModalOpen}
        isSigningOut={isLoggingOut}
        onClose={() => setIsSignOutModalOpen(false)}
        onConfirm={async () => {
          await handleLogout();
          setIsSignOutModalOpen(false);
        }}
      />
    </>
  );
}
