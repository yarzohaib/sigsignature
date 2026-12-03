"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminBlogs,
  createAdminBlog,
  updateAdminBlog,
  deleteAdminBlog,
  type AdminBlogPost,
} from "@/app/lib/api";
import { toast } from "@/lib/toast";

const EMPTY_FORM = {
  title: "",
  slug: "",
  description: "",
  content: "",
  category: "Email Signatures",
  tags: "",
  featuredImage: "",
  thumbnail: "",
  metaTitle: "",
  metaDescription: "",
  authorName: "Sig Signature Team",
  status: "draft" as "draft" | "published" | "scheduled",
  scheduledAt: "",
};

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<AdminBlogPost[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminBlogPost | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminBlogs({ search: search.trim(), status: statusFilter });
      setBlogs(res.items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load blogs");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  }

  function openEdit(post: AdminBlogPost) {
    setEditing(post);
    setForm({
      title: post.title,
      slug: post.slug,
      description: post.description || "",
      content: post.content,
      category: post.category || "General",
      tags: (post.tags || []).join(", "),
      featuredImage: post.featuredImage || "",
      thumbnail: post.thumbnail || "",
      metaTitle: post.metaTitle || "",
      metaDescription: post.metaDescription || "",
      authorName: post.authorName || "Sig Signature Team",
      status: post.status,
      scheduledAt: post.scheduledAt ? post.scheduledAt.slice(0, 16) : "",
    });
    setIsModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim() || !form.content.trim()) {
      toast.error("Title, slug, and content are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim().toLowerCase(),
        description: form.description.trim(),
        content: form.content,
        category: form.category.trim() || "General",
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        featuredImage: form.featuredImage.trim() || null,
        thumbnail: form.thumbnail.trim() || null,
        metaTitle: form.metaTitle.trim() || null,
        metaDescription: form.metaDescription.trim() || null,
        authorName: form.authorName.trim() || "Sig Signature Team",
        status: form.status,
        scheduledAt: form.status === "scheduled" && form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
      };
      if (editing) {
        await updateAdminBlog(editing.id, payload);
        toast.success("Blog post updated.");
      } else {
        await createAdminBlog(payload);
        toast.success("Blog post created.");
      }
      setIsModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save blog post");
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(post: AdminBlogPost) {
    const nextStatus = post.status === "published" ? "draft" : "published";
    try {
      await updateAdminBlog(post.id, { status: nextStatus });
      toast.success(nextStatus === "published" ? "Post published." : "Post moved to draft.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  }

  async function handleDelete(post: AdminBlogPost) {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    try {
      await deleteAdminBlog(post.id);
      setBlogs((prev) => prev.filter((b) => b.id !== post.id));
      toast.success("Blog post deleted.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete blog post");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Blog Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Create, schedule, publish, and optimize blog posts &amp; SEO metadata
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-xl bg-[#245FD4] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1D4ED8] transition cursor-pointer"
        >
          + New Blog Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title or slug..."
          className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/15"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#245FD4]"
        >
          <option value="">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Author</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    Loading blog posts...
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                    No blog posts yet. Click &ldquo;+ New Blog Post&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                blogs.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{post.title}</p>
                      <p className="text-[11px] text-slate-400">/blog/{post.slug}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{post.category}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          post.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : post.status === "scheduled"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{post.authorName}</td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(post)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(post)}
                        className="rounded-lg border border-[#245FD4]/30 px-2.5 py-1 text-[11px] font-semibold text-[#245FD4] hover:bg-[#EBF2FE] cursor-pointer"
                      >
                        {post.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(post)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? "Edit Blog Post" : "Create Blog Post"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title,
                        slug: editing
                          ? prev.slug
                          : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">URL Slug *</label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as typeof form.status }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-[#245FD4]"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Author</label>
                  <input
                    value={form.authorName}
                    onChange={(e) => setForm((p) => ({ ...p, authorName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
              </div>

              {form.status === "scheduled" && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Publish At</label>
                  <input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Short Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Content (Markdown / HTML) *</label>
                <textarea
                  required
                  rows={6}
                  value={form.content}
                  onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] outline-none focus:border-[#245FD4]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tags (comma-separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="gmail, outlook, branding"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Thumbnail URL</label>
                  <input
                    value={form.thumbnail}
                    onChange={(e) => setForm((p) => ({ ...p, thumbnail: e.target.value }))}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">SEO Meta Title</label>
                  <input
                    value={form.metaTitle}
                    onChange={(e) => setForm((p) => ({ ...p, metaTitle: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">SEO Meta Description</label>
                  <input
                    value={form.metaDescription}
                    onChange={(e) => setForm((p) => ({ ...p, metaDescription: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#245FD4] px-4 py-2 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
