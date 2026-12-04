/**
 * Public website reads of content managed in the Admin Panel (blog posts, CMS pages,
 * template catalog overrides, site config).
 *
 * - Server-side fetches are cached and tagged (see CMS_TAGS). The Admin Panel calls
 *   /api/revalidate after every save so changes appear on the next visit; the 60s
 *   time-based revalidation is only a safety net.
 * - Every reader fails soft (returns empty data) so the public site never breaks
 *   when the API is unreachable: static content keeps rendering.
 */
import { BLOG_POSTS, BLOG_CATEGORIES, type BlogPost } from "@/lib/blogData";

export const CMS_TAGS = {
  blogs: "cms-blogs",
  pages: "cms-pages",
  templates: "cms-templates",
  siteConfig: "cms-site-config",
} as const;

export type CmsTag = (typeof CMS_TAGS)[keyof typeof CMS_TAGS];

function apiBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "https://api.sigsignature.com";
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  return withScheme.replace(/\/$/, "");
}

export const CMS_API_BASE = `${apiBase()}/api/v1/public/content`;

async function cmsGet<T>(path: string, tag: CmsTag, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${CMS_API_BASE}${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60, tags: [tag] },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return (json?.data as T) ?? fallback;
  } catch {
    return fallback;
  }
}

// ─── Types returned by the public content API ──────────────────────────────────

export interface CmsBlogSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  featuredImage: string | null;
  thumbnail: string | null;
  authorName: string;
  authorRole: string | null;
  publishedAt: string | null;
  updatedAt: string;
  readingTime: string;
}

export interface CmsBlogPost extends CmsBlogSummary {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
}

export type CmsPageSection =
  | { id: string; type: "heading"; text: string; level: "h2" | "h3" }
  | { id: string; type: "text"; content: string }
  | { id: string; type: "image"; url: string; alt: string; caption: string }
  | { id: string; type: "cta"; title: string; text: string; buttonLabel: string; buttonUrl: string }
  | { id: string; type: "faq"; items: { question: string; answer: string }[] };

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  sections: CmsPageSection[];
  updatedAt: string;
}

export interface CmsTemplateEntry {
  slug: string;
  name: string;
  category: string;
  description: string;
  thumbnail: string | null;
  isPublished: boolean;
  sortOrder: number;
  config: {
    baseTemplateId?: string;
    tag?: string;
    isPopular?: boolean;
    isFeatured?: boolean;
    isNew?: boolean;
    defaults?: {
      themeColor?: string;
      fontFamily?: string;
      socialIconsStyle?: "filled" | "outline" | "circle" | "minimal";
      fullName?: string;
      jobTitle?: string;
      companyName?: string;
      tagline?: string;
    };
  };
}

export interface SiteAnnouncement {
  enabled: boolean;
  message: string;
  linkLabel: string;
  linkUrl: string;
  tone: "brand" | "info" | "warning" | "success";
}

export interface PublicSiteConfig {
  "auth.signupsEnabled"?: boolean;
  "site.announcement"?: SiteAnnouncement;
  "blog.categories"?: string[];
  "template.categories"?: string[];
  /** Built-in posts imported into the Admin Panel; the website no longer uses their built-in copy. */
  "blog.importedBuiltinSlugs"?: string[];
}

// ─── Readers ───────────────────────────────────────────────────────────────────

export function getCmsBlogs() {
  return cmsGet<CmsBlogSummary[]>("/blogs", CMS_TAGS.blogs, []);
}

export function getCmsBlog(slug: string) {
  return cmsGet<CmsBlogPost | null>(`/blogs/${encodeURIComponent(slug)}`, CMS_TAGS.blogs, null);
}

export function getCmsPage(slug: string) {
  return cmsGet<CmsPage | null>(`/pages/${encodeURIComponent(slug)}`, CMS_TAGS.pages, null);
}

export function getCmsPages() {
  return cmsGet<Pick<CmsPage, "slug" | "title" | "metaDescription" | "updatedAt">[]>("/pages", CMS_TAGS.pages, []);
}

export function getSiteConfig() {
  return cmsGet<PublicSiteConfig>("/site-config", CMS_TAGS.siteConfig, {});
}

// ─── Blog merging ──────────────────────────────────────────────────────────────

const DATE_FMT = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

function formatPublicDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : DATE_FMT.format(d);
}

function toBlogPost(p: CmsBlogSummary & { content?: string }): BlogPost {
  // Imported built-in posts keep their hand-made card visual and extras.
  const builtin = BLOG_POSTS.find((b) => b.slug === p.slug);
  return {
    ...(builtin ? { pdfUrl: builtin.pdfUrl, excludeFromSitemap: builtin.excludeFromSitemap } : {}),
    slug: p.slug,
    title: p.title,
    excerpt: p.description || "",
    category: p.category,
    visualType: builtin?.visualType ?? "envelope-at",
    coverImage: p.featuredImage || p.thumbnail || undefined,
    readingTime: p.readingTime,
    publishedAt: formatPublicDate(p.publishedAt),
    author: {
      name: p.authorName || "Sig Signature Team",
      role: p.authorRole || "Sig Signature",
      ...(builtin?.author.avatarUrl && builtin.author.name === p.authorName ? { avatarUrl: builtin.author.avatarUrl } : {}),
    },
    contentMarkdown: p.content || "",
  };
}

function sortTime(p: BlogPost): number {
  const t = new Date(p.publishedAt).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/**
 * Admin-published posts merged with the built-in posts. A CMS post with the same slug
 * as a built-in post replaces it. Newest first.
 */
export async function getAllBlogPosts(): Promise<BlogPost[]> {
  const [cmsPosts, config] = await Promise.all([getCmsBlogs(), getSiteConfig()]);
  const cms = cmsPosts.map(toBlogPost);
  const skip = new Set([...cms.map((p) => p.slug), ...(config["blog.importedBuiltinSlugs"] ?? [])]);
  return [...cms, ...BLOG_POSTS.filter((p) => !skip.has(p.slug))].sort((a, b) => sortTime(b) - sortTime(a));
}

/** Full post (with content) by slug: CMS first, then the built-in posts. */
export async function getBlogPostBySlug(slug: string): Promise<{ post: BlogPost; cms: CmsBlogPost | null } | null> {
  const [cms, config] = await Promise.all([getCmsBlog(slug), getSiteConfig()]);
  if (cms) return { post: toBlogPost(cms), cms };
  // Once imported, a built-in post is controlled by the Admin Panel (unpublished/deleted = gone).
  if ((config["blog.importedBuiltinSlugs"] ?? []).includes(slug)) return null;
  const local = BLOG_POSTS.find((p) => p.slug === slug);
  return local ? { post: local, cms: null } : null;
}

/** "All stories" + configured categories + any category actually used by a post. */
export async function getBlogCategories(posts: BlogPost[]): Promise<string[]> {
  const config = await getSiteConfig();
  const configured = config["blog.categories"] ?? BLOG_CATEGORIES.slice(1);
  const used = posts.map((p) => p.category);
  const ordered = Array.from(new Set([...configured, ...used])).filter((c) => used.includes(c));
  return [BLOG_CATEGORIES[0], ...ordered];
}
