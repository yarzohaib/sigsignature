"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useMemo } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { AreaChart, BarList, SplitBar } from "@/components/admin/charts";
import { IconBlog, IconInbox, IconPage, IconPlug, IconRefresh, IconSignature, IconTeam, IconTemplate, IconUsers, IconActivity } from "@/components/admin/icons";
import { Avatar, Badge, Button, Card, ErrorState, PageHeader, Skeleton, StatTile } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { formatNumber, fullName, timeAgo, titleCase, useAdminData } from "@/lib/admin/format";
import { AVAILABLE_TEMPLATES } from "@/lib/templatesData";
import { describeAudit } from "@/components/admin/describeAudit";

const templateName = (id: string) =>
  id === "design-studio" ? "Design Studio (custom)" : AVAILABLE_TEMPLATES.find((t) => t.id === id)?.name || titleCase(id);

function pctChange(curr: number, prev: number) {
  if (prev === 0) return curr > 0 ? { value: 1, label: `+${curr} vs prior week` } : { value: 0, label: "No change vs prior week" };
  const pct = Math.round(((curr - prev) / prev) * 100);
  return { value: pct, label: `${pct > 0 ? "+" : ""}${pct}% vs prior week` };
}

export default function AdminDashboardPage() {
  const { me, can } = useAdmin();
  const { data, error, loading, reload } = useAdminData(() => adminApi.stats(), []);
  const o = data?.overview;

  const quickLinks = useMemo(
    () =>
      [
        { href: "/admin/blog/new", label: "Write a blog post", icon: IconBlog, perm: "content.manage" as const },
        { href: "/admin/templates", label: "Manage templates", icon: IconTemplate, perm: "content.manage" as const },
        { href: "/admin/pages", label: "Edit website pages", icon: IconPage, perm: "content.manage" as const },
        { href: "/admin/users", label: "Find a user", icon: IconUsers, perm: "users.view" as const },
        { href: "/admin/inbox", label: "Answer messages", icon: IconInbox, perm: "inbox.manage" as const },
        { href: "/admin/logs", label: "Review activity", icon: IconActivity, perm: "logs.view" as const },
      ].filter((l) => can(l.perm)),
    [can]
  );

  return (
    <>
      <PageHeader
        title={`Welcome back, ${me.firstName || "admin"}`}
        description="A snapshot of Sig Signature: growth, engagement, content and what needs your attention."
        actions={
          <Button variant="secondary" icon={<IconRefresh size={16} />} onClick={reload} loading={loading && !!data}>
            Refresh
          </Button>
        }
      />

      {error && !data ? (
        <Card>
          <ErrorState message={error} onRetry={reload} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {!o ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[136px] rounded-2xl" />)
            ) : (
              <>
                <StatTile
                  label="Registered users"
                  value={formatNumber(o.totalUsers)}
                  icon={<IconUsers size={18} />}
                  href={can("users.view") ? "/admin/users" : undefined}
                  trend={pctChange(o.newUsers7d, o.newUsersPrev7d)}
                  sub={<span>{formatNumber(o.newUsers7d)} new this week</span>}
                />
                <StatTile
                  label="Active users (30d)"
                  value={formatNumber(o.activeUsers30d)}
                  icon={<IconActivity size={18} />}
                  sub={
                    <span>
                      {formatNumber(o.activeUsers7d)} active in the last 7 days · {o.totalUsers ? Math.round((o.activeUsers30d / o.totalUsers) * 100) : 0}% of users
                    </span>
                  }
                />
                <StatTile
                  label="Signatures created"
                  value={formatNumber(o.totalSignatures)}
                  icon={<IconSignature size={18} />}
                  href={can("signatures.manage") ? "/admin/signatures" : undefined}
                  sub={<span>{formatNumber(o.newSignatures7d)} this week</span>}
                />
                <StatTile
                  label="Pro accounts"
                  value={formatNumber(o.proUsers)}
                  icon={<IconTeam size={18} />}
                  href={can("users.view") ? "/admin/users?plan=pro" : undefined}
                  sub={<span>{o.totalUsers ? Math.round((o.proUsers / o.totalUsers) * 100) : 0}% of all users</span>}
                />
              </>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card title="New sign-ups" description="Daily registrations, last 30 days" className="xl:col-span-2">
              {data ? <AreaChart data={data.charts.userGrowth} label="New sign-ups per day" /> : <Skeleton className="h-[220px]" />}
            </Card>
            <Card title="Needs attention" description="Items waiting on an admin">
              {!o ? (
                <Skeleton className="h-40" />
              ) : (
                <ul className="flex flex-col gap-2">
                  <AttentionRow href="/admin/inbox?status=new" label="Unanswered messages" value={o.unreadInbox} show={can("inbox.manage")} tone={o.unreadInbox ? "amber" : "slate"} />
                  <AttentionRow href="/admin/users?verified=unverified" label="Unverified accounts" value={o.totalUsers - o.verifiedUsers} show={can("users.view")} />
                  <AttentionRow href="/admin/users?status=suspended" label="Suspended accounts" value={o.suspendedUsers} show={can("users.view")} tone={o.suspendedUsers ? "red" : "slate"} />
                  <AttentionRow href="/admin/blog?status=scheduled" label="Scheduled blog posts" value={o.scheduledPosts} show={can("content.manage")} tone="brand" />
                  <AttentionRow href="/admin/blog?status=draft" label="Draft blog posts" value={o.draftPosts} show={can("content.manage")} />
                </ul>
              )}
            </Card>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card title="Signatures created" description="Daily, last 30 days" className="xl:col-span-2">
              {data ? <AreaChart data={data.charts.signatureGrowth} label="Signatures created per day" /> : <Skeleton className="h-[220px]" />}
            </Card>
            <Card title="Plans" description="Free vs. Pro accounts">
              {data ? (
                <div className="flex flex-col gap-6">
                  <SplitBar data={data.charts.planDistribution} label="Accounts by plan" />
                  <div>
                    <p className="mb-3 font-body text-xs font-semibold uppercase tracking-wide text-[#64748B]">Integrations</p>
                    <BarList data={data.charts.integrationAdoption.map((i) => ({ name: i.name, value: i.count }))} label="Connected integrations" emptyText="No integrations connected yet" />
                  </div>
                </div>
              ) : (
                <Skeleton className="h-48" />
              )}
            </Card>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <Card title="Most used templates" description="By number of saved signatures" actions={can("content.manage") ? <Link href="/admin/templates" className="font-body text-xs font-semibold text-[#245FD4]">Manage</Link> : undefined}>
              {data ? (
                <BarList data={data.charts.topTemplates.map((t) => ({ name: t.templateId, value: t.count }))} formatLabel={templateName} label="Most used templates" emptyText="No signatures saved yet" />
              ) : (
                <Skeleton className="h-48" />
              )}
            </Card>

            {can("users.view") && (
              <Card title="Newest users" padded={false} actions={<Link href="/admin/users" className="font-body text-xs font-semibold text-[#245FD4]">View all</Link>}>
                {!data ? (
                  <div className="p-5"><Skeleton className="h-48" /></div>
                ) : data.recentUsers.length === 0 ? (
                  <p className="p-6 text-center font-body text-xs text-[#94A3B8]">No users yet</p>
                ) : (
                  <ul className="divide-y divide-[#F1F4F9]">
                    {data.recentUsers.map((u) => (
                      <li key={u.id}>
                        <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-[#F8FAFD]">
                          <Avatar user={u} src={u.avatarUrl} size={32} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-body text-sm font-semibold text-[#101B30]">{fullName(u)}</p>
                            <p className="truncate font-body text-xs text-[#64748B]">{u.email}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {u.plan === "pro" ? <Badge tone="brand">Pro</Badge> : !u.isVerified ? <Badge tone="amber">Unverified</Badge> : null}
                            <span className="font-body text-[11px] text-[#94A3B8]">{timeAgo(u.createdAt)}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}

            <Card title="Recent admin activity" padded={false} actions={can("logs.view") ? <Link href="/admin/logs" className="font-body text-xs font-semibold text-[#245FD4]">Audit log</Link> : undefined}>
              {!data ? (
                <div className="p-5"><Skeleton className="h-48" /></div>
              ) : data.recentAdminActivity.length === 0 ? (
                <p className="p-6 text-center font-body text-xs text-[#94A3B8]">No admin actions recorded yet</p>
              ) : (
                <ul className="divide-y divide-[#F1F4F9]">
                  {data.recentAdminActivity.map((a) => (
                    <li key={a.id} className="px-5 py-3">
                      <p className="font-body text-sm text-[#101B30]">{describeAudit(a)}</p>
                      <p className="mt-0.5 font-body text-[11px] text-[#94A3B8]">
                        {a.actorEmail} · {timeAgo(a.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title="Quick actions" className="mt-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {quickLinks.map((l) => (
                <Link key={l.href} href={l.href} className="group flex flex-col items-start gap-3 rounded-xl border border-[#E4E9F2] p-4 transition hover:border-[#245FD4]/40 hover:bg-[#F5F9FF]">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#245FD4] group-hover:bg-[#245FD4] group-hover:text-white">
                    <l.icon size={18} />
                  </span>
                  <span className="font-body text-sm font-semibold text-[#101B30]">{l.label}</span>
                </Link>
              ))}
            </div>
          </Card>

          {o && (
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <MiniStat label="Teams" value={o.totalTeams} sub={`${formatNumber(o.teamMembers)} ${o.teamMembers === 1 ? "member" : "members"}`} icon={<IconTeam size={16} />} />
              <MiniStat label="Email integrations" value={o.gmailConnections + o.zohoConnections} sub={`${o.workspaceDomains} Workspace domains`} icon={<IconPlug size={16} />} />
              <MiniStat label="Published posts" value={o.publishedPosts} sub={`${o.draftPosts} drafts · ${o.scheduledPosts} scheduled`} icon={<IconBlog size={16} />} />
              <MiniStat label="Verified emails" value={o.verifiedUsers} sub={`${o.totalUsers ? Math.round((o.verifiedUsers / o.totalUsers) * 100) : 0}% of users`} icon={<IconUsers size={16} />} />
            </div>
          )}
        </>
      )}
    </>
  );
}

function AttentionRow({ href, label, value, show, tone = "slate" }: { href: string; label: string; value: number; show: boolean; tone?: "slate" | "amber" | "red" | "brand" }) {
  if (!show) return null;
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-[#EEF1F6] px-3.5 py-3 transition hover:border-[#245FD4]/40 hover:bg-[#F5F9FF]">
        <span className="font-body text-sm text-[#344054]">{label}</span>
        <Badge tone={value > 0 ? tone : "slate"}>{formatNumber(value)}</Badge>
      </Link>
    </li>
  );
}

function MiniStat({ label, value, sub, icon }: { label: string; value: number; sub: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#E4E9F2] bg-white p-4">
      <div className="flex items-center gap-2 text-[#245FD4]">
        {icon}
        <p className="font-body text-xs font-semibold text-[#64748B]">{label}</p>
      </div>
      <p className="mt-2 font-heading text-xl font-semibold text-[#101B30] tabular-nums">{formatNumber(value)}</p>
      <p className="mt-0.5 font-body text-[11px] text-[#94A3B8]">{sub}</p>
    </div>
  );
}
