"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { IconUsers } from "@/components/admin/icons";
import { Avatar, Badge, Card, EmptyState, ErrorState, LoadingRows, PageHeader, Pagination, SearchInput, SelectInput, Table, Td, Th } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { formatDate, fullName, timeAgo, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";

export default function AdminUsersPage() {
  const { me } = useAdmin();
  const [q, setQ] = useQueryState({ search: "", plan: "", status: "", verified: "", sort: "newest", page: "1" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const limit = me.preferences.defaultListSize || 20;
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.users({ search: q.search, plan: q.plan, status: q.status, verified: q.verified, sort: q.sort, page: q.page, limit }),
    [q.search, q.plan, q.status, q.verified, q.sort, q.page, limit]
  );

  const filtersActive = Boolean(q.search || q.plan || q.status || q.verified);

  return (
    <>
      <PageHeader title="Users" description="Search, filter and manage every Sig Signature account." />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or company" className="lg:w-80" />
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4 lg:flex lg:justify-end">
            <SelectInput aria-label="Plan" value={q.plan} onChange={(e) => setQ({ plan: e.target.value })} className="lg:w-36">
              <option value="">All plans</option>
              <option value="free">Free</option>
              <option value="pro">Pro</option>
            </SelectInput>
            <SelectInput aria-label="Status" value={q.status} onChange={(e) => setQ({ status: e.target.value })} className="lg:w-36">
              <option value="">Any status</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </SelectInput>
            <SelectInput aria-label="Email verification" value={q.verified} onChange={(e) => setQ({ verified: e.target.value })} className="lg:w-40">
              <option value="">Verified & unverified</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </SelectInput>
            <SelectInput aria-label="Sort" value={q.sort} onChange={(e) => setQ({ sort: e.target.value })} className="lg:w-44">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="lastActive">Recently active</option>
              <option value="signatures">Most signatures</option>
              <option value="name">Name A–Z</option>
              <option value="email">Email A–Z</option>
            </SelectInput>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={5} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={22} />}
            title={filtersActive ? "No users match these filters" : "No users yet"}
            description={filtersActive ? "Try a different search or clear the filters." : undefined}
          />
        ) : (
          <>
            <Table className={loading ? "opacity-60 transition" : "transition"}>
              <thead>
                <tr>
                  <Th>User</Th>
                  <Th>Plan</Th>
                  <Th>Status</Th>
                  <Th align="right">Signatures</Th>
                  <Th>Last active</Th>
                  <Th>Joined</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F8FAFD]">
                    <Td>
                      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3">
                        <Avatar user={u} src={u.avatarUrl} size={34} />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[#101B30] hover:text-[#245FD4]">{fullName(u)}</span>
                          <span className="block truncate text-xs text-[#64748B]">{u.email}</span>
                        </span>
                      </Link>
                    </Td>
                    <Td>{u.plan === "pro" ? <Badge tone="brand">Pro</Badge> : <Badge>Free</Badge>}</Td>
                    <Td>
                      <div className="flex flex-wrap gap-1">
                        {u.isActive ? <Badge tone="green" dot>Active</Badge> : <Badge tone="red" dot>Suspended</Badge>}
                        {!u.isVerified && <Badge tone="amber">Unverified</Badge>}
                      </div>
                    </Td>
                    <Td align="right" className="tabular-nums">{u.signatureCount}</Td>
                    <Td className="text-xs text-[#64748B]">{timeAgo(u.lastActiveAt)}</Td>
                    <Td className="text-xs text-[#64748B]">{formatDate(u.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
          </>
        )}
      </Card>
    </>
  );
}
