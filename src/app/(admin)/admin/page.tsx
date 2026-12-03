"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { fetchAdminStats, ApiError, type AdminStats } from "@/app/lib/api";

const PLAN_COLORS = ["#94A3B8", "#245FD4"];
const INTEGRATION_COLORS = ["#245FD4", "#022977", "#10B981"];

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, status: err.statusCode });
      } else {
        setError({ message: err instanceof Error ? err.message : "Failed to load admin stats" });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-2xl bg-white border border-slate-200" />
          <div className="h-80 rounded-2xl bg-white border border-slate-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs max-w-lg mx-auto mt-12">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 font-bold">
          {error.status === 403 ? "403" : "!"}
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {error.status === 403 ? "Admin Access Required" : "Unable to Load Dashboard"}
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">{error.message}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-5 rounded-xl bg-[#245FD4] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const { overview, charts, recentUsers } = stats;
  const totalIntegrations =
    overview.gmailConnections + overview.zohoConnections + overview.workspaceClaims;

  const kpis = [
    { label: "Total Registered Users", value: overview.totalUsers, sub: `${overview.freeUsers} Free · ${overview.proUsers} Pro` },
    { label: "Pro Subscribers", value: overview.proUsers, sub: `${overview.totalUsers ? Math.round((overview.proUsers / overview.totalUsers) * 100) : 0}% conversion` },
    { label: "Total Signatures", value: overview.totalSignatures, sub: `${overview.totalTeams} active teams` },
    { label: "Active Integrations", value: totalIntegrations, sub: `${overview.gmailConnections} Gmail · ${overview.zohoConnections} Zoho` },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Platform Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time metrics, growth trends, and recent registrations
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer shadow-2xs"
        >
          Refresh Data
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
          >
            <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#0B1A3D]">
              {kpi.value.toLocaleString()}
            </p>
            <p className="mt-1.5 text-xs text-slate-500">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900">User Registrations (Last 30 Days)</h3>
          <p className="text-xs text-slate-500 mb-4">Daily new signups</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.userGrowth}>
                <defs>
                  <linearGradient id="userGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#245FD4" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#245FD4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" name="New Users" stroke="#245FD4" strokeWidth={2} fill="url(#userGrowthGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900">Signatures Created (Last 30 Days)</h3>
          <p className="text-xs text-slate-500 mb-4">Daily signature creation volume</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.signatureGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748B" }} tickFormatter={(v) => String(v).slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="count" name="Signatures" fill="#022977" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900">Plan Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Free vs. Pro accounts</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.planDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {charts.planDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PLAN_COLORS[idx % PLAN_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-bold text-slate-900">Integration Adoption</h3>
          <p className="text-xs text-slate-500 mb-4">Connected email providers</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.integrationAdoption} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: "#64748B" }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: "#334155" }} />
                <Tooltip />
                <Bar dataKey="count" name="Connections" radius={[0, 4, 4, 0]}>
                  {charts.integrationAdoption.map((entry, idx) => (
                    <Cell key={entry.name} fill={INTEGRATION_COLORS[idx % INTEGRATION_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Users Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">Recent Registrations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Plan</th>
                <th className="px-5 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentUsers.map((u) => (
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
                  <td className="px-5 py-3 text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
