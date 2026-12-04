"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { BlogStatusBadge } from "@/components/admin/BlogEditor";
import CategoryManager, { fetchSiteConfig } from "@/components/admin/CategoryManager";
import { IconBlog, IconCopy, IconEdit, IconExternal, IconEye, IconEyeOff, IconPlus, IconTrash } from "@/components/admin/icons";
import {
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingRows,
  PageHeader,
  Pagination,
  SearchInput,
  Segmented,
  SelectInput,
  Table,
  Td,
  Th,
} from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { formatDate, formatDateTime, useAdminData, useDebounced } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminBlogPost } from "@/lib/admin/types";
import { BLOG_CATEGORIES } from "@/lib/blogData";
import { showToast } from "@/lib/toast";
import { chunkForUpload, pendingBuiltinPosts, toImportPayload } from "@/lib/admin/builtinBlogs";
import type { BlogPost } from "@/lib/blogData";

type StatusFilter = "" | "published" | "scheduled" | "draft";

export default function AdminBlogPage() {
  const { me } = useAdmin();
  const [q, setQ] = useQueryState({ search: "", status: "", category: "", tag: "", sort: "newest", page: "1" });
  const [search, setSearch] = useState(q.search);
  const debounced = useDebounced(search, 300);
  const [categories, setCategories] = useState<string[]>(BLOG_CATEGORIES.slice(1));
  // Built-in posts (in the website code) that aren't managed here yet. null = still checking.
  const [pendingBuiltins, setPendingBuiltins] = useState<BlogPost[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [toDelete, setToDelete] = useState<AdminBlogPost | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (debounced !== q.search) setQ({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  useEffect(() => {
    fetchSiteConfig()
      .then((c) => {
        if (c["blog.categories"]) setCategories(c["blog.categories"]);
        setPendingBuiltins(pendingBuiltinPosts(c["blog.importedBuiltinSlugs"] ?? []));
      })
      .catch(() => {});
  }, []);

  const limit = me.preferences.defaultListSize || 20;
  const { data, error, loading, reload } = useAdminData(
    () => adminApi.blogs({ search: q.search, status: q.status, category: q.category, tag: q.tag, sort: q.sort, page: q.page, limit }),
    [q.search, q.status, q.category, q.tag, q.sort, q.page, limit]
  );
  const tags = useAdminData(() => adminApi.blogTags(), []);

  async function importBuiltins() {
    if (!pendingBuiltins?.length) return;
    setImporting(true);
    const res = { imported: 0, skipped: 0 };
    let importedSlugs: string[] | null = null;
    try {
      // Sent in batches: the API accepts JSON bodies up to 100KB.
      for (const batch of chunkForUpload(toImportPayload(pendingBuiltins))) {
        const r = await adminApi.importBlogs(batch);
        res.imported += r.imported;
        res.skipped += r.skipped;
        importedSlugs = r.importedSlugs;
      }
      await revalidatePublic(["cms-blogs", "cms-site-config"], ["/blog", ...pendingBuiltins.map((p) => `/blog/${p.slug}`)]);
      setPendingBuiltins([]);
      showToast({
        type: "success",
        message: res.skipped
          ? `Imported ${res.imported} posts. ${res.skipped} already existed here and were kept as they are.`
          : `Imported ${res.imported} posts. You can now edit, unpublish or delete them here.`,
      });
      reload();
      tags.reload();
    } catch (err) {
      // Batches that succeeded are kept; only the rest stay in the banner for a retry.
      if (importedSlugs) {
        setPendingBuiltins(pendingBuiltinPosts(importedSlugs));
        reload();
        await revalidatePublic(["cms-blogs", "cms-site-config"], ["/blog"]);
      }
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setImporting(false);
    }
  }

  async function refreshPublic(post: AdminBlogPost) {
    await revalidatePublic(["cms-blogs"], ["/blog", `/blog/${post.slug}`]);
  }

  async function setLive(post: AdminBlogPost, publish: boolean) {
    setBusy(post.id);
    try {
      const updated = await adminApi.updateBlog(post.id, { status: publish ? "published" : "draft" });
      await refreshPublic(updated);
      showToast({ type: "success", message: publish ? `Published “${post.title}”` : `“${post.title}” moved back to drafts` });
      reload();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  async function duplicate(post: AdminBlogPost) {
    setBusy(post.id);
    try {
      const copy = await adminApi.duplicateBlog(post.id);
      showToast({ type: "success", message: `Created draft “${copy.title}”` });
      reload();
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
      await adminApi.deleteBlog(toDelete.id);
      await refreshPublic(toDelete);
      showToast({ type: "success", message: `Deleted “${toDelete.title}”` });
      setToDelete(null);
      reload();
      tags.reload();
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  const counts = data?.counts;
  const allCategories = Array.from(new Set([...categories, ...(q.category ? [q.category] : [])]));

  return (
    <>
      <PageHeader
        title="Blog"
        description="Write, schedule and publish articles for the Sig Signature blog. Published posts appear on /blog right away."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCatOpen(true)}>
              Categories
            </Button>
            <ButtonLink href="/admin/blog/new" icon={<IconPlus size={16} />}>
              New post
            </ButtonLink>
          </>
        }
      />

      {pendingBuiltins && pendingBuiltins.length > 0 && (
        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#245FD4]/25 bg-[#F3F7FF] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#245FD4] shadow-sm">
              <IconBlog size={18} />
            </span>
            <div>
              <p className="font-heading text-sm font-semibold text-[#022977]">
                {pendingBuiltins.length} live {pendingBuiltins.length === 1 ? "post isn't" : "posts aren't"} managed here yet
              </p>
              <p className="mt-0.5 max-w-2xl font-body text-xs text-[#4A5568]">
                {pendingBuiltins.length === 1 ? "This post is" : "These posts are"} built into the website code, so {pendingBuiltins.length === 1 ? "it" : "they"} can&apos;t be edited from the panel.
                Import them to manage everything in one place. They stay published with their original dates, authors, images and content, and nothing changes on /blog.
              </p>
            </div>
          </div>
          <Button onClick={importBuiltins} loading={importing} className="shrink-0">
            Import {pendingBuiltins.length} {pendingBuiltins.length === 1 ? "post" : "posts"}
          </Button>
        </div>
      )}

      <Card padded={false}>
        <div className="flex flex-col gap-3 border-b border-[#EEF1F6] p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <Segmented<StatusFilter>
              value={q.status as StatusFilter}
              onChange={(v) => setQ({ status: v })}
              options={[
                { value: "", label: "All", count: counts?.all },
                { value: "published", label: "Published", count: counts?.published },
                { value: "scheduled", label: "Scheduled", count: counts?.scheduled },
                { value: "draft", label: "Drafts", count: counts?.draft },
              ]}
            />
            <SearchInput value={search} onChange={setSearch} placeholder="Search title, slug or author" className="xl:w-80" />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex xl:justify-end">
            <SelectInput aria-label="Category" value={q.category} onChange={(e) => setQ({ category: e.target.value })} className="xl:w-52">
              <option value="">All categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectInput>
            <SelectInput aria-label="Tag" value={q.tag} onChange={(e) => setQ({ tag: e.target.value })} className="xl:w-44">
              <option value="">All tags</option>
              {(tags.data || []).map((t) => (
                <option key={t.tag} value={t.tag}>
                  #{t.tag} ({t.count})
                </option>
              ))}
            </SelectInput>
            <SelectInput aria-label="Sort" value={q.sort} onChange={(e) => setQ({ sort: e.target.value })} className="xl:w-48">
              <option value="newest">Newest first</option>
              <option value="updated">Recently updated</option>
              <option value="published">Publish date</option>
              <option value="title">Title A–Z</option>
            </SelectInput>
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={5} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<IconBlog size={22} />}
            title={q.search || q.status || q.category || q.tag ? "No posts match these filters" : "No posts yet"}
            description={q.search || q.status || q.category || q.tag ? "Try clearing a filter." : "Write the first post for the Sig Signature blog."}
            action={
              !(q.search || q.status || q.category || q.tag) && (
                <ButtonLink href="/admin/blog/new" icon={<IconPlus size={16} />}>
                  New post
                </ButtonLink>
              )
            }
          />
        ) : (
          <>
            {/* Desktop / tablet table */}
            <div className="hidden md:block">
              <Table className={loading ? "opacity-60" : ""}>
                <thead>
                  <tr>
                    <Th>Post</Th>
                    <Th>Status</Th>
                    <Th>Category</Th>
                    <Th>Author</Th>
                    <Th>Date</Th>
                    <Th align="right">Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((post) => (
                    <tr key={post.id} className="hover:bg-[#F8FAFD]">
                      <Td className="max-w-[340px]">
                        <div className="flex items-center gap-3">
                          <Thumb post={post} />
                          <div className="min-w-0">
                            <Link href={`/admin/blog/${post.id}`} className="block truncate font-semibold text-[#101B30] hover:text-[#245FD4]">
                              {post.title}
                            </Link>
                            <span className="block truncate font-mono text-[11px] text-[#94A3B8]">/blog/{post.slug}</span>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <BlogStatusBadge post={post} />
                      </Td>
                      <Td>
                        <span className="text-sm">{post.category}</span>
                        {post.tags.length > 0 && <span className="block truncate text-[11px] text-[#94A3B8]">{post.tags.map((t) => `#${t}`).join(" ")}</span>}
                      </Td>
                      <Td className="text-sm">{post.authorName}</Td>
                      <Td className="whitespace-nowrap text-xs text-[#64748B]">
                        <PostDate post={post} />
                      </Td>
                      <Td align="right">
                        <RowActions post={post} busy={busy === post.id} onLive={setLive} onDuplicate={duplicate} onDelete={setToDelete} />
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            {/* Mobile cards */}
            <ul className={`divide-y divide-[#EEF1F6] md:hidden ${loading ? "opacity-60" : ""}`}>
              {data.items.map((post) => (
                <li key={post.id} className="flex flex-col gap-2 p-4">
                  <div className="flex items-start gap-3">
                    <Thumb post={post} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/blog/${post.id}`} className="line-clamp-2 font-heading text-sm font-semibold text-[#101B30]">
                        {post.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {post.category} · {post.authorName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <BlogStatusBadge post={post} />
                      <PostDate post={post} />
                    </div>
                    <RowActions post={post} busy={busy === post.id} onLive={setLive} onDuplicate={duplicate} onDelete={setToDelete} />
                  </div>
                </li>
              ))}
            </ul>
            <Pagination {...data.pagination} onPage={(p) => setQ({ page: String(p) })} />
          </>
        )}
      </Card>

      <CategoryManager
        open={catOpen}
        onClose={() => setCatOpen(false)}
        settingKey="blog.categories"
        title="Blog categories"
        description="Shown as filter tabs on /blog, in this order. Only categories with published posts appear publicly."
        initial={categories}
        onSaved={setCategories}
        tag="cms-blogs"
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={Boolean(toDelete && busy === toDelete.id)}
        title="Delete this post?"
        description={
          toDelete
            ? toDelete.isLive
              ? `“${toDelete.title}” is live on the website. Deleting it removes it from /blog immediately and cannot be undone.`
              : `“${toDelete.title}” will be permanently deleted.`
            : undefined
        }
        confirmLabel="Delete post"
      />
    </>
  );
}

function Thumb({ post }: { post: AdminBlogPost }) {
  const src = post.thumbnail || post.featuredImage;
  return (
    <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg bg-[#EEF3FC]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#245FD4]/50">
          <IconBlog size={18} />
        </div>
      )}
    </div>
  );
}

function PostDate({ post }: { post: AdminBlogPost }) {
  if (post.effectiveStatus === "scheduled") return <span title={formatDateTime(post.scheduledAt)}>Goes live {formatDateTime(post.scheduledAt)}</span>;
  if (post.effectiveStatus === "published") return <span title={formatDateTime(post.publishedAt || post.scheduledAt)}>{formatDate(post.publishedAt || post.scheduledAt)}</span>;
  return <span title={formatDateTime(post.updatedAt)}>Edited {formatDate(post.updatedAt)}</span>;
}

function RowActions({
  post,
  busy,
  onLive,
  onDuplicate,
  onDelete,
}: {
  post: AdminBlogPost;
  busy: boolean;
  onLive: (p: AdminBlogPost, publish: boolean) => void;
  onDuplicate: (p: AdminBlogPost) => void;
  onDelete: (p: AdminBlogPost) => void;
}) {
  return (
    <div className="flex justify-end gap-1">
      {post.isLive && (
        <IconButton label="View on website" onClick={() => window.open(`/blog/${post.slug}`, "_blank", "noopener")}>
          <IconExternal size={16} />
        </IconButton>
      )}
      <Link href={`/admin/blog/${post.id}`} aria-label="Edit post" title="Edit post" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4A5568] transition hover:bg-[#EEF3FC] hover:text-[#245FD4]">
        <IconEdit size={16} />
      </Link>
      {post.effectiveStatus === "draft" ? (
        <IconButton label="Publish now" onClick={() => onLive(post, true)} disabled={busy}>
          <IconEye size={16} />
        </IconButton>
      ) : (
        <IconButton label="Unpublish (move to drafts)" onClick={() => onLive(post, false)} disabled={busy}>
          <IconEyeOff size={16} />
        </IconButton>
      )}
      <IconButton label="Duplicate as draft" onClick={() => onDuplicate(post)} disabled={busy}>
        <IconCopy size={16} />
      </IconButton>
      <IconButton label="Delete post" onClick={() => onDelete(post)} disabled={busy} className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]">
        <IconTrash size={16} />
      </IconButton>
    </div>
  );
}
