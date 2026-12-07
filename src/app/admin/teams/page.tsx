"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { IconEye, IconTeam, IconTrash, IconUser } from "@/components/admin/icons";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DefinitionList,
  EmptyState,
  ErrorState,
  Field,
  RowMenu,
  LoadingRows,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  Table,
  Td,
  TextInput,
  Th,
} from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDate, formatDateTime, fullName, titleCase, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminTeam } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

export default function AdminTeamsPage() {
  const { me } = useAdmin();
  const [q, setQ] = useQueryState({ search: "", page: "1", team: "" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  const [toDelete, setToDelete] = useState<AdminTeam | { id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const limit = me.preferences.defaultListSize || 20;
  const { data, error, loading, reload } = useAdminData(() => adminApi.teams({ search: q.search, page: q.page, limit }), [q.search, q.page, limit]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await adminApi.deleteTeam(toDelete.id);
      showToast({ type: "success", message: `Deleted team “${toDelete.name}”` });
      if (q.team === toDelete.id) setQ({ team: "", page: q.page });
      setToDelete(null);
      reload();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Teams" description="Company teams that roll out signatures to their members. Adjust seat limits or remove abandoned teams." />
      <Card padded={false}>
        <div className="border-b border-[#EEF1F6] p-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search team name or owner email" className="sm:w-96" />
        </div>
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={5} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<IconTeam size={22} />} title={q.search ? "No teams match" : "No teams yet"} />
        ) : (
          <>
            <Table className={loading ? "opacity-60" : ""}>
              <thead>
                <tr>
                  <Th>Team</Th>
                  <Th>Owner</Th>
                  <Th>Members</Th>
                  <Th className="hidden lg:table-cell">Created</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFD]">
                    <Td>
                      <button type="button" onClick={() => setQ({ team: t.id, page: q.page })} className="cursor-pointer text-left font-semibold text-[#101B30] hover:text-[#245FD4]">
                        {t.name}
                      </button>
                      <span className="block text-xs text-[#64748B]">{titleCase(t.kind)}</span>
                    </Td>
                    <Td>
                      {t.owner.id ? (
                        <Link href={`/admin/users/${t.owner.id}`} className="block hover:text-[#245FD4]">
                          <span className="block truncate">{fullName(t.owner)}</span>
                          <span className="block truncate text-xs text-[#64748B]">{t.owner.email}</span>
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Td>
                    <Td>
                      <SeatMeter used={t.memberCount} limit={t.memberLimit} />
                      <span className="mt-1 block text-[11px] text-[#64748B]">{t.acceptedCount} accepted</span>
                    </Td>
                    <Td className="hidden text-xs text-[#64748B] lg:table-cell">{formatDate(t.createdAt)}</Td>
                    <Td align="right">
                      <div className="flex justify-end">
                        <RowMenu
                          label={`Actions for ${t.name}`}
                          items={[
                            { label: "View team", icon: <IconEye size={16} />, onSelect: () => setQ({ team: t.id, page: q.page }) },
                            ...(t.owner.id ? [{ label: "View owner", icon: <IconUser size={16} />, href: `/admin/users/${t.owner.id}` }] : []),
                            { label: "Delete team", icon: <IconTrash size={16} />, tone: "danger" as const, separated: true, onSelect: () => setToDelete(t) },
                          ]}
                        />
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
          </>
        )}
      </Card>

      {q.team && <TeamDetail id={q.team} onClose={() => setQ({ team: "", page: q.page })} onChanged={reload} onDelete={(t) => setToDelete(t)} />}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this team?"
        description={toDelete ? `“${toDelete.name}” and all of its member invitations will be removed. Members keep their own accounts.` : undefined}
        confirmLabel="Delete team"
        requireText={toDelete?.name}
      />
    </>
  );
}

function SeatMeter({ used, limit }: { used: number; limit: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const full = used >= limit;
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEF1F6]" role="meter" aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit} aria-label="Seats used">
        <div className={`h-full rounded-full ${full ? "bg-[#D97706]" : "bg-[#245FD4]"}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-[#101B30] tabular-nums">
        {used}/{limit}
      </span>
    </div>
  );
}

function TeamDetail({ id, onClose, onChanged, onDelete }: { id: string; onClose: () => void; onChanged: () => void; onDelete: (t: { id: string; name: string }) => void }) {
  const { data, setData, error, loading } = useAdminData(() => adminApi.team(id), [id]);
  const [limitDraft, setLimit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const limit = limitDraft ?? (data ? String(data.memberLimit) : "");

  const n = Number(limit);
  const limitError = !Number.isInteger(n) || n < 1 || n > 1000 ? "Enter a whole number from 1 to 1000" : data && n < data.members.length ? `This team already has ${data.members.length} members` : null;

  async function saveLimit() {
    if (!data || limitError) return;
    setSaving(true);
    try {
      const updated = await adminApi.updateTeam(data.id, n);
      setData(updated);
      setLimit(null);
      onChanged();
      showToast({ type: "success", message: `Seat limit set to ${n}` });
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} size="lg" title={data?.name || "Team"} description={data ? `${titleCase(data.kind)} team · created ${formatDate(data.createdAt)}` : undefined}>
      {loading && !data ? (
        <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading">
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-36" />
              </div>
            ))}
          </div>
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : data ? (
        <div className="flex flex-col gap-5">
          <DefinitionList
            items={[
              {
                label: "Owner",
                value: data.owner.id ? (
                  <Link href={`/admin/users/${data.owner.id}`} className="text-[#245FD4] hover:underline">
                    {fullName(data.owner)} ({data.owner.email})
                  </Link>
                ) : (
                  "—"
                ),
              },
              { label: "Template", value: titleCase(data.templateId) },
              { label: "Members", value: `${data.members.length} of ${data.memberLimit} seats` },
              { label: "Last updated", value: formatDateTime(data.updatedAt) },
            ]}
          />
          <div className="flex flex-col gap-2 rounded-xl border border-[#EEF1F6] p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field label="Seat limit" htmlFor="team-limit" error={limit ? limitError : null} hint="Maximum members this team can invite.">
                <TextInput id="team-limit" type="number" min={1} max={1000} value={limit} onChange={(e) => setLimit(e.target.value)} invalid={Boolean(limitError)} />
              </Field>
            </div>
            <Button onClick={saveLimit} loading={saving} disabled={Boolean(limitError) || n === data.memberLimit}>
              Save limit
            </Button>
          </div>
          <div>
            <p className="mb-2 font-heading text-sm font-semibold text-[#101B30]">Members</p>
            {data.members.length === 0 ? (
              <p className="rounded-xl bg-[#F8FAFD] p-4 text-center font-body text-sm text-[#64748B]">No members invited yet.</p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#EEF1F6]">
                <Table>
                  <thead>
                    <tr>
                      <Th>Member</Th>
                      <Th>Status</Th>
                      <Th className="hidden sm:table-cell">Invited</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.members.map((m) => (
                      <tr key={m.id}>
                        <Td>
                          <span className="block font-medium text-[#101B30]">{m.name || m.email}</span>
                          <span className="block text-xs text-[#64748B]">
                            {m.email}
                            {m.jobTitle ? ` · ${m.jobTitle}` : ""}
                          </span>
                        </Td>
                        <Td>
                          {m.acceptedAt ? (
                            <Badge tone="green">Accepted</Badge>
                          ) : m.sentAt ? (
                            <Badge tone="amber">Invited{m.sendCount > 1 ? ` ×${m.sendCount}` : ""}</Badge>
                          ) : (
                            <Badge tone="slate">{titleCase(m.status || "pending")}</Badge>
                          )}
                        </Td>
                        <Td className="hidden text-xs text-[#64748B] sm:table-cell">{formatDate(m.sentAt || m.createdAt)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
          <div className="flex justify-end border-t border-[#EEF1F6] pt-4">
            <Button variant="secondary" icon={<IconTrash size={16} />} onClick={() => onDelete({ id: data.id, name: data.name })} className="hover:!border-[#FECACA] hover:!bg-[#FEF2F2] hover:!text-[#B42318]">
              Delete team
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
