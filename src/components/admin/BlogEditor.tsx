"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import MarkdownRenderer from "@/components/blog/MarkdownRenderer";
import { useAdmin } from "@/components/admin/AdminContext";
import { fetchSiteConfig } from "@/components/admin/CategoryManager";
import ImageUpload from "@/components/admin/ImageUpload";
import { IconExternal, IconTrash, IconX } from "@/components/admin/icons";
import { Badge, Button, Card, ConfirmDialog, Field, PageHeader, Segmented, SelectInput, TextArea, TextInput } from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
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
  status: BlogStatus;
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
    status: post ? post.effectiveStatus : "draft",
    scheduledAt: toLocalInput(post?.scheduledAt),
    publishedAt: toLocalInput(post?.publishedAt),
  };
}

export default function BlogEditor({ post }: { post: AdminBlogPost | null }) {
  const router = useRouter();
  const { me } = useAdmin();
  const isNew = !post;
  const [saved, setSaved] = useState<AdminBlogPost | null>(post);
  const initial = useMemo(
    () => toForm(post, { authorName: fullName(me) || "Sig Signature Team", category: BLOG_CATEGORIES[1] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [post?.id]
  );
  const [form, setForm] = useState<FormState>(initial);
  const [baseline, setBaseline] = useState<string>(JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [categories, setCategories] = useState<string[]>(BLOG_CATEGORIES.slice(1));
  const tagSuggestions = useAdminData(() => adminApi.blogTags(), []);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchSiteConfig()
      .then((c) => c["blog.categories"]?.length && setCategories(c["blog.categories"]))
      .catch(() => {});
  }, []);

  const dirty = JSON.stringify(form) !== baseline;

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
    if (key === "scheduledAt" || key === "status") setPastSchedule(false);
    setForm((f) => ({ ...f, [key]: value }));
  };

  const effectiveSlug = slugTouched ? form.slug : slugify(form.title);
  // Set when a save is attempted with a schedule time that has already passed.
  const [pastSchedule, setPastSchedule] = useState(false);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof FormState, string>> = {};
    const t = form.title.trim();
    if (t.length < 3) e.title = "Title must be at least 3 characters";
    else if (t.length > 200) e.title = "Title must be 200 characters or fewer";
    if (effectiveSlug.length < 2 || !SLUG_RE.test(effectiveSlug)) e.slug = "Use lowercase letters, numbers and single hyphens";
    if (form.content.length < 20) e.content = "Write at least 20 characters";
    if (form.description.length > 400) e.description = "Max 400 characters";
    if (form.metaTitle.length > 70) e.metaTitle = "Max 70 characters";
    if (form.metaDescription.length > 170) e.metaDescription = "Max 170 characters";
    if (form.authorName.trim().length < 2) e.authorName = "Author name is required";
    if (form.tags.length > 15) e.tags = "Up to 15 tags";
    if (form.status === "scheduled" && !fromLocalInput(form.scheduledAt)) e.scheduledAt = "Pick a date and time";
    if (form.status === "scheduled" && pastSchedule) e.scheduledAt = "Choose a time in the future";
    return e;
  }, [form, effectiveSlug, pastSchedule]);
  const hasErrors = Object.keys(errors).length > 0;
  const showErr = (k: keyof FormState) => (submitted || (form[k] as string)?.length > 0 ? errors[k] : undefined);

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

  async function save(statusOverride?: BlogStatus) {
    setSubmitted(true);
    setServerError(null);
    const status = statusOverride || form.status;
    if (status === "scheduled") {
      const iso = fromLocalInput(form.scheduledAt);
      const unchanged = saved?.status === "scheduled" && iso && saved.scheduledAt && new Date(iso).getTime() === new Date(saved.scheduledAt).getTime();
      const past = Boolean(iso && !unchanged && isInPast(iso));
      setPastSchedule(past);
      if (past) {
        showToast({ type: "error", message: "The scheduled time has already passed. Choose a time in the future." });
        return;
      }
    }
    if (hasErrors && !(statusOverride === "draft" && onlyScheduleErrors(errors))) {
      showToast({ type: "error", message: "Fix the highlighted fields first." });
      return;
    }
    const body: BlogInput = {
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
      scheduledAt: status === "scheduled" ? fromLocalInput(form.scheduledAt) : null,
    };
    if (status === "published" && form.publishedAt) {
      const iso = fromLocalInput(form.publishedAt);
      const changed = !saved?.publishedAt || (iso && new Date(iso).getTime() !== new Date(saved.publishedAt).getTime());
      if (iso && changed) body.publishedAt = iso;
    }

    setSaving(true);
    try {
      const result = saved ? await adminApi.updateBlog(saved.id, body) : await adminApi.createBlog(body);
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
              ? "Post updated on the website"
              : "Post published, it's live on /blog"
            : result.effectiveStatus === "scheduled"
              ? `Scheduled for ${formatDateTime(result.scheduledAt)}`
              : "Draft saved",
      });
      if (isNew) router.replace(`/admin/blog/${result.id}`);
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
      await adminApi.deleteBlog(saved.id);
      await revalidatePublic(["cms-blogs"], ["/blog", `/blog/${saved.slug}`]);
      setBaseline(JSON.stringify(form));
      showToast({ type: "success", message: `Deleted “${saved.title}”` });
      router.replace("/admin/blog");
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
      setDeleting(false);
    }
  }

  // Ctrl/Cmd+S saves with the currently selected status.
  const saveRef = useRef<((status?: BlogStatus) => Promise<void>) | null>(null);
  useEffect(() => {
    saveRef.current = save;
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

  const primaryLabel =
    form.status === "draft" ? "Save draft" : form.status === "scheduled" ? (saved?.effectiveStatus === "scheduled" ? "Update schedule" : "Schedule post") : saved?.isLive ? "Update post" : "Publish now";

  const seoTitle = form.metaTitle.trim() || form.title.trim() || "Post title";
  const seoDesc = form.metaDescription.trim() || form.description.trim() || "Add a description to control how this post appears in search results.";
  const wordCount = form.content.trim() ? form.content.trim().split(/\s+/).length : 0;

  return (
    <>
      <PageHeader
        back={{ href: "/admin/blog", label: "All posts" }}
        title={isNew ? "New post" : saved?.title || "Edit post"}
        description={
          saved ? (
            <span className="flex flex-wrap items-center gap-2">
              <BlogStatusBadge post={saved} />
              <span>
                Last saved {formatDateTime(saved.updatedAt)}
                {saved.updatedBy ? ` by ${saved.updatedBy}` : ""}
              </span>
              {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            </span>
          ) : (
            "Drafts stay private until you publish or schedule them."
          )
        }
        actions={
          <>
            {saved?.isLive && (
              <Button variant="secondary" icon={<IconExternal size={16} />} onClick={() => window.open(`/blog/${saved.slug}`, "_blank", "noopener")}>
                View live
              </Button>
            )}
            {form.status !== "draft" && (
              <Button variant="secondary" onClick={() => save("draft")} disabled={saving}>
                {saved && saved.effectiveStatus !== "draft" ? "Unpublish to draft" : "Save as draft"}
              </Button>
            )}
            <Button onClick={() => save()} loading={saving}>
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

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <div className="flex flex-col gap-4">
              <Field label="Title" htmlFor="b-title" required error={showErr("title")} counter={{ value: form.title.length, max: 200 }}>
                <TextInput
                  id="b-title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="How to design an email signature that gets replies"
                  className="!h-12 !text-base font-semibold"
                  invalid={Boolean(showErr("title"))}
                />
              </Field>
              <Field
                label="URL slug"
                htmlFor="b-slug"
                required
                error={submitted || slugTouched ? errors.slug : undefined}
                hint={
                  saved?.isLive && effectiveSlug !== saved.slug ? (
                    <span className="text-[#B45309]">Changing the slug of a live post breaks existing links to /blog/{saved.slug}.</span>
                  ) : (
                    <span className="font-mono">
                      {SITE}/blog/{effectiveSlug || "…"}
                    </span>
                  )
                }
              >
                <div className="flex gap-2">
                  <TextInput
                    id="b-slug"
                    value={effectiveSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"));
                    }}
                    invalid={Boolean((submitted || slugTouched) && errors.slug)}
                  />
                  {slugTouched && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="!h-10"
                      onClick={() => {
                        set("slug", slugify(form.title));
                      }}
                    >
                      From title
                    </Button>
                  )}
                </div>
              </Field>
              <Field label="Excerpt" htmlFor="b-desc" hint="Shown on blog cards and used as the default search description." error={errors.description} counter={{ value: form.description.length, max: 400 }}>
                <TextArea id="b-desc" rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} invalid={Boolean(errors.description)} />
              </Field>
            </div>
          </Card>

          <Card padded={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1F6] px-4 py-3">
              <Segmented
                value={tab}
                onChange={setTab}
                options={[
                  { value: "write", label: "Write" },
                  { value: "preview", label: "Preview" },
                ]}
              />
              {tab === "write" && (
                <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
                  {TOOLBAR.map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      title={b.title}
                      onClick={() => insert(b.before, b.after, b.placeholder)}
                      className="h-8 min-w-8 cursor-pointer rounded-lg px-2 font-body text-xs font-semibold text-[#4A5568] transition hover:bg-[#EEF3FC] hover:text-[#245FD4]"
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {tab === "write" ? (
              <div className="p-4">
                <TextArea
                  ref={contentRef}
                  aria-label="Post content (Markdown)"
                  value={form.content}
                  onChange={(e) => set("content", e.target.value)}
                  rows={22}
                  className="!min-h-[420px] font-mono !text-[13px] leading-relaxed"
                  placeholder={"Write in Markdown.\n\n## A section heading\n\nA paragraph with **bold** text and a [link](https://sigsignature.com)."}
                  invalid={Boolean(submitted && errors.content)}
                />
                <div className="mt-2 flex flex-wrap justify-between gap-2 font-body text-xs text-[#64748B]">
                  <span>{submitted && errors.content ? <span className="text-[#DC2626]">{errors.content}</span> : "Markdown supported: headings, lists, links, quotes, code and tables."}</span>
                  <span className="tabular-nums">
                    {wordCount.toLocaleString()} words · {Math.max(1, Math.ceil(wordCount / 200))} min read
                  </span>
                </div>
              </div>
            ) : (
              <article className="min-h-[420px] p-6 sm:p-8">
                {form.featuredImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.featuredImage} alt="" className="mb-6 aspect-[16/8] w-full rounded-2xl object-cover" />
                )}
                <p className="font-body text-xs font-semibold uppercase tracking-wide text-[#245FD4]">{form.category}</p>
                <h1 className="mt-2 font-heading text-2xl font-bold text-[#022977] sm:text-3xl">{form.title || "Untitled post"}</h1>
                {form.description && <p className="mt-3 font-body text-base text-[#4A5568]">{form.description}</p>}
                <p className="mt-3 font-body text-xs text-[#64748B]">
                  {form.authorName}
                  {form.authorRole ? `, ${form.authorRole}` : ""}
                </p>
                <hr className="my-6 border-[#EEF1F6]" />
                {form.content.trim() ? <MarkdownRenderer content={form.content} /> : <p className="font-body text-sm text-[#94A3B8]">Nothing to preview yet.</p>}
              </article>
            )}
          </Card>

          <Card title="Search engine listing" description="How this post appears in Google and when shared.">
            <div className="mb-4 rounded-xl border border-[#EEF1F6] bg-[#FCFCFC] p-4">
              <p className="truncate font-body text-xs text-[#4A5568]">
                {SITE} › blog › {effectiveSlug || "…"}
              </p>
              <p className="mt-1 line-clamp-1 font-body text-lg text-[#1A0DAB]">{seoTitle} | Sig Signature</p>
              <p className="mt-1 line-clamp-2 font-body text-sm text-[#4D5156]">{seoDesc}</p>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <Field label="Meta title" htmlFor="b-mt" hint="Defaults to the post title." error={errors.metaTitle} counter={{ value: form.metaTitle.length, max: 70 }}>
                <TextInput id="b-mt" value={form.metaTitle} onChange={(e) => set("metaTitle", e.target.value)} placeholder={form.title} invalid={Boolean(errors.metaTitle)} />
              </Field>
              <Field label="Meta description" htmlFor="b-md" hint="Defaults to the excerpt. 140–160 characters works best." error={errors.metaDescription} counter={{ value: form.metaDescription.length, max: 170 }}>
                <TextArea id="b-md" rows={3} value={form.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} placeholder={form.description} invalid={Boolean(errors.metaDescription)} />
              </Field>
            </div>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-5">
          <Card title="Publishing">
            <div className="flex flex-col gap-4">
              <Segmented<BlogStatus>
                value={form.status}
                onChange={(v) => set("status", v)}
                className="w-full"
                options={[
                  { value: "draft", label: "Draft" },
                  { value: "published", label: "Publish" },
                  { value: "scheduled", label: "Schedule" },
                ]}
              />
              {form.status === "draft" && <p className="font-body text-xs text-[#64748B]">Only admins can see drafts.</p>}
              {form.status === "scheduled" && (
                <Field label="Go live at" htmlFor="b-sched" required error={submitted || form.scheduledAt ? errors.scheduledAt : undefined} hint={`Your timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`}>
                  <TextInput id="b-sched" type="datetime-local" value={form.scheduledAt} onChange={(e) => set("scheduledAt", e.target.value)} invalid={Boolean((submitted || form.scheduledAt) && errors.scheduledAt)} />
                </Field>
              )}
              {form.status === "published" && (
                <Field label="Publication date" htmlFor="b-pub" hint={saved?.publishedAt ? "Change to backdate the post." : "Leave empty to use the moment you publish."}>
                  <TextInput id="b-pub" type="datetime-local" value={form.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} />
                </Field>
              )}
              <Button onClick={() => save()} loading={saving} className="w-full">
                {primaryLabel}
              </Button>
              {saved && (
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#EEF1F6] pt-3 font-body text-xs">
                  <dt className="text-[#64748B]">Created</dt>
                  <dd className="text-right text-[#101B30]">{formatDateTime(saved.createdAt)}</dd>
                  {saved.createdBy && (
                    <>
                      <dt className="text-[#64748B]">Created by</dt>
                      <dd className="truncate text-right text-[#101B30]" title={saved.createdBy}>
                        {saved.createdBy}
                      </dd>
                    </>
                  )}
                  {saved.publishedAt && (
                    <>
                      <dt className="text-[#64748B]">Published</dt>
                      <dd className="text-right text-[#101B30]">{formatDateTime(saved.publishedAt)}</dd>
                    </>
                  )}
                  <dt className="text-[#64748B]">Reading time</dt>
                  <dd className="text-right text-[#101B30]">{saved.readingTime}</dd>
                </dl>
              )}
            </div>
          </Card>

          <Card title="Organize">
            <div className="flex flex-col gap-4">
              <Field label="Category" htmlFor="b-cat">
                <SelectInput id="b-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
                  {Array.from(new Set([...categories, form.category])).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Tags" htmlFor="b-tags" hint="Press Enter or comma to add. Up to 15." error={errors.tags}>
                <div className="flex flex-col gap-2">
                  {form.tags.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {form.tags.map((t) => (
                        <li key={t} className="inline-flex items-center gap-1 rounded-full bg-[#EEF3FC] py-0.5 pl-2.5 pr-1 font-body text-xs font-medium text-[#245FD4]">
                          #{t}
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
            </div>
          </Card>

          <Card title="Images">
            <div className="flex flex-col gap-5">
              <Field label="Featured image" htmlFor="b-feat" hint="Shown at the top of the post and in social previews. 1200×630 recommended.">
                <ImageUpload id="b-feat" kind="blog" label="Featured image" value={form.featuredImage} onChange={(v) => set("featuredImage", v)} />
              </Field>
              <Field label="Thumbnail" htmlFor="b-thumb" hint="Used on blog cards. Falls back to the featured image.">
                <ImageUpload id="b-thumb" kind="blog" label="Thumbnail" aspect="aspect-[4/3]" value={form.thumbnail} onChange={(v) => set("thumbnail", v)} />
              </Field>
            </div>
          </Card>

          <Card title="Author">
            <div className="flex flex-col gap-4">
              <Field label="Name" htmlFor="b-author" required error={showErr("authorName") || (submitted ? errors.authorName : undefined)}>
                <TextInput id="b-author" value={form.authorName} onChange={(e) => set("authorName", e.target.value)} maxLength={80} invalid={Boolean(submitted && errors.authorName)} />
              </Field>
              <Field label="Role" htmlFor="b-role">
                <TextInput id="b-role" value={form.authorRole} onChange={(e) => set("authorRole", e.target.value)} maxLength={80} placeholder="e.g. Product Marketing" />
              </Field>
            </div>
          </Card>

          {saved && (
            <Card title="Danger zone">
              <p className="mb-3 font-body text-xs text-[#64748B]">Deleting removes the post from the website immediately.</p>
              <Button variant="secondary" icon={<IconTrash size={16} />} onClick={() => setDeleteOpen(true)} className="w-full hover:!border-[#FECACA] hover:!bg-[#FEF2F2] hover:!text-[#B42318]">
                Delete post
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
        title="Delete this post?"
        description={saved ? `“${saved.title}” will be permanently deleted${saved.isLive ? " and removed from /blog" : ""}.` : undefined}
        confirmLabel="Delete post"
      />
    </>
  );
}

const TOOLBAR = [
  { label: "H2", title: "Heading", before: "\n## ", after: "\n", placeholder: "Heading" },
  { label: "H3", title: "Subheading", before: "\n### ", after: "\n", placeholder: "Subheading" },
  { label: "B", title: "Bold", before: "**", after: "**", placeholder: "bold text" },
  { label: "I", title: "Italic", before: "*", after: "*", placeholder: "italic text" },
  { label: "Link", title: "Link", before: "[", after: "](https://)", placeholder: "link text" },
  { label: "• List", title: "Bulleted list", before: "\n- ", after: "", placeholder: "List item" },
  { label: "1. List", title: "Numbered list", before: "\n1. ", after: "", placeholder: "List item" },
  { label: "Quote", title: "Quote", before: "\n> ", after: "", placeholder: "Quote" },
  { label: "</>", title: "Code block", before: "\n```\n", after: "\n```\n", placeholder: "code" },
];

/** Called from event handlers only. */
function isInPast(iso: string) {
  return new Date(iso).getTime() <= Date.now();
}

function onlyScheduleErrors(errors: Partial<Record<keyof FormState, string>>) {
  const keys = Object.keys(errors);
  return keys.length > 0 && keys.every((k) => k === "scheduledAt");
}
