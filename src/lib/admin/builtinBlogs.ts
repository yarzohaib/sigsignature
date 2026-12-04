import { BLOG_POSTS, type BlogPost } from "@/lib/blogData";
import { getPostTags } from "@/lib/blogUtils";

/** Built-in date strings ("March 3, 2026") -> ISO at noon UTC so the day never shifts by timezone. */
function toIsoDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)).toISOString();
}

/** Built-in (code) posts that have not been imported into the Admin Panel yet. */
export function pendingBuiltinPosts(importedSlugs: string[]): BlogPost[] {
  const done = new Set(importedSlugs);
  return BLOG_POSTS.filter((p) => !done.has(p.slug));
}

/** Request body for POST /admin/blogs/import, within the backend's validation limits. */
export function toImportPayload(posts: BlogPost[]) {
  return posts.map((p) => ({
    title: p.title.slice(0, 200),
    slug: p.slug,
    description: p.excerpt.slice(0, 400),
    content: p.contentMarkdown,
    category: p.category.slice(0, 60),
    tags: Array.from(new Set((getPostTags(p) || []).map((t) => t.trim().toLowerCase().slice(0, 40)).filter(Boolean))).slice(0, 15),
    featuredImage: p.coverImage || null,
    thumbnail: null,
    metaTitle: null,
    metaDescription: null,
    authorName: p.author.name.slice(0, 80),
    authorRole: p.author.role ? p.author.role.slice(0, 80) : null,
    publishedAt: toIsoDate(p.publishedAt),
  }));
}

/**
 * Split an import into requests that stay under the API's 100KB JSON body limit.
 * A single post larger than the budget is still sent on its own.
 */
export function chunkForUpload<T>(items: T[], maxBytes = 80_000): T[][] {
  const chunks: T[][] = [];
  let current: T[] = [];
  let size = 0;
  for (const item of items) {
    const bytes = new TextEncoder().encode(JSON.stringify(item)).length + 1;
    if (current.length && size + bytes > maxBytes) {
      chunks.push(current);
      current = [];
      size = 0;
    }
    current.push(item);
    size += bytes;
  }
  if (current.length) chunks.push(current);
  return chunks;
}
