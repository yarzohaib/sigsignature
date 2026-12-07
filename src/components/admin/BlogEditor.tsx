"use client";

import { useAdminHref, useAdminRouter, useOpenPublic } from "./AdminRouting";
import { useEffect, useMemo, useRef, useState } from "react";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";
import BlogFaq from "@/components/blog/BlogFaq";
import { cleanBlogMarkdown, splitFaqFromMarkdown } from "@/lib/blogUtils";
import { useAdmin } from "@/components/admin/AdminContext";
import { fetchSiteConfig } from "@/components/admin/CategoryManager";
import ImageUpload from "@/components/admin/ImageUpload";
import { IconChevronDown, IconExternal, IconInfo, IconTrash, IconX } from "@/components/admin/icons";
import { Badge, Button, Card, ConfirmDialog, cx, Field, IconButton, Modal, PageHeader, SelectInput, TextArea, TextInput } from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import type { PdfBlogImport } from "@/lib/admin/pdfBlogImport";
import { formatDateTime, fromLocalInput, fullName, slugify, toLocalInput, useAdminData } from "@/lib/admin/format";
import type { AdminBlogPost, BlogInput, BlogStatus } from "@/lib/admin/types";
import { BLOG_CATEGORIES } from "@/lib/blogData";
import { showToast } from "@/lib/toast";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SITE = "sigsignature.com";

export function BlogStatusBadge({ post }: { post: Pick<AdminBlogPost, "effectiveStatus"> }) {
  if (post.effectiveStatus === "published") return <Badge tone="green" dot>Published</Badge>;
  if (post.effectiveStatus === "scheduled") return <Badge tone="violet" dot>Scheduled</Badge>;
  return <Badge tone="slate" dot>Draft</Badge>;
}

interface FormState {
  title: string;
  slug: string;
  description: string;
  content: string;
  category: string;
  tags: string[];
  featuredImage: string;
  thumbnail: string;
  metaTitle: string;
  metaDescription: string;
  authorName: string;
  authorRole: string;
  scheduledAt: string; // datetime-local
  publishedAt: string; // datetime-local
}

function toForm(post: AdminBlogPost | null, defaults: { authorName: string; category: string }): FormState {
  return {
    title: post?.title || "",
    slug: post?.slug || "",
    description: post?.description || "",
    content: post?.content || "",
    category: post?.category || defaults.category,
    tags: post?.tags || [],
    featuredImage: post?.featuredImage || "",
    thumbnail: post?.thumbnail || "",
    metaTitle: post?.metaTitle || "",
    metaDescription: post?.metaDescription || "",
    authorName: post?.authorName || defaults.authorName,
    authorRole: post?.authorRole || "",
    scheduledAt: post?.effectiveStatus === "scheduled" ? toLocalInput(post.scheduledAt) : "",
    publishedAt: toLocalInput(post?.publishedAt),
  };
}

