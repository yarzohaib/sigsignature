"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { IconChevronLeft, IconInbox, IconMail, IconTrash } from "@/components/admin/icons";
import { Badge, Button, Card, ConfirmDialog, cx, EmptyState, ErrorState, LoadingRows, PageHeader, Pagination, SearchInput, Segmented } from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDateTime, timeAgo, titleCase, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { ContactSubmission } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

type Status = ContactSubmission["status"];
const STATUS_LABEL: Record<Status, string> = { new: "New", in_progress: "In progress", resolved: "Resolved" };
const STATUS_TONE: Record<Status, "brand" | "amber" | "green"> = { new: "brand", in_progress: "amber", resolved: "green" };

export default function AdminInboxPage() {
  const { me, refreshNotifications } = useAdmin();
  const [q, setQ] = useQueryState({ status: "", search: "", page: "1", id: "" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<ContactSubmission | null>(null);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const limit = me.preferences.defaultListSize || 20;
  const { data, setData, error, loading, reload } = useAdminData(
    () => adminApi.inbox({ status: q.status, search: q.search, page: q.page, limit }),
    [q.status, q.search, q.page, limit]
  );
  // Keep the open message even if a status change filters it out of the current list.
  const [current, setCurrent] = useState<ContactSubmission | null>(null);
  const selected = data?.items.find((m) => m.id === q.id) || (current && current.id === q.id ? current : null);

  async function setStatus(msg: ContactSubmission, status: Status) {
    setBusy(true);
    try {
      const updated = await adminApi.updateInbox(msg.id, status);
      setCurrent(updated);
      setData((d) => (d ? { ...d, items: d.items.map((m) => (m.id === msg.id ? updated : m)) } : d));
      reload();
      refreshNotifications();
      showToast({ type: "success", message: `Marked as ${STATUS_LABEL[status].toLowerCase()}` });
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function open(msg: ContactSubmission) {
    setCurrent(msg);
    setQ({ id: msg.id, page: q.page });
    // Opening a new message moves it to "in progress" so other admins see it's being handled.
    if (msg.status === "new") await setStatus(msg, "in_progress");
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await adminApi.deleteInbox(toDelete.id);
      showToast({ type: "success", message: "Message deleted" });
      setToDelete(null);
      setQ({ id: "", page: q.page });
      reload();
      refreshNotifications();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  const counts = data?.counts;

  return (
    <>
      <PageHeader title="Inbox" description="Messages sent through the website contact form." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Card padded={false} className={cx(selected && "hidden lg:block")}>
          <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4">
            <Segmented
              value={q.status}
              onChange={(v) => setQ({ status: v })}
              options={[
                { value: "", label: "All", count: counts?.all },
                { value: "new", label: "New", count: counts?.new },
                { value: "in_progress", label: "Open", count: counts?.in_progress },
                { value: "resolved", label: "Resolved", count: counts?.resolved },
              ]}
            />
            <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or message" />
          </div>
          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading && !data ? (
            <LoadingRows cols={1} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState icon={<IconInbox size={22} />} title={q.status || q.search ? "No messages match" : "Inbox zero"} description={q.status || q.search ? undefined : "New contact form messages will appear here."} />
          ) : (
            <>
              <ul className="divide-y divide-[#EEF1F6]">
                {data.items.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => open(m)}
                      className={cx(
                        "flex w-full cursor-pointer flex-col gap-1 px-4 py-3 text-left transition hover:bg-[#F8FAFD]",
                        q.id === m.id && "bg-[#EEF3FC] hover:bg-[#EEF3FC]"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className={cx("truncate font-body text-sm", m.status === "new" ? "font-bold text-[#101B30]" : "font-medium text-[#344054]")}>
                          {m.status === "new" && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#245FD4] align-middle" aria-label="Unread" />}
                          {m.name}
                        </span>
                        <span className="shrink-0 font-body text-[11px] text-[#94A3B8]">{timeAgo(m.createdAt)}</span>
                      </span>
                      <span className="truncate font-body text-xs text-[#64748B]">{m.about ? titleCase(m.about) : m.email}</span>
                      <span className="line-clamp-2 font-body text-xs text-[#94A3B8]">{m.message}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
            </>
          )}
        </Card>

        <div className={cx(!selected && "hidden lg:block")}>
          {selected ? (
            <Card padded={false}>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF1F6] p-5">
                <div className="min-w-0">
                  <button type="button" onClick={() => setQ({ id: "", page: q.page })} className="mb-2 inline-flex cursor-pointer items-center gap-1 font-body text-xs font-semibold text-[#245FD4] lg:hidden">
                    <IconChevronLeft size={14} /> Back to inbox
                  </button>
                  <h2 className="font-heading text-lg font-semibold text-[#101B30]">{selected.name}</h2>
                  <a href={`mailto:${selected.email}`} className="font-body text-sm text-[#245FD4] hover:underline">
                    {selected.email}
                  </a>
                  <p className="mt-1 font-body text-xs text-[#64748B]">Received {formatDateTime(selected.createdAt)}</p>
                </div>
                <Badge tone={STATUS_TONE[selected.status]} dot>
                  {STATUS_LABEL[selected.status]}
                </Badge>
              </div>
              <div className="flex flex-col gap-4 p-5">
                {(selected.about || selected.emailClient) && (
                  <div className="flex flex-wrap gap-2">
                    {selected.about && <Badge tone="navy">Topic: {titleCase(selected.about)}</Badge>}
                    {selected.emailClient && <Badge tone="slate">Email client: {titleCase(selected.emailClient)}</Badge>}
                  </div>
                )}
                <p className="whitespace-pre-wrap break-words rounded-xl bg-[#F8FAFD] p-4 font-body text-sm leading-relaxed text-[#101B30]">{selected.message}</p>
                {selected.handledBy && <p className="font-body text-xs text-[#64748B]">Last handled by {selected.handledBy}</p>}
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#EEF1F6] p-5">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent("Re: your message to Sig Signature")}&body=${encodeURIComponent(`Hi ${selected.name.split(" ")[0]},\n\n\n\n> ${selected.message.split("\n").join("\n> ")}`)}`}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-cta-gradient px-4 font-body text-sm font-semibold text-white"
                >
                  <IconMail size={16} /> Reply by email
                </a>
                {selected.status !== "resolved" ? (
                  <Button variant="secondary" onClick={() => setStatus(selected, "resolved")} disabled={busy}>
                    Mark resolved
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={() => setStatus(selected, "in_progress")} disabled={busy}>
                    Reopen
                  </Button>
                )}
                {selected.status !== "new" && (
                  <Button variant="ghost" onClick={() => setStatus(selected, "new")} disabled={busy}>
                    Mark as new
                  </Button>
                )}
                <Button variant="ghost" icon={<IconTrash size={16} />} onClick={() => setToDelete(selected)} disabled={busy} className="ml-auto hover:!bg-[#FEF2F2] hover:!text-[#B42318]">
                  Delete
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <EmptyState icon={<IconMail size={22} />} title={q.id && data ? "Message not on this page" : "Select a message"} description="Choose a message from the list to read and reply." />
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Delete this message?"
        description={toDelete ? `The message from ${toDelete.email} will be permanently deleted.` : undefined}
        confirmLabel="Delete message"
      />
    </>
  );
}
