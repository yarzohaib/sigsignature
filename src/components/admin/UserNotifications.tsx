"use client";

import { useState } from "react";
import NotificationItem from "@/components/dashboard/NotificationItem";
import { IconBell, IconTrash } from "./icons";
import { Badge, Button, Card, ConfirmDialog, cx, EmptyState, ErrorState, Field, IconButton, LoadingRows, Modal, Pagination, SelectInput, TextArea, TextInput } from "./ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDate, formatDateTime, formatNumber, timeAgo, useAdminData } from "@/lib/admin/format";
import type { SentUserNotification, UserNotificationAudience, UserNotificationTone } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const AUDIENCE_LABEL: Record<UserNotificationAudience, string> = {
  all: "All users",
  pro: "Pro users",
  free: "Free users",
  user: "One user",
};

const TONES: { value: UserNotificationTone; label: string }[] = [
  { value: "info", label: "Update" },
  { value: "success", label: "Good news" },
  { value: "warning", label: "Heads up" },
  { value: "critical", label: "Important" },
];

const LINK_RE = /^(\/\S*|https:\/\/\S+)$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Modal for composing and sending a notification to users' dashboard bell. */
export function SendNotificationModal({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: (n: SentUserNotification) => void }) {
  const audience = useAdminData(() => (open ? adminApi.userNotificationAudience() : Promise.resolve(null)), [open]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [tone, setTone] = useState<UserNotificationTone>("info");
  const [target, setTarget] = useState<UserNotificationAudience>("all");
  const [email, setEmail] = useState("");
  const [expires, setExpires] = useState<"7" | "30" | "90" | "never">("30");
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTitle("");
      setMessage("");
      setLink("");
      setLinkLabel("");
      setTone("info");
      setTarget("all");
      setEmail("");
      setExpires("30");
      setSubmitted(false);
      setConfirming(false);
      setErr(null);
    }
  }

  const errors = {
    title: title.trim().length < 3 ? "Title must be at least 3 characters" : title.length > 80 ? "Max 80 characters" : null,
    message: message.length > 500 ? "Max 500 characters" : null,
    link: link && !LINK_RE.test(link.trim()) ? "Use a site path like /pricing or an https:// URL" : null,
    email: target === "user" && !EMAIL_RE.test(email.trim()) ? "Enter the user's email address" : null,
  };
  const invalid = Object.values(errors).some(Boolean);

  const count = target === "user" ? 1 : audience.data ? audience.data[target] : null;
  const recipientsText = target === "user" ? email.trim() || "one user" : count === null ? AUDIENCE_LABEL[target].toLowerCase() : `${formatNumber(count)} ${AUDIENCE_LABEL[target].toLowerCase()}`;

  async function send() {
    setSending(true);
    setErr(null);
    try {
      const sent = await adminApi.sendUserNotification({
        title: title.trim(),
        message: message.trim(),
        link: link.trim() || null,
        linkLabel: link.trim() ? linkLabel.trim() || null : null,
        tone,
        audience: target,
        ...(target === "user" ? { userEmail: email.trim().toLowerCase() } : {}),
        expiresInDays: expires === "never" ? null : (Number(expires) as 7 | 30 | 90),
      });
      showToast({ type: "success", message: target === "user" ? `Notification sent to ${email.trim()}` : `Notification sent to ${formatNumber(sent.recipientCount)} users` });
      onSent(sent);
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
      setConfirming(false);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Modal
        open={open && !confirming}
        onClose={onClose}
        size="lg"
        title="Send a notification"
        description="It appears in the notification bell on users' dashboards the next time they open or refresh it."
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setSubmitted(true);
                if (!invalid) setConfirming(true);
              }}
            >
              Review & send
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="flex flex-col gap-4 lg:col-span-3">
            <Field label="Send to" htmlFor="un-aud">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" id="un-aud" role="radiogroup" aria-label="Recipients">
                {(Object.keys(AUDIENCE_LABEL) as UserNotificationAudience[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={target === a}
                    onClick={() => setTarget(a)}
                    className={cx(
                      "flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left transition",
                      target === a ? "border-[#245FD4] bg-[#F3F7FF] ring-1 ring-[#245FD4]" : "border-[#E4E9F2] hover:border-[#245FD4]/40"
                    )}
                  >
                    <span className="font-body text-sm font-semibold text-[#101B30]">{AUDIENCE_LABEL[a]}</span>
                    <span className="font-body text-[11px] text-[#64748B] tabular-nums">
                      {a === "user" ? "By email" : audience.data ? `${formatNumber(audience.data[a])} accounts` : "…"}
                    </span>
                  </button>
                ))}
              </div>
            </Field>
            {target === "user" && (
              <Field label="User email" htmlFor="un-email" required error={submitted || email ? errors.email : null}>
                <TextInput id="un-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" invalid={Boolean((submitted || email) && errors.email)} />
              </Field>
            )}
            <Field label="Title" htmlFor="un-title" required error={submitted || title ? errors.title : null} counter={{ value: title.length, max: 80 }}>
              <TextInput id="un-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="New templates just landed" invalid={Boolean((submitted || title) && errors.title)} />
            </Field>
            <Field label="Message" htmlFor="un-msg" error={errors.message} counter={{ value: message.length, max: 500 }}>
              <TextArea id="un-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Five new corporate designs are ready in the template gallery." invalid={Boolean(errors.message)} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Link (optional)" htmlFor="un-link" error={errors.link} hint="A site path or https:// URL">
                <TextInput id="un-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="/templates" invalid={Boolean(errors.link)} />
              </Field>
              <Field label="Link label" htmlFor="un-ll">
                <TextInput id="un-ll" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} maxLength={30} placeholder="Open" disabled={!link} />
              </Field>
              <Field label="Style" htmlFor="un-tone">
                <SelectInput id="un-tone" value={tone} onChange={(e) => setTone(e.target.value as UserNotificationTone)}>
                  {TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Show for" htmlFor="un-exp" hint="After this it disappears from the bell.">
                <SelectInput id="un-exp" value={expires} onChange={(e) => setExpires(e.target.value as typeof expires)}>
                  <option value="7">7 days</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="never">Until withdrawn</option>
                </SelectInput>
              </Field>
            </div>
            {err && (
              <p className="font-body text-sm text-[#DC2626]" role="alert">
                {err}
              </p>
            )}
          </div>
          <div className="lg:col-span-2">
            <p className="mb-2 font-body text-xs font-semibold text-[#344054]">What users will see</p>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-[0_8px_24px_rgba(2,41,119,0.08)]">
              <div className="flex items-center justify-between border-b border-slate-100 px-1 pb-2.5">
                <span className="font-heading text-sm font-bold text-[#1E293B]">Notifications</span>
                <span className="rounded-full bg-[#245FD4]/10 px-2 py-0.5 text-[11px] font-semibold text-[#245FD4]">1 new</span>
              </div>
              <div className="pt-2">
                <NotificationItem
                  timeLabel="Just now"
                  notification={{
                    id: "preview",
                    title: title.trim() || "Your notification title",
                    message: message.trim(),
                    link: link.trim() && !errors.link ? link.trim() : null,
                    linkLabel: linkLabel.trim() || null,
                    tone,
                    createdAt: new Date(0).toISOString(),
                    isRead: false,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={open && confirming}
        onClose={() => setConfirming(false)}
        onConfirm={send}
        loading={sending}
        tone="primary"
        title={`Send to ${recipientsText}?`}
        description={`“${title.trim()}” will appear in their dashboard notifications. You can withdraw it later, but anyone who already opened it will have seen it.`}
        confirmLabel="Send notification"
      />
    </>
  );
}

/** History of notifications sent to users, with read counts and withdraw. */
export function SentNotificationsList({ refreshKey, onCompose }: { refreshKey: number; onCompose: () => void }) {
  const [page, setPage] = useState(1);
  const { data, setData, error, loading, reload } = useAdminData(() => adminApi.userNotifications({ page, limit: 20 }), [page, refreshKey]);
  const [toDelete, setToDelete] = useState<SentUserNotification | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await adminApi.deleteUserNotification(toDelete.id);
      setData((d) => (d ? { ...d, items: d.items.filter((n) => n.id !== toDelete.id) } : d));
      showToast({ type: "success", message: "Notification withdrawn" });
      setToDelete(null);
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card padded={false}>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <LoadingRows cols={3} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<IconBell size={22} />}
          title="No notifications sent yet"
          description="Announce new features, maintenance windows or offers right in users' dashboards."
          action={<Button onClick={onCompose}>Send a notification</Button>}
        />
      ) : (
        <>
          <ul className={cx("divide-y divide-[#EEF1F6]", loading && "opacity-60")}>
            {data.items.map((n) => {
              const expired = Boolean(n.expiresAt && isPast(n.expiresAt));
              const pct = n.recipientCount ? Math.min(100, Math.round((n.readCount / n.recipientCount) * 100)) : 0;
              return (
                <li key={n.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-body text-sm font-semibold text-[#101B30]">{n.title}</p>
                      <Badge tone={n.audience === "user" ? "violet" : n.audience === "pro" ? "navy" : "brand"}>
                        {n.audience === "user" ? n.recipientEmail || "One user" : AUDIENCE_LABEL[n.audience]}
                      </Badge>
                      {expired ? <Badge tone="slate">Expired</Badge> : <Badge tone="green" dot>Showing</Badge>}
                    </div>
                    {n.message && <p className="mt-1 line-clamp-2 font-body text-xs text-[#64748B]">{n.message}</p>}
                    <p className="mt-1.5 font-body text-[11px] text-[#94A3B8]">
                      <span title={formatDateTime(n.createdAt)}>Sent {timeAgo(n.createdAt)}</span> by {n.sentBy}
                      {n.expiresAt && ` · ${expired ? "expired" : "until"} ${formatDate(n.expiresAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 md:w-64 md:justify-end">
                    <div className="min-w-[140px] flex-1 md:flex-none">
                      <div className="flex justify-between font-body text-[11px] text-[#64748B]">
                        <span>Read</span>
                        <span className="font-semibold text-[#101B30] tabular-nums">
                          {formatNumber(n.readCount)} / {formatNumber(n.recipientCount)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EEF1F6]" role="meter" aria-label="Read by" aria-valuenow={n.readCount} aria-valuemin={0} aria-valuemax={n.recipientCount}>
                        <div className="h-full rounded-full bg-[#245FD4]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <IconButton label="Withdraw notification" onClick={() => setToDelete(n)} className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]">
                      <IconTrash size={16} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination {...data.pagination} onPage={setPage} />
        </>
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Withdraw this notification?"
        description={toDelete ? `“${toDelete.title}” will be removed from every user's notifications.` : undefined}
        confirmLabel="Withdraw"
      />
    </Card>
  );
}

function isPast(iso: string) {
  return new Date(iso).getTime() <= Date.now();
}