export default function BlogEditor({ post }: { post: AdminBlogPost | null }) {
  const router = useAdminRouter();
  const openPublic = useOpenPublic();
  const { me } = useAdmin();
  const isNew = !post;
  const [saved, setSaved] = useState<AdminBlogPost | null>(post);
  const initial = useMemo(
    () => toForm(post, { authorName: fullName(me) || "Sig Signature Team", category: BLOG_CATEGORIES[1] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [post?.id]
  );
  const adminHref = useAdminHref();
  // Unsaved edits are mirrored to localStorage so leaving the page (or a refresh)
  // never loses work. A backup is only restored onto the version it was made from.
  const draftKey = `${LOCAL_DRAFT_PREFIX}${post?.id ?? "new"}`;
  const [restored] = useState(() => readLocalDraft(draftKey, post, initial));
  const [form, setForm] = useState<FormState>(restored?.form ?? initial);
  const [baseline, setBaseline] = useState<string>(JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(restored?.slugTouched ?? !isNew);
  const skipLeaveSaveRef = useRef(false);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [moreOpen, setMoreOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState<BlogStatus | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pastSchedule, setPastSchedule] = useState(false);
  const [categories, setCategories] = useState<string[]>(BLOG_CATEGORIES.slice(1));
  const tagSuggestions = useAdminData(() => adminApi.blogTags(), []);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [pdfHelpOpen, setPdfHelpOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ fileName: string; data: PdfBlogImport } | null>(null);
  const [importReport, setImportReport] = useState<{ fileName: string; filled: string[]; data: PdfBlogImport } | null>(null);

  useEffect(() => {
    fetchSiteConfig()
      .then((c) => c["blog.categories"]?.length && setCategories(c["blog.categories"]))
      .catch(() => {});
  }, []);

  const dirty = JSON.stringify(form) !== baseline;

  useEffect(() => {
    if (restored) {
      showToast({ type: "info", title: "Unsaved changes restored", message: "We kept your last edits to this post. Save or publish when you're ready." });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the local backup in step with the form (debounced; large posts are ~100KB).
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        if (dirty) {
          const backup: LocalDraft = { form, slugTouched, base: post?.updatedAt ?? null, at: Date.now() };
          localStorage.setItem(draftKey, JSON.stringify(backup));
        } else localStorage.removeItem(draftKey);
      } catch {
        // storage full or blocked: nothing else to do
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [form, slugTouched, dirty, draftKey, post?.updatedAt]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    if (key === "scheduledAt") setPastSchedule(false);
    setForm((f) => ({ ...f, [key]: value }));
  };

  const effectiveSlug = slugTouched ? form.slug : slugify(form.title);
  const isLive = Boolean(saved?.isLive);
  const isScheduled = saved?.effectiveStatus === "scheduled";
  const wantsSchedule = !isLive && Boolean(form.scheduledAt);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof FormState, string>> = {};
    const t = form.title.trim();
    if (t.length < 3) e.title = "Add a title (at least 3 characters)";
    else if (t.length > 200) e.title = "Title must be 200 characters or fewer";
    if (effectiveSlug.length < 2 || !SLUG_RE.test(effectiveSlug)) e.slug = "Use lowercase letters, numbers and single hyphens";
    if (form.content.trim().length < 20) e.content = "Write at least a couple of sentences (20+ characters)";
    if (form.description.length > 400) e.description = "Max 400 characters";
    if (form.metaTitle.length > 70) e.metaTitle = "Max 70 characters";
    if (form.metaDescription.length > 170) e.metaDescription = "Max 170 characters";
    if (form.authorName.trim().length < 2) e.authorName = "Author name is required";
    if (form.tags.length > 15) e.tags = "Up to 15 tags";
    if (pastSchedule) e.scheduledAt = "Choose a time in the future";
    return e;
  }, [form, effectiveSlug, pastSchedule]);
  const show = (k: keyof FormState) => (submitted ? errors[k] : undefined);

  function addTags(raw: string) {
    const incoming = raw
      .split(",")
      .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
      .filter(Boolean)
      .map((t) => t.slice(0, 40));
    if (!incoming.length) return;
    setForm((f) => ({ ...f, tags: Array.from(new Set([...f.tags, ...incoming])).slice(0, 15) }));
    setTagDraft("");
  }

  async function save(status: BlogStatus) {
    setSubmitted(true);
    setServerError(null);
    let scheduledAt: string | null = null;
    if (status === "scheduled") {
      scheduledAt = fromLocalInput(form.scheduledAt);
      const unchanged = isScheduled && scheduledAt && saved?.scheduledAt && new Date(scheduledAt).getTime() === new Date(saved.scheduledAt).getTime();
      if (!scheduledAt || (!unchanged && isInPast(scheduledAt))) {
        setPastSchedule(true);
        setMoreOpen(true);
        showToast({ type: "error", message: "Pick a future date and time to schedule this post." });
        return;
      }
    }
    const blocking = Object.entries(errors).filter(([k, v]) => v && k !== "scheduledAt");
    if (blocking.length) {
      // Reveal the advanced section if that's where the problem is.
      if (blocking.some(([k]) => ["metaTitle", "metaDescription", "authorName", "tags"].includes(k))) setMoreOpen(true);
      showToast({ type: "error", message: "Please fix the highlighted fields." });
      return;
    }
    const body = buildBody(status, scheduledAt);
    if (status === "published" && form.publishedAt) {
      const iso = fromLocalInput(form.publishedAt);
      const changed = !saved?.publishedAt || (iso && new Date(iso).getTime() !== new Date(saved.publishedAt).getTime());
      if (iso && changed) body.publishedAt = iso;
    }

    setSaving(status);
    try {
      const result = saved ? await adminApi.updateBlog(saved.id, body) : await adminApi.createBlog(body);
      clearLocalDraft(draftKey);
      const paths = ["/blog", `/blog/${result.slug}`];
      if (saved && saved.slug !== result.slug) paths.push(`/blog/${saved.slug}`);
      await revalidatePublic(["cms-blogs"], paths);
      const nextForm = toForm(result, { authorName: form.authorName, category: form.category });
      setSaved(result);
      setForm(nextForm);
      setBaseline(JSON.stringify(nextForm));
      setSlugTouched(true);
      setSubmitted(false);
      tagSuggestions.reload();
      showToast({
        type: "success",
        message:
          result.effectiveStatus === "published"
            ? saved?.isLive
              ? "Changes are live on the blog"
              : "Published! It's live on /blog"
            : result.effectiveStatus === "scheduled"
              ? `Scheduled for ${formatDateTime(result.scheduledAt)}`
              : saved?.isLive
                ? "Unpublished. The post is now a draft"
                : "Draft saved",
      });
      if (isNew) {
        skipLeaveSaveRef.current = true;
        router.replace(`/admin/blog/${result.id}`);
      }
    } catch (err) {
      const msg = errorMessage(err);
      setServerError(msg);
      showToast({ type: "error", message: msg });
    } finally {
      setSaving(null);
    }
  }

  function buildBody(status: BlogStatus, scheduledAt: string | null): BlogInput {
    return {
      title: form.title.trim(),
      slug: effectiveSlug,
      description: form.description.trim(),
      content: form.content,
      category: form.category,
      tags: form.tags,
      featuredImage: form.featuredImage || null,
      thumbnail: form.thumbnail || null,
      metaTitle: form.metaTitle.trim() || null,
      metaDescription: form.metaDescription.trim() || null,
      authorName: form.authorName.trim(),
      authorRole: form.authorRole.trim() || null,
      status,
      scheduledAt,
    };
  }

  async function remove() {
    if (!saved) return;
    setDeleting(true);
    try {
      await adminApi.deleteBlog(saved.id);
      skipLeaveSaveRef.current = true;
      clearLocalDraft(draftKey);
      await revalidatePublic(["cms-blogs"], ["/blog", `/blog/${saved.slug}`]);
      setBaseline(JSON.stringify(form));
      showToast({ type: "success", message: `Deleted “${saved.title}”` });
      router.replace("/admin/blog");
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
      setDeleting(false);
    }
  }

  // What the main button does: publish / save live changes / schedule.
  const primaryStatus: BlogStatus = wantsSchedule ? "scheduled" : "published";
  const primaryLabel = wantsSchedule ? (isScheduled ? "Update schedule" : "Schedule") : isLive ? "Save changes" : "Publish";
  // Secondary: save as draft, or take a live/scheduled post offline.
  const secondaryLabel = isLive || isScheduled ? "Unpublish" : "Save draft";

  // Leaving the editor with unsaved changes (sidebar link, back button…):
  // drafts and new posts are saved to the server as a draft. Live/scheduled posts are
  // never changed behind the admin's back; their edits stay in the local backup.
  const leaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    leaveRef.current = () => {
      if (skipLeaveSaveRef.current || !dirty || saving) return;
      const title = form.title.trim() || "Untitled post";
      if (isLive || isScheduled) {
        showToast({
          type: "info",
          title: "Changes kept on this device",
          message: `Your edits to “${title}” aren't live yet. Open the post again to review and save them.`,
          action: saved ? { label: "Open post", href: adminHref(`/admin/blog/${saved.id}`) } : undefined,
          duration: 7000,
        });
        return;
      }
      const blocking = Object.entries(errors).some(([k, v]) => v && k !== "scheduledAt");
      if (blocking) {
        showToast({
          type: "info",
          title: "Draft kept on this device",
          message: "It needs a title and a few sentences before it can be saved to the blog. Open it again to continue.",
          action: { label: "Continue", href: adminHref(saved ? `/admin/blog/${saved.id}` : "/admin/blog/new") },
          duration: 7000,
        });
        return;
      }
      const request = saved ? adminApi.updateBlog(saved.id, buildBody("draft", null)) : adminApi.createBlog(buildBody("draft", null));
      request
        .then((result) => {
          clearLocalDraft(draftKey);
          showToast({
            type: "success",
            title: "Draft saved",
            message: `“${result.title}” was saved as a draft.`,
            action: { label: "Open draft", href: adminHref(`/admin/blog/${result.id}`) },
            duration: 6000,
          });
        })
        .catch((err) => {
          showToast({
            type: "error",
            title: "Couldn't save your draft",
            message: `${errorMessage(err)} Your changes are kept on this device and will be restored when you reopen the post.`,
            duration: 8000,
          });
        });
    };
  });
  useEffect(() => {
    const mountedAt = Date.now();
    return () => {
      // React Strict Mode (dev) mounts, unmounts and remounts immediately; that isn't
      // the admin leaving the page.
      if (Date.now() - mountedAt < 300) return;
      leaveRef.current();
    };
  }, []);

  // Ctrl/Cmd+S: save without changing the post's state.
  const saveRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    saveRef.current = () => save(isLive ? "published" : isScheduled ? "scheduled" : "draft");
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) saveRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving]);

  async function handlePdf(file?: File | null) {
    if (pdfInputRef.current) pdfInputRef.current.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
      showToast({ message: "Choose a PDF file.", type: "error" });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showToast({ message: "PDFs must be 20MB or smaller.", type: "error" });
      return;
    }
    setImporting(true);
    try {
      // Loaded on demand: pdf.js is large and only needed here.
      const { importBlogFromPdf } = await import("@/lib/admin/pdfBlogImport");
      const data = await importBlogFromPdf(file);
      if (!data.content.trim()) {
        showToast({ message: data.warnings[0] || "No text could be read from this PDF.", type: "error" });
        return;
      }
      if (form.content.trim() || form.title.trim()) setPendingImport({ fileName: file.name, data });
      else applyImport(file.name, data);
    } catch (err) {
      showToast({ message: `Couldn't read this PDF: ${errorMessage(err)}`, type: "error" });
    } finally {
      setImporting(false);
    }
  }

  /** Fills the editor from an imported PDF. Fields the PDF doesn't mention keep their value. */
  function applyImport(fileName: string, d: PdfBlogImport) {
    const filled: string[] = [];
    const pick = (label: string, value: string, current: string) => {
      if (!value) return current;
      filled.push(label);
      return value;
    };
    const category = d.category ? categories.find((c) => c.toLowerCase() === d.category.toLowerCase()) : undefined;
    setForm((f) => ({
      ...f,
      title: pick("title", d.title, f.title),
      slug: pick("URL slug", d.slug, f.slug),
      content: d.content,
      description: pick("excerpt", d.description, f.description),
      metaTitle: pick("meta title", d.metaTitle, f.metaTitle),
      metaDescription: pick("meta description", d.metaDescription, f.metaDescription),
      tags: d.tags.length ? (filled.push(`${d.tags.length} tag${d.tags.length === 1 ? "" : "s"}`), d.tags) : f.tags,
      category: category ? (filled.push("category"), category) : f.category,
      authorName: pick("author", d.authorName, f.authorName),
      authorRole: pick("author role", d.authorRole, f.authorRole),
    }));
    if (d.slug) setSlugTouched(true);
    if (d.tags.length || d.metaTitle || d.metaDescription || d.authorName) setMoreOpen(true);
    setTab("preview");
    setImportReport({ fileName, filled, data: d });
    setPendingImport(null);
  }

  function insert(before: string, after = "", placeholder = "text") {
    const el = contentRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    set("content", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selected.length);
    });
  }

  const seoTitle = form.metaTitle.trim() || form.title.trim() || "Post title";
  const seoDesc = form.metaDescription.trim() || form.description.trim() || "Add an excerpt to control how this post appears in search results.";
  const wordCount = form.content.trim() ? form.content.trim().split(/\s+/).length : 0;
  // Same pipeline as the live post page: the FAQ block is lifted out of the body and
  // shown as the homepage-style accordion underneath.
  const preview = useMemo(() => splitFaqFromMarkdown(cleanBlogMarkdown(form.content)), [form.content]);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/blog", label: "All posts" }}
        title={isNew ? "New blog post" : "Edit blog post"}
        description={
          saved ? (
            <span className="flex flex-wrap items-center gap-2">
              <BlogStatusBadge post={saved} />
              <span>Last saved {formatDateTime(saved.updatedAt)}</span>
              {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            </span>
          ) : (
            "Write your post, add a cover image and publish. Drafts stay private."
          )
        }
        actions={
          <>
            {isLive && (
              <Button variant="ghost" icon={<IconExternal size={16} />} onClick={() => openPublic(`/blog/${saved!.slug}`)}>
                View live
              </Button>
            )}
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handlePdf(e.target.files?.[0])}
            />
            <Button
              variant="ghost"
              icon={<IconFilePdf size={16} />}
              onClick={() => pdfInputRef.current?.click()}
              loading={importing}
              disabled={importing || Boolean(saving)}
              title="Fill this post from a formatted PDF brief"
            >
              {importing ? "Reading PDF…" : "Import PDF"}
            </Button>
            <IconButton label="How to format a PDF for import" onClick={() => setPdfHelpOpen(true)} className="-ml-1.5">
              <IconInfo size={17} />
            </IconButton>
            <Button variant="secondary" onClick={() => save("draft")} loading={saving === "draft"} disabled={Boolean(saving)}>
              {secondaryLabel}
            </Button>
            <Button onClick={() => save(primaryStatus)} loading={saving === primaryStatus} disabled={Boolean(saving)}>
              {primaryLabel}
            </Button>
          </>
        }
      />

      {serverError && (
        <div role="alert" className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 font-body text-sm text-[#B42318]">
          {serverError}
        </div>
      )}

      {importReport && <ImportSummary report={importReport} onClose={() => setImportReport(null)} />}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ── Main: title + content ─────────────────────────────── */}
        <Card padded={false} className="min-w-0">
          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <Field label="Title" htmlFor="b-title" error={show("title")}>
              <TextInput
                id="b-title"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="Enter blog post title…"
                maxLength={200}
                className="!h-12 !text-base font-semibold"
                invalid={Boolean(show("title"))}
              />
            </Field>
            <Field
              label="Slug"
              htmlFor="b-slug"
              error={submitted || slugTouched ? errors.slug : undefined}
              hint={
                isLive && effectiveSlug !== saved!.slug ? (
                  <span className="text-[#B45309]">Changing the slug of a live post breaks existing links to /blog/{saved!.slug}.</span>
                ) : undefined
              }
            >
              <div className={cx("flex h-10 items-center overflow-hidden rounded-xl border bg-white focus-within:ring-2 focus-within:ring-[#245FD4]/30", (submitted || slugTouched) && errors.slug ? "border-[#DC2626]" : "border-[#D9E1EE]")}>
                <span className="hidden h-full items-center border-r border-[#EEF1F6] bg-[#F8FAFD] px-3 font-mono text-xs text-[#94A3B8] sm:flex">{SITE}/blog/</span>
                <input
                  id="b-slug"
                  value={effectiveSlug}
                  placeholder="auto-generated-from-title"
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"));
                  }}
                  className="h-full min-w-0 flex-1 bg-transparent px-3 font-mono text-sm text-[#101B30] outline-none placeholder:text-[#94A3B8]"
                />
                {slugTouched && form.title && effectiveSlug !== slugify(form.title) && (
                  <button type="button" onClick={() => set("slug", slugify(form.title))} className="mr-1 shrink-0 cursor-pointer rounded-lg px-2 py-1 font-body text-xs font-semibold text-[#245FD4] hover:bg-[#EEF3FC]">
                    Reset
                  </button>
                )}
              </div>
            </Field>
          </div>

          <div className="border-t border-[#EEF1F6] px-5 pt-5 sm:px-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-body text-xs font-semibold text-[#344054]">Content</span>
              <div className="inline-flex rounded-lg bg-[#F1F4F9] p-0.5" role="tablist">
                {(["write", "preview"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={cx("cursor-pointer rounded-md px-3 py-1 font-body text-xs font-semibold capitalize transition", tab === t ? "bg-white text-[#245FD4] shadow-sm" : "text-[#64748B] hover:text-[#101B30]")}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {tab === "write" ? (
            <div className="px-5 pb-5 sm:px-6 sm:pb-6">
              <div className={cx("overflow-hidden rounded-xl border bg-white focus-within:ring-2 focus-within:ring-[#245FD4]/30", show("content") ? "border-[#DC2626]" : "border-[#D9E1EE]")}>
                <div className="flex flex-wrap items-center gap-0.5 border-b border-[#EEF1F6] bg-[#F8FAFD] px-2 py-1.5" role="toolbar" aria-label="Formatting">
                  {TOOLBAR.map((b, i) =>
                    b === "|" ? (
                      <span key={i} className="mx-1 h-5 w-px bg-[#E4E9F2]" aria-hidden="true" />
                    ) : (
                      <button
                        key={b.title}
                        type="button"
                        title={b.title}
                        aria-label={b.title}
                        onClick={() => insert(b.before, b.after, b.placeholder)}
                        className={cx("flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-2 text-[13px] text-[#4A5568] transition hover:bg-white hover:text-[#245FD4] hover:shadow-sm", b.className)}
                      >
                        {b.label}
                      </button>
                    )
                  )}
                </div>
                <textarea
                  ref={contentRef}
                  aria-label="Post content"
                  value={form.content}
                  onChange={(e) => set("content", e.target.value)}
                  className="block min-h-[460px] w-full resize-y bg-white px-4 py-3 font-body text-[15px] leading-relaxed text-[#101B30] outline-none placeholder:text-[#94A3B8]"
                  placeholder={"Start writing…\n\nUse the toolbar for headings, bold text, links and lists."}
                />
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 font-body text-xs text-[#64748B]">
                <span>{show("content") ? <span className="text-[#DC2626]">{errors.content}</span> : "Tip: switch to Preview to see it as readers will."}</span>
                <span className="tabular-nums">
                  {wordCount.toLocaleString()} words · {Math.max(1, Math.ceil(wordCount / 200))} min read
                </span>
              </div>
            </div>
          ) : (
            <article className="min-h-[460px] min-w-0 px-5 pb-8 [overflow-wrap:anywhere] sm:px-8">
              {form.featuredImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.featuredImage} alt="" className="mb-6 aspect-[16/8] w-full rounded-2xl object-cover" />
              )}
              <p className="font-body text-xs font-semibold uppercase tracking-wide text-[#245FD4]">{form.category}</p>
              <h1 className="mt-2 font-heading text-2xl font-bold text-[#022977] sm:text-3xl">{form.title || "Untitled post"}</h1>
              {form.description && <p className="mt-3 font-body text-base text-[#4A5568]">{form.description}</p>}
              <hr className="my-6 border-[#EEF1F6]" />
              {form.content.trim() ? (
                <>
                  <MarkdownRenderer content={preview.body} />
                  <BlogFaq faqs={preview.faqs} />
                </>
              ) : (
                <p className="font-body text-sm text-[#94A3B8]">Nothing to preview yet.</p>
              )}
            </article>
          )}
        </Card>

        {/* ── Sidebar ───────────────────────────────────────────── */}
        <div className="flex flex-col gap-5">
          <Card>
            <div className="flex flex-col gap-5">
              <Field label="Cover image" htmlFor="b-feat" hint="16:9 recommended. JPEG, PNG or WebP up to 5MB.">
                <ImageUpload id="b-feat" kind="blog" label="Cover image" value={form.featuredImage} onChange={(v) => set("featuredImage", v)} />
              </Field>
              <Field label="Excerpt (optional)" htmlFor="b-desc" error={errors.description} counter={{ value: form.description.length, max: 400 }}>
                <TextArea id="b-desc" rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Short summary shown on blog cards and in search results" invalid={Boolean(errors.description)} />
              </Field>
              <Field label="Category" htmlFor="b-cat">
                <SelectInput id="b-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {Array.from(new Set([...categories, form.category])).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>
          </Card>

          {/* Advanced options, collapsed by default */}
          <Card padded={false}>
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className="flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left"
            >
              <span>
                <span className="block font-heading text-sm font-semibold text-[#101B30]">More options</span>
                <span className="block font-body text-xs text-[#64748B]">Tags, scheduling, author and SEO</span>
              </span>
              <IconChevronDown size={18} className={cx("text-[#64748B] transition", moreOpen && "rotate-180")} />
            </button>
            {moreOpen && (
              <div className="flex flex-col gap-5 border-t border-[#EEF1F6] p-5">
                <Field label="Tags" htmlFor="b-tags" hint="Press Enter or comma to add. Up to 15." error={errors.tags}>
                  <div className="flex flex-col gap-2">
                    {form.tags.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {form.tags.map((t) => (
                          <li key={t} className="inline-flex items-center gap-1 rounded-full bg-[#EEF3FC] py-0.5 pl-2.5 pr-1 font-body text-xs font-medium text-[#245FD4]">
                            {t}
                            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set("tags", form.tags.filter((x) => x !== t))} className="cursor-pointer rounded-full p-0.5 hover:bg-[#245FD4]/10">
                              <IconX size={12} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <TextInput
                      id="b-tags"
                      list="b-tag-suggestions"
                      value={tagDraft}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v.includes(",")) addTags(v);
                        else setTagDraft(v);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTags(tagDraft);
                        } else if (e.key === "Backspace" && !tagDraft && form.tags.length) {
                          set("tags", form.tags.slice(0, -1));
                        }
                      }}
                      onBlur={() => tagDraft && addTags(tagDraft)}
                      placeholder="e.g. branding"
                      disabled={form.tags.length >= 15}
                    />
                    <datalist id="b-tag-suggestions">
                      {(tagSuggestions.data || [])
                        .filter((t) => !form.tags.includes(t.tag))
                        .map((t) => (
                          <option key={t.tag} value={t.tag} />
                        ))}
                    </datalist>
                  </div>
                </Field>

                {!isLive && (
                  <Field label="Schedule for later" htmlFor="b-sched" error={errors.scheduledAt} hint={form.scheduledAt ? `The main button changes to “Schedule”. Your timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}` : "Leave empty to publish immediately."}>
                    <div className="flex gap-2">
                      <TextInput id="b-sched" type="datetime-local" value={form.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} invalid={Boolean(errors.scheduledAt)} />
                      {form.scheduledAt && (
                        <Button variant="ghost" size="sm" className="!h-10" onClick={() => set("scheduledAt", "")}>
                          Clear
                        </Button>
                      )}
                    </div>
                  </Field>
                )}
                {isLive && (
                  <Field label="Publication date" htmlFor="b-pub" hint="Change it to backdate the post.">
                    <TextInput id="b-pub" type="datetime-local" value={form.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} />
                  </Field>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Author" htmlFor="b-author" error={show("authorName")}>
                    <TextInput id="b-author" value={form.authorName} onChange={(e) => set("authorName", e.target.value)} maxLength={80} invalid={Boolean(show("authorName"))} />
                  </Field>
                  <Field label="Author role" htmlFor="b-role">
                    <TextInput id="b-role" value={form.authorRole} onChange={(e) => set("authorRole", e.target.value)} maxLength={80} placeholder="e.g. Marketing" />
                  </Field>
                </div>

                <Field label="Card thumbnail" htmlFor="b-thumb" hint="Optional. Blog cards use the cover image if empty.">
                  <ImageUpload id="b-thumb" kind="blog" label="Thumbnail" aspect="aspect-[4/3]" value={form.thumbnail} onChange={(v) => set("thumbnail", v)} />
                </Field>

                <div className="flex flex-col gap-3">
                  <p className="font-body text-xs font-semibold text-[#344054]">Search engine listing</p>
                  <div className="rounded-xl border border-[#EEF1F6] bg-[#FCFCFC] p-3">
                    <p className="truncate font-body text-[11px] text-[#4A5568]">
                      {SITE} › blog › {effectiveSlug || "…"}
                    </p>
                    <p className="mt-0.5 line-clamp-1 font-body text-sm text-[#1A0DAB]">{seoTitle} | Sig Signature</p>
                    <p className="mt-0.5 line-clamp-2 font-body text-xs text-[#4D5156]">{seoDesc}</p>
                  </div>
                  <Field label="Meta title" htmlFor="b-mt" error={errors.metaTitle} counter={{ value: form.metaTitle.length, max: 70 }}>
                    <TextInput id="b-mt" value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} placeholder={form.title || "Defaults to the title"} invalid={Boolean(errors.metaTitle)} />
                  </Field>
                  <Field label="Meta description" htmlFor="b-md" error={errors.metaDescription} counter={{ value: form.metaDescription.length, max: 170 }}>
                    <TextArea id="b-md" rows={3} value={form.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} placeholder={form.description || "Defaults to the excerpt"} invalid={Boolean(errors.metaDescription)} />
                  </Field>
                </div>
              </div>
            )}
          </Card>

          {saved && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex cursor-pointer items-center justify-center gap-2 self-start rounded-xl px-3 py-2 font-body text-sm font-semibold text-[#B42318] transition hover:bg-[#FEF2F2]"
            >
              <IconTrash size={16} /> Delete post
            </button>
          )}
        </div>
      </div>

      <PdfGuidelines
        open={pdfHelpOpen}
        onClose={() => setPdfHelpOpen(false)}
        onChoose={() => {
          setPdfHelpOpen(false);
          pdfInputRef.current?.click();
        }}
      />
      <ConfirmDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={() => pendingImport && applyImport(pendingImport.fileName, pendingImport.data)}
        tone="primary"
        title="Replace this post with the PDF?"
        description={`The content will be replaced with “${pendingImport?.fileName ?? ""}”. Title, slug, excerpt, SEO fields and tags found in the PDF are replaced too; everything else stays.`}
        confirmLabel="Replace content"
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={remove}
        loading={deleting}
        title="Delete this post?"
        description={saved ? `“${saved.title}” will be permanently deleted${saved.isLive ? " and removed from /blog" : ""}.` : undefined}
        confirmLabel="Delete post"
      />
    </>
  );
}

