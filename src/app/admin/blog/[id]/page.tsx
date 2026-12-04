"use client";

import { use } from "react";
import BlogEditor from "@/components/admin/BlogEditor";
import { ErrorState, PageHeader, Skeleton } from "@/components/admin/ui";
import { adminApi } from "@/lib/admin/api";
import { useAdminData } from "@/lib/admin/format";

export default function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error, loading, reload } = useAdminData(() => adminApi.blog(id), [id]);

  if (error) {
    return (
      <>
        <PageHeader back={{ href: "/admin/blog", label: "All posts" }} title="Post not available" />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }
  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }
  return <BlogEditor key={data.id} post={data} />;
}
