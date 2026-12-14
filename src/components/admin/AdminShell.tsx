"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AdminLink as Link, useAdminHref, useAdminPathname } from "./AdminRouting";
import { ApiError, logoutUser } from "@/app/lib/api";
import { clearAuthSession, getStoredRefreshToken, getStoredToken } from "@/app/lib/auth";
import { adminApi } from "@/lib/admin/api";
import { fullName, timeAgo } from "@/lib/admin/format";
import type { AdminMe, AdminNotification, AdminPermission } from "@/lib/admin/types";
import { AdminContext, ROLE_LABELS } from "./AdminContext";
import { Avatar, Badge, Button, ButtonLink, PageSkeleton, Skeleton, Spinner, cx } from "./ui";
import {
  IconActivity,
  IconBell,
  IconBlog,
  IconDashboard,
  IconExternal,
  IconHome,
  IconInbox,
  IconLogout,
  IconMenu,
  IconPage,
  IconPlug,
  IconSettings,
  IconShield,
  IconSignature,
  IconTeam,
  IconTemplate,
  IconUser,
  IconUsers,
  IconX,
} from "./icons";

import ScrollLock from "@/components/common/ScrollLock";
interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  permission?: AdminPermission;
  /** alternative permission that also grants the item */
  anyOf?: AdminPermission[];
  badge?: "inbox" | "notifications";
}

