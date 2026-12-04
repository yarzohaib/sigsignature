"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { IconPlug, IconTrash, IconUser } from "@/components/admin/icons";
import {
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowMenu,
  LoadingRows,
  PageHeader,
  Pagination,
  SearchInput,
  Segmented,
  Table,
  Td,
  Th,
} from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDate, formatDateTime, fullName, timeAgo, titleCase, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminConnection } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const PROVIDER_LABEL: Record<string, string> = { gmail: "Gmail", zoho: "Zoho Mail", outlook: "Outlook" };
const providerLabel = (p: string) => PROVIDER_LABEL[p] || titleCase(p);

export default function AdminIntegrationsPage() {
  const { me } = useAdmin();
  const [q, setQ] = useQueryState({ provider: "", search: "", page: "1" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  const [toRemove, setToRemove] = useState<AdminConnection | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const limit = me.preferences.defaultListSize || 20;
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.integrations({ provider: q.provider, search: q.search, page: q.page, limit }),
    [q.provider, q.search, q.page, limit]
  );

  async function confirmRemove() {
    if (!toRemove) return;
    setRemoving(true);
    try {
      await adminApi.deleteIntegration(toRemove.id);
      showToast({ type: "success", message: `Disconnected ${toRemove.accountEmail}` });
      setToRemove(null);
      reload();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      <PageHeader title="Integrations" description="Mailbox connections users made to push signatures automatically, plus verified Google Workspace domains." />

      <Card padded={false} title="Mailbox connections" className="mb-5">
        <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4 lg:flex-row lg:items-center lg:justify-between">
          <Segmented
            value={q.provider}
            onChange={(v) => setQ({ provider: v })}
            options={[
              { value: "", label: "All" },
              { value: "gmail", label: "Gmail" },
              { value: "zoho", label: "Zoho Mail" },
            ]}
          />
          <SearchInput value={search} onChange={setSearch} placeholder="Search mailbox or owner email" className="lg:w-80" />
        </div>
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={5} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<IconPlug size={22} />} title="No connections found" />
        ) : (
          <>
            <Table className={loading ? "opacity-60" : ""}>
              <thead>
                <tr>
                  <Th>Mailbox</Th>
                  <Th>Provider</Th>
                  <Th className="hidden md:table-cell">Owner</Th>
                  <Th className="hidden lg:table-cell">Last push</Th>
                  <Th className="hidden lg:table-cell">Connected</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFD]">
                    <Td className="font-medium text-[#101B30]">{c.accountEmail}</Td>
                    <Td>
                      <Badge tone={c.provider === "gmail" ? "red" : c.provider === "zoho" ? "amber" : "brand"}>{providerLabel(c.provider)}</Badge>
                    </Td>
                    <Td className="hidden md:table-cell">
                      {c.user.id ? (
                        <Link href={`/admin/users/${c.user.id}`} className="block hover:text-[#245FD4]">
                          <span className="block truncate">{fullName(c.user)}</span>
                          <span className="block truncate text-xs text-[#64748B]">{c.user.email}</span>
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Td>
                    <Td className="hidden text-xs text-[#64748B] lg:table-cell">
                      <span title={formatDateTime(c.lastPushedAt)}>{c.lastPushedAt ? timeAgo(c.lastPushedAt) : "Never"}</span>
                    </Td>
                    <Td className="hidden text-xs text-[#64748B] lg:table-cell">{formatDate(c.createdAt)}</Td>
                    <Td align="right">
                      <div className="flex justify-end">
                        <RowMenu
                          label={`Actions for ${c.accountEmail}`}
                          items={[
                            ...(c.user.id ? [{ label: "View owner", icon: <IconUser size={16} />, href: `/admin/users/${c.user.id}` }] : []),
                            { label: "Disconnect", icon: <IconTrash size={16} />, tone: "danger" as const, separated: Boolean(c.user.id), onSelect: () => setToRemove(c) },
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

      <Card padded={false} title="Google Workspace domains" description="Domains whose admins connected Sig Signature for organisation-wide rollout.">
        {!data ? (
          error ? null : <LoadingRows rows={2} cols={4} />
        ) : data.workspaces.length === 0 ? (
          <EmptyState title="No Workspace domains connected" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Domain</Th>
                <Th className="hidden md:table-cell">Admin</Th>
                <Th>DNS</Th>
                <Th className="hidden lg:table-cell">Last push</Th>
                <Th className="hidden lg:table-cell">Owner</Th>
              </tr>
            </thead>
            <tbody>
              {data.workspaces.map((w) => (
                <tr key={w.domain}>
                  <Td className="font-medium text-[#101B30]">{w.domain}</Td>
                  <Td className="hidden text-sm md:table-cell">{w.adminEmail}</Td>
                  <Td>{w.dnsVerifiedAt ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending</Badge>}</Td>
                  <Td className="hidden text-xs text-[#64748B] lg:table-cell">{w.lastPushedAt ? timeAgo(w.lastPushedAt) : "Never"}</Td>
                  <Td className="hidden lg:table-cell">
                    {w.ownerId ? (
                      <Link href={`/admin/users/${w.ownerId}`} className="text-sm hover:text-[#245FD4]">
                        {w.ownerEmail}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(toRemove)}
        onClose={() => setToRemove(null)}
        onConfirm={confirmRemove}
        loading={removing}
        title="Disconnect this mailbox?"
        description={
          toRemove
            ? `${toRemove.accountEmail} (${providerLabel(toRemove.provider)}) will be disconnected and its stored tokens deleted. Its owner will need to reconnect it to push signatures again.`
            : undefined
        }
        confirmLabel="Disconnect"
      />
    </>
  );
}
