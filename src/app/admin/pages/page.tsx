"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useState } from "react";
import { IconEdit, IconExternal, IconEye, IconEyeOff, IconPage, IconPlus, IconTrash } from "@/components/admin/icons";
import { Badge, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, LoadingRows, RowMenu, PageHeader, SearchInput, Table, Td, Th } from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { formatDateTime, useAdminData } from "@/lib/admin/format";
import type { AdminPage } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

export default function AdminPagesPage() {
  const { data, setData, error, loading, reload } = useAdminData(() => adminApi.pages(), []);
  const [search, setSearch] = useState("");
  const [toDelete, setToDelete] = useState<AdminPage | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const q = search.trim().toLowerCase();
  const items = (data || []).filter((p) => !q || p.title.toLowerCase().includes(q) || p.slug.includes(q));

  async function toggle(page: AdminPage) {
    setBusy(page.id);
    try {
      const updated = await adminApi.updatePage(page.id, { isPublished: !page.isPublished });
      setData((list) => (list || []).map((p) => (p.id === page.id ? updated : p)));
      await revalidatePublic(["cms-pages"], [`/pages/${page.slug}`]);
      showToast({ type: "success", message: updated.isPublished ? `“${page.title}” is live at /pages/${page.slug}` : `“${page.title}” is now hidden` });
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(toDelete.id);
    try {
      await adminApi.deletePage(toDelete.id);
      await revalidatePublic(["cms-pages"], [`/pages/${toDelete.slug}`]);
      setData((list) => (list || []).filter((p) => p.id !== toDelete.id));
      showToast({ type: "success", message: `Deleted “${toDelete.title}”` });
      setToDelete(null);
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Pages & content"
        description="Build standalone website pages from sections (headings, text, images, calls to action and FAQs). Published pages live at /pages/your-slug."
        actions={
          <ButtonLink href="/admin/pages/new" icon={<IconPlus size={16} />}>
            New page
          </ButtonLink>
        }
      />
      <Card padded={false}>
        <div className="flex items-center justify-between gap-3 border-b border-[#EEF1F6] p-4">
          <SearchInput value={search} onChange={setSearch} placeholder="Search pages" className="sm:w-80" />
          {data && <span className="hidden font-body text-xs text-[#64748B] sm:block">{data.length} page{data.length === 1 ? "" : "s"}</span>}
        </div>
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<IconPage size={22} />}
            title={q ? "No pages match" : "No pages yet"}
            description={q ? undefined : "Create landing pages, announcements or policy pages without a deploy."}
            action={
              !q && (
                <ButtonLink href="/admin/pages/new" icon={<IconPlus size={16} />}>
                  New page
                </ButtonLink>
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Page</Th>
                <Th>Status</Th>
                <Th className="hidden md:table-cell">Sections</Th>
                <Th className="hidden md:table-cell">Updated</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {items.map((page) => (
                <tr key={page.id} className="hover:bg-[#F8FAFD]">
                  <Td>
                    <Link href={`/admin/pages/${page.id}`} className="block font-semibold text-[#101B30] hover:text-[#245FD4]">
                      {page.title}
                    </Link>
                    <span className="font-mono text-[11px] text-[#94A3B8]">/pages/{page.slug}</span>
                  </Td>
                  <Td>{page.isPublished ? <Badge tone="green" dot>Published</Badge> : <Badge tone="slate" dot>Draft</Badge>}</Td>
                  <Td className="hidden text-sm md:table-cell">{page.sections.length}</Td>
                  <Td className="hidden text-xs text-[#64748B] md:table-cell">
                    {formatDateTime(page.updatedAt)}
                    {page.updatedBy && <span className="block truncate">{page.updatedBy}</span>}
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end">
                      <RowMenu
                        label={`Actions for ${page.title}`}
                        disabled={busy === page.id}
                        items={[
                          ...(page.isPublished ? [{ label: "View live", icon: <IconExternal size={16} />, href: `/pages/${page.slug}`, external: true }] : []),
                          { label: "Edit", icon: <IconEdit size={16} />, href: `/admin/pages/${page.id}` },
                          page.isPublished
                            ? { label: "Unpublish", icon: <IconEyeOff size={16} />, onSelect: () => toggle(page) }
                            : { label: "Publish", icon: <IconEye size={16} />, onSelect: () => toggle(page) },
                          { label: "Delete", icon: <IconTrash size={16} />, tone: "danger" as const, separated: true, onSelect: () => setToDelete(page) },
                        ]}
                      />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={Boolean(toDelete && busy === toDelete.id)}
        title="Delete this page?"
        description={toDelete ? `“${toDelete.title}” will be permanently deleted${toDelete.isPublished ? ` and /pages/${toDelete.slug} will stop working` : ""}.` : undefined}
        confirmLabel="Delete page"
      />
    </>
  );
}
