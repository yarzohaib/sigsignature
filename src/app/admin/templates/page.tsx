"use client";

import { useEffect, useMemo, useState } from "react";
import { useOpenPublic } from "@/components/admin/AdminRouting";
import CategoryManager, { fetchSiteConfig } from "@/components/admin/CategoryManager";
import { IconArrowDown, IconArrowUp, IconEdit, IconExternal, IconEye, IconEyeOff, IconPlus, IconRefresh, IconTemplate, IconTrash } from "@/components/admin/icons";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Modal,
  PageHeader,
  SearchInput,
  Segmented,
  SelectInput,
  Skeleton,
  TextArea,
  TextInput,
  Toggle,
} from "@/components/admin/ui";
import TemplateSignatureThumbnail from "@/components/templates/TemplateSignatureThumbnail";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { slugify, useAdminData } from "@/lib/admin/format";
import type { AdminTemplateEntry, TemplateEntryConfig } from "@/lib/admin/types";
import { buildCatalog, DEFAULT_TEMPLATE_CATEGORIES } from "@/lib/templates/catalog";
import { AVAILABLE_TEMPLATES } from "@/lib/templatesData";
import { showToast } from "@/lib/toast";
import type { TemplateItem } from "@/types/template";

const FONTS = ["Inter", "Arial", "Helvetica", "Georgia", "Verdana", "Tahoma", "Trebuchet MS", "Times New Roman", "Roboto", "DM Sans", "Arimo"];
const BUILTIN_IDS = new Set(AVAILABLE_TEMPLATES.map((t) => t.id));

interface Row {
  item: TemplateItem;
  entry: AdminTemplateEntry | null;
  builtin: boolean;
  published: boolean;
  usage: number;
}