type ToolbarButton = { label: React.ReactNode; title: string; before: string; after: string; placeholder: string; className?: string };

const TOOLBAR: (ToolbarButton | "|")[] = [
  { label: "H2", title: "Heading", before: "\n## ", after: "\n", placeholder: "Heading", className: "font-mono font-semibold" },
  { label: "H3", title: "Subheading", before: "\n### ", after: "\n", placeholder: "Subheading", className: "font-mono font-semibold" },
  "|",
  { label: "B", title: "Bold", before: "**", after: "**", placeholder: "bold text", className: "font-bold" },
  { label: "I", title: "Italic", before: "*", after: "*", placeholder: "italic text", className: "italic font-serif" },
  "|",
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
    ),
    title: "Link",
    before: "[",
    after: "](https://)",
    placeholder: "link text",
  },
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <circle cx="4.5" cy="6" r="1" fill="currentColor" />
        <circle cx="4.5" cy="12" r="1" fill="currentColor" />
        <circle cx="4.5" cy="18" r="1" fill="currentColor" />
      </svg>
    ),
    title: "Bulleted list",
    before: "\n- ",
    after: "",
    placeholder: "List item",
  },
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M10 6h10M10 12h10M10 18h10" />
        <path d="M4 5h1.5v4M4 9h3M4 14.5c0-.8.7-1.5 1.5-1.5S7 13.7 7 14.5c0 1-3 2-3 3.5h3" />
      </svg>
    ),
    title: "Numbered list",
    before: "\n1. ",
    after: "",
    placeholder: "List item",
  },
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
        <path d="M3.5 9.5h17M3.5 14.5h17M10 9.5v10" />
      </svg>
    ),
    title: "Table",
    before: "\n| Column | Column |\n| --- | --- |\n| ",
    after: " | Cell |\n",
    placeholder: "Cell",
  },
  "|",
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M7 7h4v4c0 3-1.5 5-4 6l-.7-1.3C7.8 14.8 8.5 13.6 8.6 12H7V7Zm8 0h4v4c0 3-1.5 5-4 6l-.7-1.3c1.5-.9 2.2-2.1 2.3-3.7H15V7Z" />
      </svg>
    ),
    title: "Quote",
    before: "\n> ",
    after: "",
    placeholder: "Quote",
  },
  {
    label: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
      </svg>
    ),
    title: "Code block",
    before: "\n```\n",
    after: "\n```\n",
    placeholder: "code",
  },
];

