"use client";

import { AdminLink as Link } from "@/components/admin/AdminRouting";
import { useEffect, useMemo, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { IconEye, IconSignature, IconTrash, IconUser } from "@/components/admin/icons";
import {
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  RowMenu,
  LoadingRows,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  SelectInput,
  Spinner,
  Table,
  Td,
  Th,
} from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDateTime, fullName, titleCase, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminSignature } from "@/lib/admin/types";
import { AVAILABLE_TEMPLATES } from "@/lib/templatesData";
import { generateTemplateHtml } from "@/lib/templates/renderTemplateHtml";
import type { TemplateSignatureData } from "@/types/template";
import { showToast } from "@/lib/toast";

const templateName = (id: string) =>
  id === "design-studio" ? "Design Studio" : AVAILABLE_TEMPLATES.find((t) => t.id === id)?.name || titleCase(id);

export default function AdminSignaturesPage() {
  const { me } = useAdmin();
  const [q, setQ] = useQueryState({ search: "", templateId: "", sort: "newest", page: "1" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  const [preview, setPreview] = useState<AdminSignature | null>(null);
  const [toDelete, setToDelete] = useState<AdminSignature | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const limit = me.preferences.defaultListSize || 20;
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.signatures({ search: q.search, templateId: q.templateId, sort: q.sort, page: q.page, limit }),
    [q.search, q.templateId, q.sort, q.page, limit]
  );
  const usage = useAdminData(() => adminApi.templateUsage(), []);

  const templateOptions = useMemo(() => {
    const ids = new Set([...AVAILABLE_TEMPLATES.map((t) => t.id), ...Object.keys(usage.data || {})]);
    return Array.from(ids).sort((a, b) => templateName(a).localeCompare(templateName(b)));
  }, [usage.data]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await adminApi.deleteSignature(toDelete.id);
      showToast({ type: "success", message: `Deleted “${toDelete.name}”` });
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
      <PageHeader
        title="Signatures"
        description="Every signature saved by users. Preview a signature or remove ones that break the rules."
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search signature name or owner email" className="lg:w-96" />
          <div className="grid flex-1 grid-cols-2 gap-2 lg:flex lg:justify-end">
            <SelectInput aria-label="Template" value={q.templateId} onChange={(e) => setQ({ templateId: e.target.value })} className="lg:w-56">
              <option value="">All templates</option>
              {templateOptions.map((id) => (
                <option key={id} value={id}>
                  {templateName(id)}
                  {usage.data?.[id] ? ` (${usage.data[id]})` : ""}
                </option>
              ))}
            </SelectInput>
            <SelectInput aria-label="Sort" value={q.sort} onChange={(e) => setQ({ sort: e.target.value })} className="lg:w-44">
              <option value="newest">Newest first</option>
              <option value="updated">Recently updated</option>
              <option value="oldest">Oldest first</option>
            </SelectInput>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={4} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={<IconSignature size={22} />} title="No signatures found" description={q.search || q.templateId ? "Try a different search or template." : undefined} />
        ) : (
          <>
            <Table className={loading ? "opacity-60" : ""}>
              <thead>
                <tr>
                  <Th>Signature</Th>
                  <Th>Owner</Th>
                  <Th>Template</Th>
                  <Th>Updated</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFD]">
                    <Td className="font-semibold text-[#101B30]">{s.name}</Td>
                    <Td>
                      {s.user.id ? (
                        <Link href={`/admin/users/${s.user.id}`} className="block min-w-0 hover:text-[#245FD4]">
                          <span className="block truncate">{fullName(s.user)}</span>
                          <span className="block truncate text-xs text-[#64748B]">{s.user.email}</span>
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Td>
                    <Td>
                      <Badge tone={s.templateId === "design-studio" ? "violet" : "brand"}>{templateName(s.templateId)}</Badge>
                    </Td>
                    <Td className="text-xs text-[#64748B]">{formatDateTime(s.updatedAt)}</Td>
                    <Td align="right">
                      <div className="flex justify-end">
                        <RowMenu
                          label={`Actions for ${s.name}`}
                          items={[
                            { label: "Preview", icon: <IconEye size={16} />, onSelect: () => setPreview(s) },
                            ...(s.user.id ? [{ label: "View owner", icon: <IconUser size={16} />, href: `/admin/users/${s.user.id}` }] : []),
                            { label: "Delete", icon: <IconTrash size={16} />, tone: "danger" as const, separated: true, onSelect: () => setToDelete(s) },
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

      {preview && <SignaturePreview signature={preview} onClose={() => setPreview(null)} />}

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this signature?"
        description={toDelete ? `“${toDelete.name}” will be removed from ${toDelete.user.email}'s account. This cannot be undone.` : undefined}
        confirmLabel="Delete signature"
      />
    </>
  );
}

function SignaturePreview({ signature, onClose }: { signature: AdminSignature; onClose: () => void }) {
  const { data, error, loading } = useAdminData(() => adminApi.signature(signature.id), [signature.id]);

  const html = useMemo(() => {
    if (!data?.data || data.templateId === "design-studio") return null;
    try {
      return generateTemplateHtml(data.data as unknown as TemplateSignatureData, { preview: true });
    } catch {
      return null;
    }
  }, [data]);

  return (
    <Modal open onClose={onClose} title={signature.name} description={`${templateName(signature.templateId)} · ${signature.user.email}`} size="lg">
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner size={24} />
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : html ? (
        <iframe title="Signature preview" srcDoc={html} sandbox="" className="h-[320px] w-full rounded-xl border border-[#E4E9F2] bg-white" />
      ) : (
        <div className="rounded-xl border border-dashed border-[#D9E1EE] bg-[#F8FAFD] p-6 text-center font-body text-sm text-[#64748B]">
          {data?.templateId === "design-studio"
            ? "This is a free-form Design Studio signature. Its layout is stored as canvas data, so a preview isn't available here."
            : "A preview isn't available for this signature."}
        </div>
      )}
    </Modal>
  );
}
