"use client";

import { use } from "react";
import PageEditor from "@/components/admin/PageEditor";
import { ErrorState, PageHeader, Skeleton } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { useAdminData } from "@/lib/admin/format";

export default function EditCmsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, loading, reload } = useAdminData(() => adminApi.page(id), [id]);

  if (error) {
    return (
      <>
        <PageHeader back={{ href: "/admin/pages", label: "All pages" }} title="Page not available" />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }
  if (loading || !data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  return <PageEditor key={data.id} page={data} />;
}
