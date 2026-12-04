"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { Fragment, useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { AUDIT_ACTION_GROUPS, describeActivity, describeAudit } from "@/components/admin/describeAudit";
import { IconActivity, IconChevronDown } from "@/components/admin/icons";
import {
  Avatar,
  Badge,
  Button,
  Card,
  cx,
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
  Pagination,
  SearchInput,
  Segmented,
  SelectInput,
  Table,
  Td,
  TextInput,
  Th,
} from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { formatDateTime, timeAgo, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AuditLogEntry, PlatformActivity } from "@/lib/admin/types";

const GROUP_TONE: Record<string, "brand" | "navy" | "green" | "amber" | "red" | "slate" | "violet"> = {
  user: "brand",
  blog: "violet",
  template: "navy",
  page: "navy",
  signature: "slate",
  team: "slate",
  integration: "amber",
  setting: "amber",
  admin: "red",
  inbox: "green",
  notification: "brand",
};

function targetHref(e: AuditLogEntry): string | null {
  if (!e.targetId) return null;
  switch (e.targetType) {
    case "User":
      return e.action === "user.delete" ? null : `/admin/users/${e.targetId}`;
    case "BlogPost":
      return e.action === "blog.delete" ? null : `/admin/blog/${e.targetId}`;
    case "PageContent":
      return e.action === "page.delete" ? null : `/admin/pages/${e.targetId}`;
    case "Team":
      return e.action === "team.delete" ? null : `/admin/teams?team=${e.targetId}`;
    case "ContactSubmission":
      return e.action === "inbox.delete" ? null : `/admin/inbox?id=${e.targetId}`;
    case "SystemSetting":
      return "/admin/settings";
    case "SignatureTemplate":
      return "/admin/templates";
    case "UserNotification":
      return e.action === "notification.delete" ? null : "/admin/notifications?view=sent";
    default:
      return null;
  }
}

function activityHref(a: PlatformActivity): string | null {
  if (a.type === "contact.submit") return `/admin/inbox?id=${a.targetId}`;
  if (a.type === "team.create") return `/admin/teams?team=${a.targetId}`;
  return a.userId ? `/admin/users/${a.userId}` : null;
}

/** Local calendar date -> ISO instant at the start/end of that day in the admin's timezone. */
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : "");
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : "");

export default function AdminLogsPage() {
  const [q, setQ] = useQueryState({ tab: "audit", search: "", action: "", actor: "", from: "", to: "", type: "", page: "1" });
  const tab = q.tab === "activity" ? "activity" : "audit";

  return (
    <>
      <PageHeader title="Activity & logs" description="A permanent record of what admins changed, and a live feed of what users are doing on the platform." />
      <Segmented
        className="mb-4"
        value={tab}
        onChange={(v) => setQ({ tab: v, search: "", action: "", actor: "", from: "", to: "", type: "" })}
        options={[
          { value: "audit", label: "Admin audit log" },
          { value: "activity", label: "Platform activity" },
        ]}
      />
      {tab === "audit" ? <AuditLog q={q} setQ={setQ} /> : <ActivityFeed q={q} setQ={setQ} />}
    </>
  );
}

type Q = { tab: string; search: string; action: string; actor: string; from: string; to: string; type: string; page: string };

function useSearchBox(q: Q, setQ: (p: Partial<Q>) => void) {
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  return [search, setSearch] as const;
}

