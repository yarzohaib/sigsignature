"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import {
  IconAlert,
  IconBell,
  IconCheck,
  IconInfo,
  IconPlus,
} from "@/components/admin/icons";
import {
  SendNotificationModal,
  SentNotificationsList,
} from "@/components/admin/UserNotifications";
import {
  Button,
  ButtonLink,
  Card,
  cx,
  EmptyState,
  ErrorState,
  LoadingRows,
  PageHeader,
  Pagination,
  Segmented,
} from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDateTime, timeAgo, useAdminData } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminNotification, Severity } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const SEVERITY: Record<
  Severity,
  { icon: React.ReactNode; ring: string; label: string }
> = {
  info: {
    icon: <IconInfo size={16} />,
    ring: "bg-[#EEF3FC] text-[#245FD4]",
    label: "Info",
  },
  warning: {
    icon: <IconAlert size={16} />,
    ring: "bg-[#FFF7E6] text-[#B45309]",
    label: "Warning",
  },
  critical: {
    icon: <IconAlert size={16} />,
    ring: "bg-[#FEF2F2] text-[#B42318]",
    label: "Critical",
  },
};

export default function AdminNotificationsPage() {
  const router = useRouter();
  const { me, can, refreshNotifications } = useAdmin();
  const [q, setQ] = useQueryState({ filter: "all", page: "1", view: "inbox" });
  const canSend = can("notifications.send");
  const view = canSend && q.view === "sent" ? "sent" : "inbox";
  const [composeOpen, setComposeOpen] = useState(false);
  const [sentVersion, setSentVersion] = useState(0);
  const [marking, setMarking] = useState(false);
  const limit = me.preferences.defaultListSize || 20;
  const { data, setData, error, loading, reload } = useAdminData(
    () => adminApi.notifications({ filter: q.filter, page: q.page, limit }),
    [q.filter, q.page, limit],
  );

  async function markRead(ids: string[] | "all") {
    setMarking(true);
    try {
      await adminApi.markRead(ids === "all" ? { all: true } : { ids });
      setData((d) =>
        d
          ? {
              ...d,
              items: d.items.map((n) =>
                ids === "all" || ids.includes(n.id)
                  ? { ...n, isRead: true }
                  : n,
              ),
              unreadCount:
                ids === "all" ? 0 : Math.max(0, d.unreadCount - ids.length),
            }
          : d,
      );
      refreshNotifications();
      if (ids === "all")
        showToast({
          type: "success",
          message: "All notifications marked as read",
        });
      if (q.filter === "unread") reload();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setMarking(false);
    }
  }

  async function openNotification(n: AdminNotification) {
    if (!n.isRead) await markRead([n.id]);
    if (n.link) router.push(n.link);
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description={
          view === "sent" ? (
            "Messages you've sent to users. They appear in the notification bell on their dashboard."
          ) : (
            <>
              Alerts about sign-ups, messages and system health. Choose which
              ones you receive in{" "}
              <Link
                href="/admin/profile?tab=preferences"
                className="text-[#245FD4] hover:underline"
              >
                your preferences
              </Link>
              .
            </>
          )
        }
        actions={
          <>
            {view === "inbox" && (
              <Button
                variant="secondary"
                icon={<IconCheck size={16} />}
                onClick={() => markRead("all")}
                loading={marking}
                disabled={!data?.unreadCount}
              >
                Mark all as read
              </Button>
            )}
            {canSend && (
              <Button
                icon={<IconPlus size={16} />}
                onClick={() => setComposeOpen(true)}
              >
                Send notification
              </Button>
            )}
          </>
        }
      />

      {canSend && (
        <Segmented
          className="mb-4"
          value={view}
          onChange={(v) => setQ({ view: v })}
          options={[
            {
              value: "inbox",
              label: "Admin alerts",
              count: data?.unreadCount || undefined,
            },
            { value: "sent", label: "Sent to users" },
          ]}
        />
      )}

      {canSend && (
        <SendNotificationModal
          open={composeOpen}
          onClose={() => setComposeOpen(false)}
          onSent={() => {
            setSentVersion((v) => v + 1);
            setQ({ view: "sent" });
          }}
        />
      )}

      {view === "sent" ? (
        <SentNotificationsList
          refreshKey={sentVersion}
          onCompose={() => setComposeOpen(true)}
        />
      ) : (
        <>
          {data && data.alerts.length > 0 && (
            <Card
              title="System health"
              description="Live checks. These clear on their own once the underlying issue is fixed."
              className="mb-5"
              padded={false}
            >
              <ul className="divide-y divide-[#EEF1F6]">
                {data.alerts.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={cx(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          SEVERITY[a.severity].ring,
                        )}
                        aria-label={SEVERITY[a.severity].label}
                      >
                        {SEVERITY[a.severity].icon}
                      </span>
                      <div>
                        <p className="font-body text-sm font-semibold text-[#101B30]">
                          {a.title}
                        </p>
                        <p className="font-body text-xs text-[#64748B]">
                          {a.message}
                        </p>
                      </div>
                    </div>
                    {a.link && (
                      <ButtonLink
                        href={a.link}
                        variant="secondary"
                        size="sm"
                        className="self-start sm:self-auto"
                      >
                        Review
                      </ButtonLink>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card padded={false}>
            <div className="border-b border-[#EEF1F6] p-4">
              <Segmented
                value={q.filter}
                onChange={(v) => setQ({ filter: v })}
                options={[
                  { value: "all", label: "All" },
                  {
                    value: "unread",
                    label: "Unread",
                    count: data?.unreadCount,
                  },
                ]}
              />
            </div>
            {error ? (
              <ErrorState message={error} onRetry={reload} />
            ) : loading && !data ? (
              <LoadingRows cols={2} />
            ) : !data || data.items.length === 0 ? (
              <EmptyState
                icon={<IconBell size={22} />}
                title={
                  q.filter === "unread"
                    ? "You're all caught up"
                    : "No notifications yet"
                }
              />
            ) : (
              <>
                <ul
                  className={cx(
                    "divide-y divide-[#EEF1F6]",
                    loading && "opacity-60",
                  )}
                >
                  {data.items.map((n) => (
                    <li
                      key={n.id}
                      className={cx(
                        "flex items-start gap-3 px-5 py-4 transition",
                        !n.isRead && "bg-[#F6F9FF]",
                      )}
                    >
                      <span
                        className={cx(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          SEVERITY[n.severity].ring,
                        )}
                        aria-label={SEVERITY[n.severity].label}
                      >
                        {SEVERITY[n.severity].icon}
                      </span>
                      <button
                        type="button"
                        onClick={() => openNotification(n)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p
                          className={cx(
                            "font-body text-sm text-[#101B30]",
                            !n.isRead ? "font-semibold" : "font-medium",
                          )}
                        >
                          {!n.isRead && (
                            <span
                              className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#245FD4] align-middle"
                              aria-label="Unread"
                            />
                          )}
                          {n.title}
                        </p>
                        {n.message && (
                          <p className="mt-0.5 font-body text-xs text-[#64748B]">
                            {n.message}
                          </p>
                        )}
                        <p
                          className="mt-1 font-body text-[11px] text-[#94A3B8]"
                          title={formatDateTime(n.createdAt)}
                        >
                          {timeAgo(n.createdAt)}
                        </p>
                      </button>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markRead([n.id])}
                          className="shrink-0 cursor-pointer rounded-lg px-2 py-1 font-body text-xs font-semibold text-[#245FD4] hover:bg-[#EEF3FC]"
                        >
                          Mark read
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <Pagination
                  {...data.pagination}
                  onPage={(p) => setQ({ page: String(p) })}
                />
              </>
            )}
          </Card>
        </>
      )}
    </>
  );
}