/** Called from event handlers only. */
function isInPast(iso: string) {
  return new Date(iso).getTime() <= Date.now();
}

function IconFilePdf({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  );
}

/** What a PDF import filled in, plus anything the admin still has to do by hand. */
function ImportSummary({ report, onClose }: { report: { fileName: string; filled: string[]; data: PdfBlogImport }; onClose: () => void }) {
  const { stats, images, warnings } = report.data;
  const parts = [
    stats.sections && `${stats.sections} section${stats.sections === 1 ? "" : "s"}`,
    stats.tables && `${stats.tables} table${stats.tables === 1 ? "" : "s"}`,
    stats.lists && `${stats.lists} list${stats.lists === 1 ? "" : "s"}`,
    stats.links && `${stats.links} link${stats.links === 1 ? "" : "s"}`,
    stats.faqs && `${stats.faqs} FAQ${stats.faqs === 1 ? "" : "s"}`,
  ].filter(Boolean);
  return (
    <div role="status" className="mb-4 rounded-xl border border-[#BFD5FB] bg-[#F3F7FF] px-4 py-3 font-body text-sm text-[#1E3A6E]">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#022977]">Imported “{report.fileName}”. Check the preview before publishing.</p>
          <p className="mt-1">
            {report.filled.length ? <>Filled {report.filled.join(", ")}. </> : null}
            Content: {parts.length ? parts.join(", ") : "text only"}.
          </p>
          {images.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {images.map((img, i) => (
                <li key={i}>
                  The PDF asks for an image <span className="font-semibold">{img.file}</span>
                  {img.alt ? <> (alt text: “{img.alt}”)</> : null}. Upload it as the cover image; images aren&apos;t extracted from PDFs.
                </li>
              ))}
            </ul>
          )}
          {warnings.map((w, i) => (
            <p key={i} className="mt-1 text-[#B45309]">
              {w}
            </p>
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label="Dismiss import summary" className="cursor-pointer rounded-md p-1 text-[#64748B] hover:bg-white hover:text-[#101B30]">
          <IconX size={16} />
        </button>
      </div>
    </div>
  );
}

const PDF_META_LABELS = ["Meta Title", "Meta Description", "URL Slug", "Focus Keyword", "Supporting Keywords", "Category", "Excerpt", "Author", "Author Role"];

const PDF_RULES: { title: string; body: React.ReactNode }[] = [
  { title: "Export a real PDF", body: "Use “Download / Save as PDF” from Google Docs, Word or Pages. Scanned or printed-to-image PDFs have no text to read." },
  { title: "Title first", body: "Start with the post title in the largest text on the page (Heading 1 / Title style)." },
  {
    title: "Details under the title",
    body: (
      <>
        One per line, label then a colon. Leave out any you don&apos;t have:{" "}
        {PDF_META_LABELS.map((l, i) => (
          <span key={l}>
            <code className="rounded bg-[#F1F4F9] px-1 py-0.5 font-mono text-[11px] text-[#245FD4]">{l}:</code>
            {i < PDF_META_LABELS.length - 1 ? " " : ""}
          </span>
        ))}
        . Meta Title up to 70 characters, Meta Description up to 170. Supporting Keywords are comma-separated and become tags.
      </>
    ),
  },
  { title: "Use heading styles", body: "Heading 2 for sections, Heading 3 for sub-steps. Headings must be bigger than body text; bold text alone isn't a heading." },
  { title: "Lists", body: "Use real bulleted or numbered lists. A bold label at the start of an item (“Fields: …”) is kept." },
  { title: "Tables", body: "Use a real table with a header row. Keep each cell to plain text." },
  { title: "Links", body: "Insert hyperlinks on the words. A pasted URL in plain text doesn't become a link." },
  { title: "FAQ", body: "Add a heading “Frequently Asked Questions”, then each question in bold ending with “?”, followed by its answer." },
  { title: "Images", body: "Images inside the PDF aren't extracted. Write a placeholder line and send the file separately, then upload it here as the cover image." },
  { title: "Avoid", body: "Text boxes, two-column layouts, content in headers/footers, and comments. A table of contents is optional; it's removed because the blog builds its own." },
];

const PDF_EXAMPLE = `Company Email Signature: Why Every Employee Needs the Same One
Meta Title: Company Email Signature Guide for Teams | Sig Signature
Meta Description: Build a company email signature that keeps your team on brand…
URL Slug: /blog/company-email-signature
Focus Keyword: company email signature
Supporting Keywords: standardize email signatures, email signature consistency

Intro paragraph…
[Image: company-email-signature.webp | Alt text: Four employees with…]

Why a Company Email Signature Matters        ← Heading 2
…
Frequently Asked Questions                   ← Heading 2
What is a company email signature?  It is…   ← question in bold`;

/** Formatting rules for writers preparing a PDF that "Import PDF" can read. */
function PdfGuidelines({ open, onClose, onChoose }: { open: boolean; onClose: () => void; onChoose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Formatting a PDF for import"
      description="Share these with your writers. PDFs laid out this way fill the title, slug, SEO fields, tags and content automatically."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button icon={<IconFilePdf size={16} />} onClick={onChoose}>
            Choose PDF
          </Button>
        </>
      }
    >
      <ol className="flex flex-col gap-3">
        {PDF_RULES.map((r, i) => (
          <li key={r.title} className="flex gap-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF3FC] font-body text-[11px] font-bold text-[#245FD4] tabular-nums">{i + 1}</span>
            <p className="font-body text-sm leading-relaxed text-[#475569]">
              <span className="font-semibold text-[#101B30]">{r.title}.</span> {r.body}
            </p>
          </li>
        ))}
      </ol>
      <div className="mt-5">
        <p className="mb-1.5 font-body text-xs font-semibold uppercase tracking-wide text-[#64748B]">Example layout</p>
        <pre className="admin-scroll overflow-x-auto rounded-xl border border-[#E4E9F2] bg-[#F8FAFD] p-3 font-mono text-[11.5px] leading-relaxed text-[#344054]">{PDF_EXAMPLE}</pre>
      </div>
    </Modal>
  );
}

// ─── Local draft backup ──────────────────────────────────────────────────────────

const LOCAL_DRAFT_PREFIX = "sig_admin_blog_draft:";

interface LocalDraft {
  form: FormState;
  slugTouched: boolean;
  /** updatedAt of the server copy the edits were made on (null for a new post). */
  base: string | null;
  at: number;
}

function readLocalDraft(key: string, post: AdminBlogPost | null, initial: FormState): LocalDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const draft = JSON.parse(raw) as LocalDraft;
    const stale = (draft.base ?? null) !== (post?.updatedAt ?? null) || Date.now() - draft.at > 30 * 24 * 60 * 60 * 1000;
    if (stale || !draft.form || JSON.stringify({ ...initial, ...draft.form }) === JSON.stringify(initial)) {
      localStorage.removeItem(key);
      return null;
    }
    return { ...draft, form: { ...initial, ...draft.form } };
  } catch {
    return null;
  }
}

function clearLocalDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