const NAV: { section: string; items: NavItem[] }[] = [
  { section: "Overview", items: [{ href: "/admin", label: "Dashboard", icon: IconDashboard, permission: "dashboard.view" }] },
  {
    section: "Management",
    items: [
      { href: "/admin/users", label: "Users", icon: IconUsers, permission: "users.view" },
      { href: "/admin/signatures", label: "Signatures", icon: IconSignature, permission: "signatures.manage" },
      { href: "/admin/teams", label: "Teams", icon: IconTeam, permission: "teams.manage" },
      { href: "/admin/integrations", label: "Integrations", icon: IconPlug, permission: "integrations.manage" },
    ],
  },
  {
    section: "Content",
    items: [
      { href: "/admin/templates", label: "Templates", icon: IconTemplate, permission: "content.manage" },
      { href: "/admin/blog", label: "Blog", icon: IconBlog, permission: "content.manage" },
      { href: "/admin/pages", label: "Pages & Content", icon: IconPage, permission: "content.manage" },
    ],
  },
  {
    section: "Operations",
    items: [
      { href: "/admin/inbox", label: "Inbox", icon: IconInbox, permission: "inbox.manage", badge: "inbox" },
      { href: "/admin/logs", label: "Activity & Logs", icon: IconActivity, permission: "logs.view" },
      { href: "/admin/notifications", label: "Notifications", icon: IconBell, permission: "notifications.view", badge: "notifications" },
    ],
  },
  {
    section: "System",
    items: [
      { href: "/admin/settings", label: "System Settings", icon: IconSettings, anyOf: ["settings.manage", "admins.manage"] },
      { href: "/admin/profile", label: "My Account", icon: IconUser },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((s) => s.items);

function itemAllowed(item: NavItem, can: (p: AdminPermission) => boolean) {
  if (item.anyOf) return item.anyOf.some(can);
  return item.permission ? can(item.permission) : true;
}

function matchItem(pathname: string): NavItem | undefined {
  // Longest matching prefix wins ("/admin" only matches exactly).
  return [...ALL_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname === i.href || pathname.startsWith(`${i.href}/`)));
}

type Status = { kind: "loading" } | { kind: "ready"; me: AdminMe } | { kind: "forbidden" } | { kind: "error"; message: string };

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  // Browser path ("/users" on the admin host) for the login round-trip; canonical
  // "/admin/users" form for nav matching.
  const browserPath = usePathname() || "/";
  const pathname = useAdminPathname();
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inboxCount, setInboxCount] = useState(0);
  const [latest, setLatest] = useState<AdminNotification[]>([]);
  const [alerts, setAlerts] = useState<AdminNotification[]>([]);

  const load = useCallback(async () => {
    if (!getStoredToken() && !getStoredRefreshToken()) {
      router.replace(`/login?redirect=${encodeURIComponent(browserPath)}`);
      return;
    }
    try {
      const me = await adminApi.me();
      setStatus({ kind: "ready", me });
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 401) {
        clearAuthSession();
        router.replace(`/login?redirect=${encodeURIComponent(browserPath)}`);
        return;
      }
      if (err instanceof ApiError && err.statusCode === 403) {
        setStatus({ kind: "forbidden" });
        return;
      }
      setStatus({ kind: "error", message: err instanceof Error ? err.message : "Failed to load the admin panel." });
    }
    // Only on first mount; navigation inside the panel doesn't need a re-check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Async fetch; state is only set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const me = status.kind === "ready" ? status.me : null;
  const can = useCallback((p: AdminPermission) => Boolean(me && (me.role === "superadmin" || me.permissions.includes(p))), [me]);

  const refreshNotifications = useCallback(async () => {
    if (!me || !can("notifications.view")) return;
    try {
      const res = await adminApi.notifications({ limit: 6 });
      setUnreadCount(res.unreadCount);
      setLatest(res.items);
      setAlerts(res.alerts);
      setInboxCount(res.inboxUnread || 0);
    } catch {
      // Non-fatal: the bell just stays as it was.
    }
  }, [me, can]);

  useEffect(() => {
    if (!me) return;
    // Async poll; state is only set once the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshNotifications();
    const t = setInterval(refreshNotifications, 60_000);
    return () => clearInterval(t);
  }, [me, refreshNotifications]);

  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    setMobileOpen(false);
  }

  const ctx = useMemo(
    () =>
      me
        ? {
            me,
            can,
            setPreferences: (preferences: AdminMe["preferences"]) => setStatus({ kind: "ready", me: { ...me, preferences } }),
            updateMe: (patch: Partial<Pick<AdminMe, "firstName" | "lastName" | "avatarUrl">>) => setStatus({ kind: "ready", me: { ...me, ...patch } }),
            unreadCount,
            refreshNotifications,
            inboxCount,
          }
        : null,
    [me, can, unreadCount, refreshNotifications, inboxCount]
  );

  if (status.kind === "loading") {
    return (
      <ShellSkeleton />
    );
  }

  if (status.kind === "forbidden" || status.kind === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FB] p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E4E9F2] bg-white p-8 text-center shadow-sm">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FC] text-[#245FD4]">
            <IconShield size={22} />
          </span>
          <h1 className="font-heading text-lg font-semibold text-[#101B30]">
            {status.kind === "forbidden" ? "Admin access required" : "Couldn't open the admin panel"}
          </h1>
          <p className="mt-2 font-body text-sm text-[#64748B]">
            {status.kind === "forbidden"
              ? "Your account doesn't have access to the Sig Signature Admin Panel. Ask a super admin to grant you a role."
              : status.message}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {status.kind === "error" && (
              <Button variant="secondary" onClick={() => { setStatus({ kind: "loading" }); load(); }}>
                Try again
              </Button>
            )}
            <ButtonLink href="/dashboard">Go to my dashboard</ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  const current = matchItem(pathname);
  const allowed = !current || itemAllowed(current, can);

  return (
    <AdminContext.Provider value={ctx}>
      <div className="relative flex h-dvh overflow-hidden bg-[#F5F7FB] font-body">
        <Sidebar me={status.me} can={can} pathname={pathname} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} unread={unreadCount} inbox={inboxCount} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            me={status.me}
            current={current}
            onMenu={() => setMobileOpen(true)}
            unread={unreadCount}
            latest={latest}
            alerts={alerts}
            canNotify={can("notifications.view")}
            onMarkAll={async () => {
              await adminApi.markRead({ all: true }).catch(() => {});
              refreshNotifications();
            }}
            onOpenNotification={async (n) => {
              if (!n.isSystem && !n.isRead) {
                await adminApi.markRead({ ids: [n.id] }).catch(() => {});
                refreshNotifications();
              }
            }}
          />
          <main id="admin-main" data-scroll-container className="admin-scroll relative min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              {allowed ? (
                <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
              ) : (
                <div className="rounded-2xl border border-[#E4E9F2] bg-white p-10 text-center">
                  <h1 className="font-heading text-lg font-semibold text-[#101B30]">No access to this section</h1>
                  <p className="mt-2 font-body text-sm text-[#64748B]">
                    Your role ({ROLE_LABELS[status.me.role]}) can&apos;t open {current?.label}. Ask a super admin if you need it.
                  </p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

/** First-load placeholder that mirrors the real shell (sidebar, top bar, page). */
function ShellSkeleton() {
  const groups = [1, 4, 3, 3, 2];
  return (
    <div className="relative flex h-dvh overflow-hidden bg-[#F5F7FB] font-body" aria-busy="true" aria-label="Loading Sig Signature Admin">
      <aside className="hidden w-[264px] shrink-0 flex-col bg-[linear-gradient(180deg,#022977_0%,#00143C_100%)] lg:flex" aria-hidden="true">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <Image src="/logo-white.svg" alt="" width={40} height={22} priority className="h-6 w-auto" />
          <span className="font-heading text-base font-semibold text-white">Sig Signature</span>
        </div>
        <div className="flex-1 px-3 pb-4">
          {groups.map((n, g) => (
            <div key={g} className="mt-5 first:mt-2">
              <div className="mx-3 mb-3 h-2.5 w-20 animate-pulse rounded bg-white/10" />
              {Array.from({ length: n }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <div className="h-[18px] w-[18px] animate-pulse rounded-md bg-white/10" />
                  <div className="h-3 animate-pulse rounded bg-white/10" style={{ width: `${55 + ((g * 3 + i) % 4) * 12}px` }} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t border-white/10 p-5">
          <div className="h-[34px] w-[34px] animate-pulse rounded-full bg-white/10" />
          <div className="flex flex-col gap-1.5">
            <div className="h-3 w-20 animate-pulse rounded bg-white/10" />
            <div className="h-2.5 w-14 animate-pulse rounded bg-white/10" />
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[#E4E9F2] bg-white/90 px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-3.5 w-40" />
          <div className="flex-1" />
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <PageSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ me, can, pathname, mobileOpen, onClose, unread, inbox }: { me: AdminMe; can: (p: AdminPermission) => boolean; pathname: string; mobileOpen: boolean; onClose: () => void; unread: number; inbox: number }) {
  const current = matchItem(pathname);
  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-[#00143C]/50 lg:hidden" onClick={onClose} aria-hidden="true" />}
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-[linear-gradient(180deg,#022977_0%,#00143C_100%)] text-white transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Admin navigation"
      >
        {mobileOpen && <ScrollLock />}
        <div className="flex h-16 items-center justify-between gap-2 px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image src="/logo-white.svg" alt="" width={40} height={22} priority className="h-6 w-auto" />
            <span className="font-heading text-base font-semibold text-white">
              Sig Signature
            </span>
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden">
            <IconX size={18} />
          </button>
        </div>

        <nav className="admin-scroll-dark flex-1 overflow-y-auto px-3 pb-4">
          {NAV.map((section) => {
            const items = section.items.filter((i) => itemAllowed(i, can));
            if (!items.length) return null;
            return (
              <div key={section.section} className="mt-5 first:mt-2">
                <p className="px-3 pb-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">{section.section}</p>
                <ul className="flex flex-col gap-0.5">
                  {items.map((item) => {
                    const active = current?.href === item.href;
                    const count = item.badge === "inbox" ? inbox : item.badge === "notifications" ? unread : 0;
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cx(
                            "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-body text-sm transition",
                            active ? "bg-white/[0.12] font-semibold text-white" : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                          )}
                        >
                          {active && <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#449AFA]" aria-hidden="true" />}
                          <Icon size={18} className={active ? "text-[#9CCBFF]" : "text-white/60 group-hover:text-white"} />
                          <span className="flex-1">{item.label}</span>
                          {count > 0 && (
                            <span className="min-w-5 rounded-full bg-[#449AFA] px-1.5 text-center font-body text-[10px] font-bold leading-5 text-[#00143C] tabular-nums">
                              {count > 99 ? "99+" : count}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <Link href="/admin/profile" className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.06]">
            <Avatar user={me} src={me.avatarUrl} size={34} />
            <div className="min-w-0">
              <p className="truncate font-body text-sm font-semibold">{fullName(me)}</p>
              <p className="truncate font-body text-[11px] text-white/55">{ROLE_LABELS[me.role]}</p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}

function TopBar({
  me,
  current,
  onMenu,
  unread,
  latest,
  alerts,
  canNotify,
  onMarkAll,
  onOpenNotification,
}: {
  me: AdminMe;
  current?: NavItem;
  onMenu: () => void;
  unread: number;
  latest: AdminNotification[];
  alerts: AdminNotification[];
  canNotify: boolean;
  onMarkAll: () => void;
  onOpenNotification: (n: AdminNotification) => void;
}) {
  const router = useRouter();
  const href = useAdminHref();
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBellOpen(false);
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await logoutUser(getStoredRefreshToken() || undefined);
    } finally {
      clearAuthSession();
      router.replace("/login");
    }
  }

  const feed = [...alerts.filter((a) => a.severity !== "info"), ...latest].slice(0, 7);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-[#E4E9F2] bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button type="button" onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-[#344054] hover:bg-[#EEF3FC] lg:hidden">
        <IconMenu size={20} />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-body text-xs text-[#94A3B8]">
          Sig Signature Admin <span className="mx-1">/</span>
          <span className="font-semibold text-[#344054]">{current?.label || "Admin"}</span>
        </p>
      </div>

      <a href={href("/")} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-body text-xs font-semibold text-[#475569] hover:bg-[#EEF3FC] hover:text-[#245FD4] sm:inline-flex">
        <IconExternal size={14} /> View site
      </a>

      {canNotify && (
        <div className="relative" ref={bellRef}>
          <button
            type="button"
            onClick={() => setBellOpen((o) => !o)}
            aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            aria-expanded={bellOpen}
            className="relative rounded-xl p-2 text-[#475569] hover:bg-[#EEF3FC] hover:text-[#245FD4]"
          >
            <IconBell size={20} />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-[#245FD4] px-1 text-center font-body text-[10px] font-bold leading-[18px] text-white ring-2 ring-white tabular-nums">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
          {bellOpen && (
            <div className="absolute right-0 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-[#EEF1F6] px-4 py-3">
                <p className="font-heading text-sm font-semibold text-[#101B30]">Notifications</p>
                {unread > 0 && (
                  <button type="button" onClick={onMarkAll} className="font-body text-xs font-semibold text-[#245FD4] hover:text-[#022977]">
                    Mark all as read
                  </button>
                )}
              </div>
              <ul className="admin-scroll max-h-[60vh] divide-y divide-[#F1F4F9] overflow-y-auto">
                {feed.length === 0 && <li className="px-4 py-8 text-center font-body text-xs text-[#94A3B8]">You&apos;re all caught up.</li>}
                {feed.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={n.link || "/admin/notifications"}
                      onClick={() => {
                        onOpenNotification(n);
                        setBellOpen(false);
                      }}
                      className={cx("flex gap-3 px-4 py-3 hover:bg-[#F8FAFD]", !n.isRead && !n.isSystem && "bg-[#F5F9FF]")}
                    >
                      <span
                        className={cx(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          n.severity === "critical" ? "bg-[#DC2626]" : n.severity === "warning" ? "bg-[#F59E0B]" : n.isRead ? "bg-transparent" : "bg-[#245FD4]"
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block font-body text-sm font-semibold text-[#101B30]">{n.title}</span>
                        {n.message && <span className="mt-0.5 line-clamp-2 block font-body text-xs text-[#64748B]">{n.message}</span>}
                        <span className="mt-1 block font-body text-[11px] text-[#94A3B8]">{n.isSystem ? "System alert" : timeAgo(n.createdAt)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/admin/notifications" onClick={() => setBellOpen(false)} className="block border-t border-[#EEF1F6] px-4 py-2.5 text-center font-body text-xs font-semibold text-[#245FD4] hover:bg-[#F8FAFD]">
                View all notifications
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="relative" ref={menuRef}>
        <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Account menu" className="flex items-center gap-2 rounded-xl p-1 hover:bg-[#EEF3FC]">
          <Avatar user={me} src={me.avatarUrl} size={32} />
        </button>
        {menuOpen && (
          <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-xl">
            <div className="border-b border-[#EEF1F6] px-4 py-3">
              <p className="truncate font-body text-sm font-semibold text-[#101B30]">{fullName(me)}</p>
              <p className="truncate font-body text-xs text-[#64748B]">{me.email}</p>
              <Badge tone="brand" className="mt-2">{ROLE_LABELS[me.role]}</Badge>
            </div>
            <div className="p-1.5">
              <MenuLink href="/admin/profile" icon={<IconUser size={16} />} onClick={() => setMenuOpen(false)}>My account</MenuLink>
              <MenuLink href="/dashboard" icon={<IconHome size={16} />} onClick={() => setMenuOpen(false)}>Back to my dashboard</MenuLink>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-body text-sm text-[#B42318] hover:bg-[#FEF3F2]"
              >
                {signingOut ? <Spinner size={16} /> : <IconLogout size={16} />} Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function MenuLink({ href, icon, children, onClick }: { href: string; icon: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2.5 rounded-lg px-3 py-2 font-body text-sm text-[#344054] hover:bg-[#EEF3FC] hover:text-[#245FD4]">
      {icon}
      {children}
    </Link>
  );
}
