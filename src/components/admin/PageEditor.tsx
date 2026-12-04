"use client";

import { useAdminRouter, useOpenPublic } from "./AdminRouting";
import { useEffect, useMemo, useState } from "react";
import ImageUpload from "@/components/admin/ImageUpload";
import { IconArrowDown, IconArrowUp, IconExternal, IconPlus, IconTrash } from "@/components/admin/icons";
import { Badge, Button, Card, ConfirmDialog, Field, IconButton, PageHeader, SelectInput, TextArea, TextInput, Toggle } from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { formatDateTime, slugify } from "@/lib/admin/format";
import type { AdminPage, PageSection } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED = new Set(["admin", "api", "login", "signup", "dashboard", "settings", "templates", "blog", "pricing"]);
const LINK_RE = /^(\/|https:\/\/\S+$)/i;

const SECTION_TYPES: { type: PageSection["type"]; label: string; hint: string }[] = [
  { type: "heading", label: "Heading", hint: "A section title" },
  { type: "text", label: "Text", hint: "Paragraphs in Markdown" },
  { type: "image", label: "Image", hint: "Picture with caption" },
  { type: "cta", label: "Call to action", hint: "Banner with a button" },
  { type: "faq", label: "FAQ", hint: "Questions & answers" },
];

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14));

function blankSection(type: PageSection["type"]): PageSection {
  const id = newId();
  switch (type) {
    case "heading":
      return { id, type, text: "", level: "h2" };
    case "text":
      return { id, type, content: "" };
    case "image":
      return { id, type, url: "", alt: "", caption: "" };
    case "cta":
      return { id, type, title: "", text: "", buttonLabel: "Get started free", buttonUrl: "/signup" };
    case "faq":
      return { id, type, items: [{ question: "", answer: "" }] };
  }
}

function sectionErrors(s: PageSection): string[] {
  const e: string[] = [];
  if (s.type === "heading" && !s.text.trim()) e.push("Heading text is required");
  if (s.type === "text" && !s.content.trim()) e.push("Text section is empty");
  if (s.type === "image") {
    if (!s.url) e.push("Choose an image");
    else if (!LINK_RE.test(s.url)) e.push("Image must be an https:// URL or a site path");
  }
  if (s.type === "cta") {
    if (!s.title.trim()) e.push("Title is required");
    if (!s.buttonLabel.trim()) e.push("Button label is required");
    if (!LINK_RE.test(s.buttonUrl.trim())) e.push("Button link must start with / or https://");
  }
  if (s.type === "faq") {
    if (!s.items.length) e.push("Add at least one question");
    if (s.items.some((i) => !i.question.trim() || !i.answer.trim())) e.push("Every question needs an answer");
  }
  return e;
}

