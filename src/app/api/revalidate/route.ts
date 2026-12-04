import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { CMS_TAGS } from "@/lib/cms";

export const runtime = "nodejs";

const ALLOWED_TAGS = new Set<string>(Object.values(CMS_TAGS));

function apiBase(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "https://api.sigsignature.com";
  return (/^https?:\/\//i.test(raw) ? raw : `http://${raw}`).replace(/\/$/, "");
}

/**
 * Called by the Admin Panel after content changes so the public website shows them on
 * the next visit. Only an authenticated admin (verified against the backend) may call it.
 *
 * Body: { tags: string[], paths?: string[] }
 */
export async function POST(request: NextRequest) {
  const auth = request.headers.get("authorization") || "";
  const cookie = request.headers.get("cookie") || "";
  if (!auth && !cookie) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  // Verify the caller is an admin by asking the backend (it owns the RBAC rules).
  try {
    const check = await fetch(`${apiBase()}/api/v1/admin/me`, {
      headers: { Accept: "application/json", ...(auth ? { Authorization: auth } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!check.ok) {
      return NextResponse.json({ success: false, message: "Admin access required" }, { status: check.status === 401 ? 401 : 403 });
    }
  } catch {
    return NextResponse.json({ success: false, message: "Could not verify admin session" }, { status: 502 });
  }

  const body = (await request.json().catch(() => null)) as { tags?: unknown; paths?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body!.tags.filter((t): t is string => typeof t === "string" && ALLOWED_TAGS.has(t)) : [];
  const paths = Array.isArray(body?.paths)
    ? body!.paths.filter((p): p is string => typeof p === "string" && /^\/[a-z0-9\-/]*$/i.test(p) && p.length < 200).slice(0, 20)
    : [];

  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  for (const path of paths) revalidatePath(path);

  return NextResponse.json({ success: true, data: { tags, paths } });
}
