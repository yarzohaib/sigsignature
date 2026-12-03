"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminUsers,
  updateAdminUser,
  deleteAdminUser,
  type AdminUserItem,
} from "@/app/lib/api";
import { toast } from "@/lib/toast";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminUsers({ search: search.trim(), plan, page });
      setUsers(res.items);
      setTotalPages(Math.max(1, res.pagination.totalPages));
      setTotal(res.pagination.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [search, plan, page]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleTogglePlan(u: AdminUserItem) {
    const nextPlan = u.plan === "pro" ? "free" : "pro";
    setBusyId(u.id);
    try {
      const updated = await updateAdminUser(u.id, { plan: nextPlan });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? { ...item, plan: updated.plan } : item)));
      toast.success(`Updated ${u.email} to ${nextPlan.toUpperCase()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(u: AdminUserItem) {
    if (!window.confirm(`Delete user ${u.email}? This cannot be undone.`)) return;
    setBusyId(u.id);
    try {
      await deleteAdminUser(u.id);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      toast.success(`Deleted ${u.email}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">User Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">{total} total registered accounts</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search by name or email..."
          className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/15"
        />
        <select
          value={plan}
          onChange={(e) => {
            setPage(1);
            setPlan(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#245FD4]"
        >
          <option value="">All Plans</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Plan</th>
                <th className="px-5 py-3 font-semibold">Signatures</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {`${u.firstName || ""} ${u.lastName || ""}`.trim() || "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          u.plan === "pro"
                            ? "bg-[#EBF2FE] text-[#245FD4]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{u._count?.signatures ?? 0}</td>
                    <td className="px-5 py-3 text-slate-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void handleTogglePlan(u)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        {u.plan === "pro" ? "Set Free" : "Upgrade Pro"}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() => void handleDelete(u)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