export default function PageEditor({ page }: { page: AdminPage | null }) {
  const router = useAdminRouter();
  const openPublic = useOpenPublic();
  const isNew = !page;
  const [saved, setSaved] = useState<AdminPage | null>(page);
  const [title, setTitle] = useState(page?.title || "");
  const [slug, setSlug] = useState(page?.slug || "");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [metaTitle, setMetaTitle] = useState(page?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(page?.metaDescription || "");
  const [isPublished, setIsPublished] = useState(page?.isPublished ?? false);
  const [sections, setSections] = useState<PageSection[]>(page?.sections || [blankSection("heading"), blankSection("text")]);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const effectiveSlug = slugTouched ? slug : slugify(title).slice(0, 80);
  const snapshot = JSON.stringify({ title, effectiveSlug, metaTitle, metaDescription, isPublished, sections });
  const [baseline, setBaseline] = useState(snapshot);
  const dirty = snapshot !== baseline;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (title.trim().length < 2) e.title = "Title must be at least 2 characters";
    if (!SLUG_RE.test(effectiveSlug) || effectiveSlug.length < 2) e.slug = "Use lowercase letters, numbers and single hyphens";
    else if (RESERVED.has(effectiveSlug)) e.slug = "This slug is reserved";
    if (metaTitle.length > 70) e.metaTitle = "Max 70 characters";
    if (metaDescription.length > 170) e.metaDescription = "Max 170 characters";
    return e;
  }, [title, effectiveSlug, metaTitle, metaDescription]);
  const secErrors = sections.map(sectionErrors);
  const invalid = Object.keys(errors).length > 0 || secErrors.some((e) => e.length);

  const update = (i: number, patch: Partial<PageSection>) => setSections((list) => list.map((s, k) => (k === i ? ({ ...s, ...patch } as PageSection) : s)));
  const move = (i: number, dir: -1 | 1) =>
    setSections((list) => {
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  async function save(publishOverride?: boolean) {
    setSubmitted(true);
    setServerError(null);
    if (invalid) {
      showToast({ type: "error", message: "Fix the highlighted fields first." });
      return;
    }
    const publish = publishOverride ?? isPublished;
    const body = {
      title: title.trim(),
      slug: effectiveSlug,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      sections,
      isPublished: publish,
    };
    setSaving(true);
    try {
      const result = saved ? await adminApi.updatePage(saved.id, body) : await adminApi.createPage(body);
      const paths = [`/pages/${result.slug}`];
      if (saved && saved.slug !== result.slug) paths.push(`/pages/${saved.slug}`);
      await revalidatePublic(["cms-pages"], paths);
      setSaved(result);
      setIsPublished(result.isPublished);
      setSlug(result.slug);
      setSlugTouched(true);
      setSections(result.sections);
      setBaseline(
        JSON.stringify({ title: result.title, effectiveSlug: result.slug, metaTitle: result.metaTitle || "", metaDescription: result.metaDescription || "", isPublished: result.isPublished, sections: result.sections })
      );
      setTitle(result.title);
      setMetaTitle(result.metaTitle || "");
      setMetaDescription(result.metaDescription || "");
      setSubmitted(false);
      showToast({ type: "success", message: result.isPublished ? `Saved, live at /pages/${result.slug}` : "Draft saved" });
      if (isNew) router.replace(`/admin/pages/${result.id}`);
    } catch (err) {
      const msg = errorMessage(err);
      setServerError(msg);
      showToast({ type: "error", message: msg });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!saved) return;
    setDeleting(true);
    try {
      await adminApi.deletePage(saved.id);
      await revalidatePublic(["cms-pages"], [`/pages/${saved.slug}`]);
      setBaseline(snapshot);
      showToast({ type: "success", message: `Deleted “${saved.title}”` });
      router.replace("/admin/pages");
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        back={{ href: "/admin/pages", label: "All pages" }}
        title={isNew ? "New page" : saved?.title || "Edit page"}
        description={
          saved ? (
            <span className="flex flex-wrap items-center gap-2">
              {saved.isPublished ? <Badge tone="green" dot>Published</Badge> : <Badge tone="slate" dot>Draft</Badge>}
              <span>Last saved {formatDateTime(saved.updatedAt)}</span>
              {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            </span>
          ) : (
            "Compose the page from sections, then publish it."
          )
        }
        actions={
          <>
            {saved?.isPublished && (
              <Button variant="secondary" icon={<IconExternal size={16} />} onClick={() => openPublic(`/pages/${saved.slug}`)}>
                View live
              </Button>
            )}
            {!isPublished ? (
              <>
                <Button variant="secondary" onClick={() => save(false)} loading={saving}>
                  Save draft
                </Button>
                <Button onClick={() => save(true)} disabled={saving}>
                  Publish
                </Button>
              </>
            ) : (
              <Button onClick={() => save()} loading={saving}>
                {saved?.isPublished ? "Update page" : "Publish"}
              </Button>
            )}
          </>
        }
      />

      {serverError && (
        <div role="alert" className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 font-body text-sm text-[#B42318]">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Page title" htmlFor="p-title" required error={submitted || title ? errors.title : undefined}>
                <TextInput id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} invalid={Boolean((submitted || title) && errors.title)} />
              </Field>
              <Field label="URL slug" htmlFor="p-slug" required error={submitted || slugTouched ? errors.slug : undefined} hint={<span className="font-mono">/pages/{effectiveSlug || "…"}</span>}>
                <TextInput
                  id="p-slug"
                  value={effectiveSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                  }}
                  invalid={Boolean((submitted || slugTouched) && errors.slug)}
                />
              </Field>
            </div>
          </Card>

          {sections.map((s, i) => (
            <Card key={s.id} padded={false}>
              <div className="flex items-center justify-between gap-2 border-b border-[#EEF1F6] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EEF3FC] font-body text-[11px] font-bold text-[#245FD4] tabular-nums">{i + 1}</span>
                  <span className="font-heading text-sm font-semibold text-[#101B30]">{SECTION_TYPES.find((t) => t.type === s.type)?.label}</span>
                  {submitted && secErrors[i].length > 0 && <Badge tone="red">Needs attention</Badge>}
                </div>
                <div className="flex gap-1">
                  <IconButton label="Move section up" onClick={() => move(i, -1)} disabled={i === 0}>
                    <IconArrowUp size={16} />
                  </IconButton>
                  <IconButton label="Move section down" onClick={() => move(i, 1)} disabled={i === sections.length - 1}>
                    <IconArrowDown size={16} />
                  </IconButton>
                  <IconButton label="Remove section" onClick={() => setSections((l) => l.filter((_, k) => k !== i))} className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]">
                    <IconTrash size={16} />
                  </IconButton>
                </div>
              </div>
              <div className="p-4">
                <SectionFields section={s} onChange={(patch) => update(i, patch)} />
                {submitted && secErrors[i].length > 0 && (
                  <ul className="mt-3 list-disc pl-5 font-body text-xs text-[#DC2626]">
                    {secErrors[i].map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          ))}

          <div className="rounded-2xl border border-dashed border-[#C1C1C1] bg-white p-4">
            <p className="mb-3 font-body text-xs font-semibold text-[#344054]">Add a section</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {SECTION_TYPES.map((t) => (
                <button
                  key={t.type}
                  type="button"
                  onClick={() => setSections((l) => [...l, blankSection(t.type)])}
                  className="flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border border-[#E4E9F2] px-3 py-2.5 text-left transition hover:border-[#245FD4]/50 hover:bg-[#F3F7FF]"
                >
                  <span className="flex items-center gap-1 font-body text-sm font-semibold text-[#101B30]">
                    <IconPlus size={14} className="text-[#245FD4]" />
                    {t.label}
                  </span>
                  <span className="font-body text-[11px] text-[#64748B]">{t.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <Card title="Visibility">
            <Toggle checked={isPublished} onChange={setIsPublished} label="Published" description="When off, the page returns “not found” on the website." />
          </Card>
          <Card title="SEO">
            <div className="flex flex-col gap-4">
              <Field label="Meta title" htmlFor="p-mt" error={errors.metaTitle} counter={{ value: metaTitle.length, max: 70 }} hint="Defaults to the page title.">
                <TextInput id="p-mt" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder={title} />
              </Field>
              <Field label="Meta description" htmlFor="p-md" error={errors.metaDescription} counter={{ value: metaDescription.length, max: 170 }}>
                <TextArea id="p-md" rows={3} value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />
              </Field>
            </div>
          </Card>
          {saved && (
            <Card title="Danger zone">
              <Button variant="secondary" icon={<IconTrash size={16} />} onClick={() => setDeleteOpen(true)} className="w-full hover:!border-[#FECACA] hover:!bg-[#FEF2F2] hover:!text-[#B42318]">
                Delete page
              </Button>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
        loading={deleting}
        title="Delete this page?"
        description={saved ? `“${saved.title}” will be permanently deleted.` : undefined}
        confirmLabel="Delete page"
      />
    </>
  );
}

function SectionFields({ section: s, onChange }: { section: PageSection; onChange: (patch: Partial<PageSection>) => void }) {
  switch (s.type) {
    case "heading":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
          <Field label="Heading text" htmlFor={`${s.id}-t`}>
            <TextInput id={`${s.id}-t`} value={s.text} onChange={(e) => onChange({ text: e.target.value })} maxLength={200} />
          </Field>
          <Field label="Size" htmlFor={`${s.id}-l`}>
            <SelectInput id={`${s.id}-l`} value={s.level} onChange={(e) => onChange({ level: e.target.value as "h2" | "h3" })}>
              <option value="h2">Large (H2)</option>
              <option value="h3">Medium (H3)</option>
            </SelectInput>
          </Field>
        </div>
      );
    case "text":
      return (
        <Field label="Content (Markdown)" htmlFor={`${s.id}-c`} counter={{ value: s.content.length, max: 50000 }}>
          <TextArea id={`${s.id}-c`} rows={7} value={s.content} onChange={(e) => onChange({ content: e.target.value })} className="font-mono !text-[13px]" />
        </Field>
      );
    case "image":
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <ImageUpload kind="page" label="Section image" value={s.url} onChange={(url) => onChange({ url })} />
          <div className="flex flex-col gap-3">
            <Field label="Alt text" htmlFor={`${s.id}-a`} hint="Describe the image for screen readers.">
              <TextInput id={`${s.id}-a`} value={s.alt} onChange={(e) => onChange({ alt: e.target.value })} maxLength={200} />
            </Field>
            <Field label="Caption" htmlFor={`${s.id}-cap`}>
              <TextInput id={`${s.id}-cap`} value={s.caption} onChange={(e) => onChange({ caption: e.target.value })} maxLength={300} />
            </Field>
          </div>
        </div>
      );
    case "cta":
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Title" htmlFor={`${s.id}-ti`}>
            <TextInput id={`${s.id}-ti`} value={s.title} onChange={(e) => onChange({ title: e.target.value })} maxLength={120} />
          </Field>
          <Field label="Supporting text" htmlFor={`${s.id}-tx`}>
            <TextInput id={`${s.id}-tx`} value={s.text} onChange={(e) => onChange({ text: e.target.value })} maxLength={400} />
          </Field>
          <Field label="Button label" htmlFor={`${s.id}-bl`}>
            <TextInput id={`${s.id}-bl`} value={s.buttonLabel} onChange={(e) => onChange({ buttonLabel: e.target.value })} maxLength={40} />
          </Field>
          <Field label="Button link" htmlFor={`${s.id}-bu`} hint="A site path like /signup or an https:// URL">
            <TextInput id={`${s.id}-bu`} value={s.buttonUrl} onChange={(e) => onChange({ buttonUrl: e.target.value })} maxLength={500} />
          </Field>
        </div>
      );
    case "faq":
      return (
        <div className="flex flex-col gap-3">
          {s.items.map((item, k) => (
            <div key={k} className="rounded-xl border border-[#EEF1F6] p-3">
              <div className="flex items-start gap-2">
                <div className="flex flex-1 flex-col gap-2">
                  <TextInput
                    aria-label={`Question ${k + 1}`}
                    placeholder="Question"
                    value={item.question}
                    maxLength={200}
                    onChange={(e) => onChange({ items: s.items.map((x, j) => (j === k ? { ...x, question: e.target.value } : x)) })}
                  />
                  <TextArea
                    aria-label={`Answer ${k + 1}`}
                    placeholder="Answer"
                    rows={2}
                    value={item.answer}
                    maxLength={2000}
                    onChange={(e) => onChange({ items: s.items.map((x, j) => (j === k ? { ...x, answer: e.target.value } : x)) })}
                  />
                </div>
                <IconButton label="Remove question" onClick={() => onChange({ items: s.items.filter((_, j) => j !== k) })} disabled={s.items.length <= 1}>
                  <IconTrash size={14} />
                </IconButton>
              </div>
            </div>
          ))}
          <Button variant="subtle" size="sm" icon={<IconPlus size={14} />} onClick={() => onChange({ items: [...s.items, { question: "", answer: "" }] })} disabled={s.items.length >= 30} className="self-start">
            Add question
          </Button>
        </div>
      );
  }
}
