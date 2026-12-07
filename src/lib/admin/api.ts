/**
 * Admin Panel API client. All calls go through `apiFetch`, which attaches the session token
 * and transparently refreshes it on 401.
 */
import { API_BASE_URL, ApiError, apiFetch } from "@/app/lib/api";
import { getStoredToken } from "@/app/lib/auth";
import type { CmsTag } from "@/lib/cms";
import type {
  SendUserNotificationInput,
  SentUserNotification,
  AdminBlogPost,
  AdminConnection,
  AdminMe,
  AdminMember,
  AdminPage,
  AdminPreferences,
  AdminSignature,
  AdminTeam,
  AdminTeamDetail,
  AdminTemplateEntry,
  AdminUserDetail,
  AdminUserSummary,
  AdminWorkspace,
  AuditLogEntry,
  BlogInput,
  ContactSubmission,
  DashboardStats,
  NotificationsResponse,
  Paged,
  PlatformActivity,
  SystemSetting,
  TemplateEntryConfig,
  UserAction,
  PageSection,
} from "./types";

const BASE = `${API_BASE_URL}/api/v1/admin`;

type Query = Record<string, string | number | boolean | undefined | null>;

function qs(params?: Query): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await apiFetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers || {}),
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network request failed";
    throw new ApiError(`Unable to reach the server (${detail}). Check your connection and try again.`, 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const message =
      json?.message ||
      (res.status === 401
        ? "Your session has expired. Please sign in again."
        : res.status === 403
          ? "You don't have permission to do that."
          : res.status === 429
            ? "Too many requests. Please wait a moment and try again."
            : `Request failed (HTTP ${res.status}).`);
    throw new ApiError(message, res.status, json?.code);
  }
  return json.data as T;
}

const get = <T>(path: string, params?: Query) => request<T>(`${path}${qs(params)}`);
const send = <T>(method: string, path: string, body?: unknown) =>
  request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/**
 * Ask the website to refresh cached public content after a change.
 * Failures are non-fatal: content still refreshes within 60 seconds.
 */
export async function revalidatePublic(tags: CmsTag[], paths: string[] = []): Promise<void> {
  try {
    const token = getStoredToken();
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: "include",
      body: JSON.stringify({ tags, paths }),
    });
  } catch {
    // Best effort.
  }
}