export default function AdminTemplatesPage() {
  const openPublic = useOpenPublic();
  const { data: entries, setData: setEntries, error, loading, reload } = useAdminData(() => adminApi.templates(), []);
  const usage = useAdminData(() => adminApi.templateUsage(), []);
  const [categories, setCategories] = useState<string[]>(DEFAULT_TEMPLATE_CATEGORIES);
  const [filter, setFilter] = useState<"all" | "published" | "hidden" | "custom">("all");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [confirm, setConfirm] = useState<Row | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetchSiteConfig()
      .then((c) => c["template.categories"] && setCategories(c["template.categories"]))
      .catch(() => {});
  }, []);

  const rows: Row[] = useMemo(() => {
    if (!entries) return [];
    const { all } = buildCatalog(entries as never, categories);
    const bySlug = new Map(entries.map((e) => [e.slug, e]));
    return all.map((item) => {
      const entry = bySlug.get(item.id) || null;
      return {
        item,
        entry,
        builtin: BUILTIN_IDS.has(item.id),
        published: entry ? entry.isPublished : true,
        // Variants save signatures under their base design id.
        usage: usage.data?.[item.id] || 0,
      };
    });
  }, [entries, categories, usage.data]);

  const visibleRows = rows.filter((r) => {
    if (filter === "published" && !r.published) return false;
    if (filter === "hidden" && r.published) return false;
    if (filter === "custom" && r.builtin) return false;
    if (category && r.item.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (q && !r.item.name.toLowerCase().includes(q) && !r.item.id.includes(q)) return false;
    return true;
  });

  const categoryUsage = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows) m[r.item.category] = (m[r.item.category] || 0) + 1;
    return m;
  }, [rows]);

  async function afterChange() {
    await revalidatePublic(["cms-templates"], ["/templates"]);
  }

  /** Make sure a built-in template has a catalog entry so it can be overridden/reordered. */
  async function ensureEntry(row: Row, sortOrder?: number): Promise<AdminTemplateEntry> {
    if (row.entry) return row.entry;
    const created = await adminApi.createTemplate({
      slug: row.item.id,
      name: row.item.name,
      category: row.item.category,
      description: row.item.description,
      isPublished: true,
      sortOrder: sortOrder ?? rows.indexOf(row),
    });
    return created;
  }

  async function togglePublished(row: Row) {
    setBusyId(row.item.id);
    try {
      const entry = await ensureEntry(row);
      const updated = await adminApi.updateTemplate(entry.id, { isPublished: !row.published });
      setEntries((list) => upsert(list || [], updated));
      await afterChange();
      showToast({ type: "success", message: updated.isPublished ? `“${row.item.name}” is now visible in the gallery` : `“${row.item.name}” is hidden from the gallery` });
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function move(row: Row, dir: -1 | 1) {
    const index = rows.indexOf(row);
    const target = index + dir;
    if (target < 0 || target >= rows.length) return;
    setBusyId(row.item.id);
    try {
      // Every row needs an entry to hold its position.
      const ensured: AdminTemplateEntry[] = [];
      for (let i = 0; i < rows.length; i++) ensured.push(await ensureEntry(rows[i], i));
      const order = ensured.map((e) => e.id);
      [order[index], order[target]] = [order[target], order[index]];
      const updated = await adminApi.reorderTemplates(order);
      setEntries(updated);
      await afterChange();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
      reload();
    } finally {
      setBusyId(null);
    }
  }

  async function removeEntry(row: Row) {
    if (!row.entry) return;
    setBusyId(row.item.id);
    try {
      await adminApi.deleteTemplate(row.entry.id);
      setEntries((list) => (list || []).filter((e) => e.id !== row.entry!.id));
      await afterChange();
      showToast({ type: "success", message: row.builtin ? `“${row.item.name}” reset to its default settings` : `Deleted “${row.item.name}”` });
      setConfirm(null);
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  const counts = {
    all: rows.length,
    published: rows.filter((r) => r.published).length,
    hidden: rows.filter((r) => !r.published).length,
    custom: rows.filter((r) => !r.builtin).length,
  };

  return (
    <>
      <PageHeader
        title="Signature templates"
        description="Control which templates appear in the gallery, their order, names, categories and starting styles. Changes go live on the website immediately."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCatOpen(true)}>
              Manage categories
            </Button>
            <Button icon={<IconPlus size={16} />} onClick={() => setEditing("new")}>
              New template
            </Button>
          </>
        }
      />

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4 xl:flex-row xl:items-center xl:justify-between">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "published", label: "Published", count: counts.published },
              { value: "hidden", label: "Hidden", count: counts.hidden },
              { value: "custom", label: "Custom variants", count: counts.custom },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <SelectInput aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="sm:w-44">
              <option value="">All categories</option>
              {Array.from(new Set([...categories, ...rows.map((r) => r.item.category)])).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectInput>
            <SearchInput value={search} onChange={setSearch} placeholder="Search templates" />
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !entries ? (
          <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : visibleRows.length === 0 ? (
          <EmptyState icon={<IconTemplate size={22} />} title="No templates match" description="Try another filter or search." />
        ) : (
          <ul className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleRows.map((row) => {
              const index = rows.indexOf(row);
              const busy = busyId === row.item.id;
              return (
                <li key={row.item.id} className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition ${row.published ? "border-[#E4E9F2]" : "border-dashed border-[#C1C1C1] opacity-75"}`}>
                  <div className="relative h-44 overflow-hidden border-b border-[#EEF1F6] bg-[#F8FAFD]">
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-3">
                      <TemplateSignatureThumbnail template={row.item} />
                    </div>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1">
                      {!row.published && <Badge tone="slate">Hidden</Badge>}
                      {!row.builtin && <Badge tone="violet">Variant</Badge>}
                      {row.builtin && row.entry && <Badge tone="brand">Customized</Badge>}
                      {row.item.isPopular && <Badge tone="amber">Popular</Badge>}
                    </div>
                    <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 font-body text-[11px] font-semibold text-[#64748B] shadow-sm tabular-nums">#{index + 1}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-heading text-sm font-semibold text-[#101B30]">{row.item.name}</p>
                        <p className="truncate font-mono text-[11px] text-[#94A3B8]">{row.item.id}</p>
                      </div>
                      <Badge tone="brand">{row.item.category}</Badge>
                    </div>
                    <p className="mt-2 line-clamp-2 font-body text-xs text-[#64748B]">{row.item.description}</p>
                    <p className="mt-2 font-body text-[11px] text-[#94A3B8]">
                      {row.builtin ? `${row.usage} saved signature${row.usage === 1 ? "" : "s"}` : `Based on ${AVAILABLE_TEMPLATES.find((t) => t.id === row.item.defaultData.templateId)?.name || row.item.defaultData.templateId}`}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-1 pt-4">
                      <div className="flex gap-1">
                        <IconButton label="Move earlier" onClick={() => move(row, -1)} disabled={busy || index === 0 || Boolean(search || category || filter !== "all")}>
                          <IconArrowUp size={16} />
                        </IconButton>
                        <IconButton label="Move later" onClick={() => move(row, 1)} disabled={busy || index === rows.length - 1 || Boolean(search || category || filter !== "all")}>
                          <IconArrowDown size={16} />
                        </IconButton>
                      </div>
                      <div className="flex gap-1">
                        <IconButton label="Open in gallery" onClick={() => openPublic(`/templates?template=${encodeURIComponent(row.item.id)}`)}>
                          <IconExternal size={16} />
                        </IconButton>
                        <IconButton label={row.published ? "Hide from gallery" : "Publish to gallery"} onClick={() => togglePublished(row)} disabled={busy}>
                          {row.published ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                        </IconButton>
                        <IconButton label="Edit template" onClick={() => setEditing(row)} disabled={busy}>
                          <IconEdit size={16} />
                        </IconButton>
                        {row.entry && (
                          <IconButton
                            label={row.builtin ? "Reset to default" : "Delete variant"}
                            onClick={() => setConfirm(row)}
                            disabled={busy}
                            className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]"
                          >
                            {row.builtin ? <IconRefresh size={16} /> : <IconTrash size={16} />}
                          </IconButton>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {(search || category || filter !== "all") && visibleRows.length > 0 && (
          <p className="border-t border-[#EEF1F6] px-5 py-3 font-body text-xs text-[#64748B]">Clear filters to reorder templates.</p>
        )}
      </Card>

      {editing && (
        <TemplateEditorModal
          row={editing === "new" ? null : editing}
          categories={categories}
          existingIds={new Set(rows.map((r) => r.item.id))}
          onClose={() => setEditing(null)}
          onSaved={async (entry) => {
            setEntries((list) => upsert(list || [], entry));
            await afterChange();
            setEditing(null);
          }}
          ensureEntry={ensureEntry}
          nextOrder={rows.length}
        />
      )}

      <CategoryManager
        open={catOpen}
        onClose={() => setCatOpen(false)}
        settingKey="template.categories"
        title="Template categories"
        description="These appear as filter tabs in the template gallery, in this order."
        initial={categories}
        usage={categoryUsage}
        onSaved={setCategories}
        tag="cms-templates"
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => confirm && removeEntry(confirm)}
        loading={Boolean(confirm && busyId === confirm.item.id)}
        title={confirm?.builtin ? "Reset this template?" : "Delete this variant?"}
        description={
          confirm?.builtin
            ? `“${confirm.item.name}” goes back to its original name, category, styles, position and visibility.`
            : `“${confirm?.item.name}” is removed from the gallery. Signatures users already saved from it keep working.`
        }
        confirmLabel={confirm?.builtin ? "Reset template" : "Delete variant"}
        tone={confirm?.builtin ? "primary" : "danger"}
      />
    </>
  );
}

function upsert(list: AdminTemplateEntry[], entry: AdminTemplateEntry) {
  const i = list.findIndex((e) => e.id === entry.id);
  if (i === -1) return [...list, entry];
  const next = [...list];
  next[i] = entry;
  return next;
}

function TemplateEditorModal({
  row,
  categories,
  existingIds,
  onClose,
  onSaved,
  ensureEntry,
  nextOrder,
}: {
  row: Row | null;
  categories: string[];
  existingIds: Set<string>;
  onClose: () => void;
  onSaved: (entry: AdminTemplateEntry) => void;
  ensureEntry: (row: Row) => Promise<AdminTemplateEntry>;
  nextOrder: number;
}) {
  const isNew = !row;
  const base = row?.item;
  const cfg: TemplateEntryConfig = row?.entry?.config || {};
  const [baseId, setBaseId] = useState(base?.defaultData.templateId || AVAILABLE_TEMPLATES[0].id);
  const baseTemplate = AVAILABLE_TEMPLATES.find((t) => t.id === baseId) || AVAILABLE_TEMPLATES[0];
  const [name, setName] = useState(base?.name || "");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState(base?.category || categories[0] || "Minimal");
  const [description, setDescription] = useState(base?.description || "");
  const [tag, setTag] = useState(cfg.tag || "");
  const [isPopular, setIsPopular] = useState(Boolean(base?.isPopular));
  const [isFeatured, setIsFeatured] = useState(Boolean(base?.isFeatured));
  const [isPublished, setIsPublished] = useState(row ? row.published : true);
  const [themeColor, setThemeColor] = useState(cfg.defaults?.themeColor || base?.defaultData.themeColor || baseTemplate.defaultData.themeColor);
  const [fontFamily, setFontFamily] = useState(cfg.defaults?.fontFamily || base?.defaultData.fontFamily || baseTemplate.defaultData.fontFamily);
  const [iconStyle, setIconStyle] = useState(cfg.defaults?.socialIconsStyle || base?.defaultData.socialIconsStyle || baseTemplate.defaultData.socialIconsStyle);
  const [fullName, setFullName] = useState(cfg.defaults?.fullName || "");
  const [jobTitle, setJobTitle] = useState(cfg.defaults?.jobTitle || "");
  const [companyName, setCompanyName] = useState(cfg.defaults?.companyName || "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const effectiveSlug = isNew ? (slugTouched ? slug : slugify(name)) : row!.item.id;
  const errors = {
    name: name.trim().length < 2 ? "Name must be at least 2 characters" : name.length > 60 ? "Max 60 characters" : null,
    slug: !isNew
      ? null
      : !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(effectiveSlug) || effectiveSlug.length < 2
        ? "Use lowercase letters, numbers and hyphens"
        : existingIds.has(effectiveSlug)
          ? "A template with this ID already exists"
          : null,
    color: /^#[0-9a-fA-F]{6}$/.test(themeColor) ? null : "Use a 6-digit hex colour like #245FD4",
    description: description.length > 300 ? "Max 300 characters" : null,
  };
  const invalid = Object.values(errors).some(Boolean);

  const preview: TemplateItem = {
    ...baseTemplate,
    id: effectiveSlug || baseTemplate.id,
    name,
    defaultData: {
      ...(base?.defaultData || baseTemplate.defaultData),
      templateId: baseTemplate.id,
      themeColor: /^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : baseTemplate.defaultData.themeColor,
      fontFamily,
      socialIconsStyle: iconStyle,
      ...(fullName ? { fullName } : {}),
      ...(jobTitle ? { jobTitle } : {}),
      ...(companyName ? { companyName } : {}),
    },
  };

  async function save() {
    if (invalid) return;
    setSaving(true);
    setErr(null);
    const config: TemplateEntryConfig = {
      ...(isNew || !row?.builtin ? { baseTemplateId: baseTemplate.id } : {}),
      ...(tag.trim() ? { tag: tag.trim() } : {}),
      isPopular,
      isFeatured,
      defaults: {
        themeColor,
        fontFamily,
        socialIconsStyle: iconStyle,
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
        ...(jobTitle.trim() ? { jobTitle: jobTitle.trim() } : {}),
        ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
      },
    };
    try {
      let saved: AdminTemplateEntry;
      if (isNew) {
        saved = await adminApi.createTemplate({
          slug: effectiveSlug,
          name: name.trim(),
          category,
          description: description.trim(),
          config,
          isPublished,
          sortOrder: nextOrder,
        });
      } else {
        const entry = await ensureEntry(row!);
        saved = await adminApi.updateTemplate(entry.id, { name: name.trim(), category, description: description.trim(), config, isPublished });
      }
      showToast({ type: "success", message: isNew ? `Created “${saved.name}”` : `Saved “${saved.name}”` });
      onSaved(saved);
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isNew ? "New template variant" : `Edit “${row!.item.name}”`}
      description={
        isNew
          ? "A variant reuses one of the built-in designs with its own name, colours and sample content."
          : row!.builtin
            ? "Overrides apply on top of the built-in design. Use “Reset to default” on the card to undo them."
            : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={invalid}>
            {isNew ? "Create template" : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          {(isNew || !row?.builtin) && (
            <Field label="Base design" htmlFor="t-base" hint="The layout this template renders with.">
              <SelectInput id="t-base" value={baseId} onChange={(e) => setBaseId(e.target.value)} disabled={!isNew}>
                {AVAILABLE_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="t-name" required error={name ? errors.name : null} counter={{ value: name.length, max: 60 }}>
              <TextInput id="t-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} invalid={Boolean(name && errors.name)} />
            </Field>
            {isNew ? (
              <Field label="Template ID" htmlFor="t-slug" error={effectiveSlug ? errors.slug : null} hint="Used in links: /templates?template=ID">
                <TextInput
                  id="t-slug"
                  value={effectiveSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                  invalid={Boolean(effectiveSlug && errors.slug)}
                />
              </Field>
            ) : (
              <Field label="Template ID" htmlFor="t-slug-ro">
                <TextInput id="t-slug-ro" value={effectiveSlug} disabled />
              </Field>
            )}
            <Field label="Category" htmlFor="t-cat">
              <SelectInput id="t-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {Array.from(new Set([...categories, category])).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Badge text" htmlFor="t-tag" hint="Optional short label shown on the card">
              <TextInput id="t-tag" value={tag} onChange={(e) => setTag(e.target.value)} maxLength={30} placeholder={category} />
            </Field>
          </div>
          <Field label="Description" htmlFor="t-desc" error={errors.description} counter={{ value: description.length, max: 300 }}>
            <TextArea id="t-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>

          <div className="rounded-xl border border-[#EEF1F6] p-4">
            <p className="mb-3 font-heading text-xs font-semibold uppercase tracking-wide text-[#64748B]">Starting style</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Theme colour" htmlFor="t-color" error={errors.color}>
                <div className="flex gap-2">
                  <input type="color" aria-label="Pick theme colour" value={/^#[0-9a-fA-F]{6}$/.test(themeColor) ? themeColor : "#245FD4"} onChange={(e) => setThemeColor(e.target.value.toUpperCase())} className="h-10 w-11 shrink-0 cursor-pointer rounded-lg border border-[#D9E1EE] bg-white p-1" />
                  <TextInput id="t-color" value={themeColor} onChange={(e) => setThemeColor(e.target.value)} maxLength={7} invalid={Boolean(errors.color)} />
                </div>
              </Field>
              <Field label="Font" htmlFor="t-font">
                <SelectInput id="t-font" value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                  {Array.from(new Set([fontFamily, ...FONTS])).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Social icons" htmlFor="t-icons">
                <SelectInput id="t-icons" value={iconStyle} onChange={(e) => setIconStyle(e.target.value as typeof iconStyle)}>
                  <option value="filled">Filled</option>
                  <option value="outline">Outline</option>
                  <option value="circle">Circle</option>
                  <option value="minimal">Minimal</option>
                </SelectInput>
              </Field>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Sample name" htmlFor="t-fn">
                <TextInput id="t-fn" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80} placeholder={baseTemplate.defaultData.fullName} />
              </Field>
              <Field label="Sample job title" htmlFor="t-jt">
                <TextInput id="t-jt" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} maxLength={80} placeholder={baseTemplate.defaultData.jobTitle} />
              </Field>
              <Field label="Sample company" htmlFor="t-co">
                <TextInput id="t-co" value={companyName} onChange={(e) => setCompanyName(e.target.value)} maxLength={80} placeholder={baseTemplate.defaultData.companyName} />
              </Field>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-[#EEF1F6] p-4">
            <Toggle checked={isPublished} onChange={setIsPublished} label="Published" description="Show this template in the public gallery." />
            <Toggle checked={isPopular} onChange={setIsPopular} label="Popular" description="Sorted first under “Most Popular” and featured on the homepage." />
            <Toggle checked={isFeatured} onChange={setIsFeatured} label="Featured" />
          </div>
          {err && (
            <p className="font-body text-sm text-[#DC2626]" role="alert">
              {err}
            </p>
          )}
        </div>
        <div className="lg:col-span-2">
          <p className="mb-2 font-body text-xs font-semibold text-[#344054]">Live preview</p>
          <div className="sticky top-0 flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-[#E4E9F2] bg-[#F8FAFD] p-3">
            <TemplateSignatureThumbnail template={preview} />
          </div>
        </div>
      </div>
    </Modal>
  );
}
