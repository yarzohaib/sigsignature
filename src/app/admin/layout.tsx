import type { Metadata } from "next";
import { headers } from "next/headers";
import AdminShell from "@/components/admin/AdminShell";
import { AdminRoutingProvider } from "@/components/admin/AdminRouting";
import { isAdminHost, publicOriginForAdminHost } from "@/lib/admin/paths";

export const metadata: Metadata = {
  title: "Admin | Sig Signature",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The middleware rewrites admin-host requests into /admin/*, so the Host header tells
  // us whether links should be "/users" (admin host) or "/admin/users" (public site).
  // This only shapes URLs — access is enforced by the backend admin API.
  const h = await headers();
  const host = h.get("host") || "";
  const onAdminHost = isAdminHost(host);
  const proto = h.get("x-forwarded-proto") === "http" ? "http" : "https";
  const publicOrigin = onAdminHost ? publicOriginForAdminHost(host, proto) : "";

  return (
    <AdminRoutingProvider onAdminHost={onAdminHost} publicOrigin={publicOrigin}>
      <AdminShell>{children}</AdminShell>
    </AdminRoutingProvider>
  );
}