export const adminApi = {
  // Session
  me: () => get<AdminMe>("/me"),
  updatePreferences: (prefs: Partial<AdminPreferences>) => send<AdminPreferences>("PATCH", "/me/preferences", prefs),

  // Dashboard
  stats: () => get<DashboardStats>("/stats"),

  // Users
  users: (params: Query) => get<Paged<AdminUserSummary>>("/users", params),
  user: (id: string) => get<AdminUserDetail>(`/users/${encodeURIComponent(id)}`),
  updateUser: (id: string, body: { firstName?: string; lastName?: string | null; companyName?: string | null }) =>
    send<AdminUserDetail>("PATCH", `/users/${encodeURIComponent(id)}`, body),
  userAction: (id: string, action: UserAction, days?: number) =>
    send<AdminUserDetail>("POST", `/users/${encodeURIComponent(id)}/actions`, days ? { action, days } : { action }),
  deleteUser: (id: string) => send<{ deleted: boolean }>("DELETE", `/users/${encodeURIComponent(id)}`),

  // Signatures
  signatures: (params: Query) => get<Paged<AdminSignature>>("/signatures", params),
  signature: (id: string) => get<AdminSignature>(`/signatures/${encodeURIComponent(id)}`),
  deleteSignature: (id: string) => send<{ deleted: boolean }>("DELETE", `/signatures/${encodeURIComponent(id)}`),
  templateUsage: () => get<Record<string, number>>("/signatures/usage"),

  // Teams
  teams: (params: Query) => get<Paged<AdminTeam>>("/teams", params),
  team: (id: string) => get<AdminTeamDetail>(`/teams/${encodeURIComponent(id)}`),
  updateTeam: (id: string, memberLimit: number) => send<AdminTeamDetail>("PATCH", `/teams/${encodeURIComponent(id)}`, { memberLimit }),
  deleteTeam: (id: string) => send<{ deleted: boolean }>("DELETE", `/teams/${encodeURIComponent(id)}`),

  // Integrations
  integrations: (params: Query) => get<Paged<AdminConnection> & { workspaces: AdminWorkspace[] }>("/integrations", params),
  deleteIntegration: (id: string) => send<{ deleted: boolean }>("DELETE", `/integrations/${encodeURIComponent(id)}`),

  // Blog
  blogs: (params: Query) =>
    get<Paged<AdminBlogPost> & { counts: { all: number; published: number; scheduled: number; draft: number } }>("/blogs", params),
  blogTags: () => get<{ tag: string; count: number }[]>("/blogs/tags"),
  blog: (id: string) => get<AdminBlogPost>(`/blogs/${encodeURIComponent(id)}`),
  createBlog: (body: BlogInput) => send<AdminBlogPost>("POST", "/blogs", body),
  importBlogs: (posts: (Omit<BlogInput, "status" | "scheduledAt" | "publishedAt"> & { publishedAt: string })[]) =>
    send<{ imported: number; skipped: number; importedSlugs: string[] }>("POST", "/blogs/import", { posts }),
  updateBlog: (id: string, body: Partial<BlogInput>) => send<AdminBlogPost>("PATCH", `/blogs/${encodeURIComponent(id)}`, body),
  duplicateBlog: (id: string) => send<AdminBlogPost>("POST", `/blogs/${encodeURIComponent(id)}/duplicate`),
  deleteBlog: (id: string) => send<{ deleted: boolean }>("DELETE", `/blogs/${encodeURIComponent(id)}`),

  // Templates
  templates: () => get<AdminTemplateEntry[]>("/templates"),
  createTemplate: (body: {
    slug: string;
    name: string;
    category: string;
    description?: string;
    thumbnail?: string | null;
    config?: TemplateEntryConfig;
    isPublished?: boolean;
    sortOrder?: number;
  }) => send<AdminTemplateEntry>("POST", "/templates", body),
  updateTemplate: (id: string, body: Partial<Omit<AdminTemplateEntry, "id" | "slug" | "createdAt" | "updatedAt">>) =>
    send<AdminTemplateEntry>("PATCH", `/templates/${encodeURIComponent(id)}`, body),
  reorderTemplates: (order: string[]) => send<AdminTemplateEntry[]>("PUT", "/templates/order", { order }),
  deleteTemplate: (id: string) => send<{ deleted: boolean }>("DELETE", `/templates/${encodeURIComponent(id)}`),

  // Pages
  pages: (params?: Query) => get<AdminPage[]>("/pages", params),
  page: (id: string) => get<AdminPage>(`/pages/${encodeURIComponent(id)}`),
  createPage: (body: { slug: string; title: string; metaTitle?: string | null; metaDescription?: string | null; sections?: PageSection[]; isPublished?: boolean }) =>
    send<AdminPage>("POST", "/pages", body),
  updatePage: (id: string, body: Partial<Pick<AdminPage, "slug" | "title" | "metaTitle" | "metaDescription" | "sections" | "isPublished">>) =>
    send<AdminPage>("PATCH", `/pages/${encodeURIComponent(id)}`, body),
  deletePage: (id: string) => send<{ deleted: boolean }>("DELETE", `/pages/${encodeURIComponent(id)}`),

  // Uploads
  presignUpload: (body: { kind: "blog" | "template" | "page"; contentType: string; size: number }) =>
    send<{ uploadUrl: string; publicUrl: string; key: string }>("POST", "/uploads/presign", body),

  // Logs & activity
  logs: (params: Query) => get<Paged<AuditLogEntry> & { actors: string[] }>("/logs", params),
  activity: (params: Query) => get<Paged<PlatformActivity>>("/activity", params),

  // Notifications
  notifications: (params?: Query) => get<NotificationsResponse>("/notifications", params),
  markRead: (body: { ids?: string[]; all?: boolean }) => send<{ ok: true }>("POST", "/notifications/read", body),

  // Notifications sent to users (dashboard bell)
  userNotifications: (params?: Query) => get<Paged<SentUserNotification>>("/user-notifications", params),
  userNotificationAudience: () => get<{ all: number; pro: number; free: number }>("/user-notifications/audience"),
  sendUserNotification: (body: SendUserNotificationInput) => send<SentUserNotification>("POST", "/user-notifications", body),
  deleteUserNotification: (id: string) => send<{ deleted: boolean }>("DELETE", `/user-notifications/${encodeURIComponent(id)}`),

  // Inbox
  inbox: (params: Query) =>
    get<Paged<ContactSubmission> & { counts: { all: number; new: number; in_progress: number; resolved: number } }>("/inbox", params),
  updateInbox: (id: string, status: ContactSubmission["status"]) => send<ContactSubmission>("PATCH", `/inbox/${encodeURIComponent(id)}`, { status }),
  deleteInbox: (id: string) => send<{ deleted: boolean }>("DELETE", `/inbox/${encodeURIComponent(id)}`),

  // Settings
  settings: () => get<SystemSetting[]>("/settings"),
  updateSetting: (key: string, value: unknown) => send<{ key: string; value: unknown }>("PUT", `/settings/${encodeURIComponent(key)}`, { value }),
  resetSetting: (key: string) => send<{ key: string; value: unknown }>("DELETE", `/settings/${encodeURIComponent(key)}`),

  // Admin members
  admins: () => get<AdminMember[]>("/admins"),
  upsertAdmin: (email: string, role: "admin" | "editor") => send<AdminMember[]>("POST", "/admins", { email, role }),
  removeAdmin: (email: string) => send<AdminMember[]>("DELETE", `/admins/${encodeURIComponent(email)}`),
};

/** Upload an image for CMS content via a presigned S3 URL. Returns its public URL. */
export async function uploadAdminImage(file: File, kind: "blog" | "template" | "page"): Promise<string> {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) throw new Error("Please choose a JPEG, PNG or WebP image.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be 5MB or smaller.");
  const { uploadUrl, publicUrl } = await adminApi.presignUpload({ kind, contentType: file.type, size: file.size });
  let res: Response;
  try {
    res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  } catch {
    // A network-level failure here is almost always the S3 bucket's CORS rules not
    // allowing this site's origin (the browser reports it only as "Load failed").
    throw new Error(`Couldn't reach image storage from ${window.location.host}. Ask an admin to allow this site in the S3 bucket's CORS settings, or paste an https:// image URL instead.`);
  }
  if (!res.ok) throw new Error(`Image upload failed (HTTP ${res.status}).`);
  return publicUrl;
}