function AuditLog({ q, setQ }: { q: Q; setQ: (p: Partial<Q>) => void }) {
  const { me } = useAdmin();
  const [search, setSearch] = useSearchBox(q, setQ);
  const [expanded, setExpanded] = useState<string | null>(null);
  const limit = Math.max(30, me.preferences.defaultListSize || 20);
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.logs({ search: q.search, action: q.action, actor: q.actor, from: dayStart(q.from), to: dayEnd(q.to), page: q.page, limit }),
    [q.search, q.action, q.actor, q.from, q.to, q.page, limit]
  );
  const rangeError = q.from && q.to && q.from > q.to ? "Start date is after end date" : null;
  const filtered = Boolean(q.search || q.action || q.actor || q.from || q.to);

  return (
    <Card padded={false}>
      <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_220px_150px_150px_auto]">
          <SearchInput value={search} onChange={setSearch} placeholder="Search actions, targets or details" />
          <SelectInput aria-label="Action type" value={q.action} onChange={(e) => setQ({ action: e.target.value })}>
            {AUDIT_ACTION_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </SelectInput>
          <SelectInput aria-label="Admin" value={q.actor} onChange={(e) => setQ({ actor: e.target.value })}>
            <option value="">All admins</option>
            {(data?.actors || []).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </SelectInput>
          <TextInput type="date" aria-label="From date" value={q.from} max={q.to || undefined} onChange={(e) => setQ({ from: e.target.value })} invalid={Boolean(rangeError)} />
          <TextInput type="date" aria-label="To date" value={q.to} min={q.from || undefined} onChange={(e) => setQ({ to: e.target.value })} invalid={Boolean(rangeError)} />
          {filtered && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearch("");
                setQ({ search: "", action: "", actor: "", from: "", to: "" });
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {rangeError && <p className="font-body text-xs text-[#DC2626]">{rangeError}</p>}
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows cols={4} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<IconActivity size={22} />} title={filtered ? "No log entries match" : "No admin actions recorded yet"} description={filtered ? "Try widening the filters." : "Changes made in this panel are recorded here."} />
      ) : (
        <>
          <Table className={loading ? "opacity-60" : ""}>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Admin</Th>
                <Th>Action</Th>
                <Th align="right">
                  <span className="sr-only">Details</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => {
                const group = e.action.split(".")[0];
                const href = targetHref(e);
                const open = expanded === e.id;
                const hasMeta = Boolean(e.metadata && Object.keys(e.metadata).length) || Boolean(e.ip);
                return (
                  <Fragment key={e.id}>
                    <tr className="hover:bg-[#F8FAFD]">
                      <Td className="whitespace-nowrap text-xs text-[#64748B]">
                        <span title={formatDateTime(e.createdAt)}>{timeAgo(e.createdAt)}</span>
                        <span className="block text-[11px] text-[#94A3B8]">{formatDateTime(e.createdAt)}</span>
                      </Td>
                      <Td>
                        <span className="flex items-center gap-2">
                          <Avatar user={{ email: e.actorEmail }} size={24} />
                          <span className="truncate text-sm">{e.actorEmail}</span>
                        </span>
                      </Td>
                      <Td>
                        <div className="flex flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <Badge tone={GROUP_TONE[group] || "slate"}>{AUDIT_ACTION_GROUPS.find((g) => g.value === group)?.label || group}</Badge>
                            {href ? (
                              <Link href={href} className="text-sm text-[#101B30] hover:text-[#245FD4] hover:underline">
                                {describeAudit(e)}
                              </Link>
                            ) : (
                              <span className="text-sm text-[#101B30]">{describeAudit(e)}</span>
                            )}
                          </span>
                          <code className="font-mono text-[11px] text-[#94A3B8]">{e.action}</code>
                        </div>
                      </Td>
                      <Td align="right">
                        {hasMeta && (
                          <button
                            type="button"
                            onClick={() => setExpanded(open ? null : e.id)}
                            aria-expanded={open}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-body text-xs font-semibold text-[#245FD4] hover:bg-[#EEF3FC]"
                          >
                            Details <IconChevronDown size={14} className={cx("transition", open && "rotate-180")} />
                          </button>
                        )}
                      </Td>
                    </tr>
                    {open && (
                      <tr className="bg-[#F8FAFD]">
                        <td colSpan={4} className="px-5 pb-4">
                          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 pt-1 font-body text-xs sm:grid-cols-[160px_1fr]">
                            {e.targetType && (
                              <>
                                <dt className="text-[#64748B]">Target</dt>
                                <dd className="break-all font-mono text-[#101B30]">
                                  {e.targetType}
                                  {e.targetId ? ` · ${e.targetId}` : ""}
                                </dd>
                              </>
                            )}
                            {e.ip && (
                              <>
                                <dt className="text-[#64748B]">IP address</dt>
                                <dd className="font-mono text-[#101B30]">{e.ip}</dd>
                              </>
                            )}
                            {Object.entries(e.metadata || {}).map(([k, v]) => (
                              <Fragment key={k}>
                                <dt className="text-[#64748B]">{k}</dt>
                                <dd className="break-all font-mono text-[#101B30]">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                              </Fragment>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </Table>
          <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
        </>
      )}
    </Card>
  );
}

const ACTIVITY_TYPES: { value: string; label: string; tone: "brand" | "green" | "navy" | "amber" | "violet" }[] = [
  { value: "user.signup", label: "Sign-ups", tone: "green" },
  { value: "signature.create", label: "Signatures", tone: "brand" },
  { value: "team.create", label: "Teams", tone: "navy" },
  { value: "integration.connect", label: "Integrations", tone: "amber" },
  { value: "contact.submit", label: "Contact", tone: "violet" },
];

function ActivityFeed({ q, setQ }: { q: Q; setQ: (p: Partial<Q>) => void }) {
  const { me } = useAdmin();
  const [search, setSearch] = useSearchBox(q, setQ);
  const limit = Math.max(30, me.preferences.defaultListSize || 20);
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.activity({ type: q.type, search: q.search, page: q.page, limit }),
    [q.type, q.search, q.page, limit]
  );

  return (
    <Card padded={false}>
      <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4 xl:flex-row xl:items-center xl:justify-between">
        <SelectInput aria-label="Activity type" value={q.type} onChange={(e) => setQ({ type: e.target.value })} className="sm:w-56">
          <option value="">All activity</option>
          {ACTIVITY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </SelectInput>
        <SearchInput value={search} onChange={setSearch} placeholder="Search by email or detail" className="xl:w-80" />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows cols={3} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<IconActivity size={22} />} title="No activity found" />
      ) : (
        <>
          <ul className={cx("divide-y divide-[#EEF1F6]", loading && "opacity-60")}>
            {data.items.map((a, i) => {
              const t = ACTIVITY_TYPES.find((x) => x.value === a.type);
              const href = activityHref(a);
              const body = (
                <>
                  <span className="flex min-w-0 items-center gap-3">
                    <Badge tone={t?.tone || "slate"} className="shrink-0">
                      {t?.label || a.type}
                    </Badge>
                    <span className="min-w-0">
                      <span className="block truncate font-body text-sm text-[#101B30]">{describeActivity(a)}</span>
                      {a.userEmail && <span className="block truncate font-body text-xs text-[#64748B]">{a.userEmail}</span>}
                    </span>
                  </span>
                  <span className="shrink-0 font-body text-xs text-[#94A3B8]" title={formatDateTime(a.createdAt)}>
                    {timeAgo(a.createdAt)}
                  </span>
                </>
              );
              return (
                <li key={`${a.type}-${a.targetId}-${i}`}>
                  {href ? (
                    <Link href={href} className="flex items-center justify-between gap-3 px-5 py-3 transition hover:bg-[#F8FAFD]">
                      {body}
                    </Link>
                  ) : (
                    <div className="flex items-center justify-between gap-3 px-5 py-3">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
        </>
      )}
    </Card>
  );
}
