import type { AuditLogEntry, PlatformActivity } from "@/lib/admin/types";

function m(entry: AuditLogEntry, key: string): string | undefined {
  const v = entry.metadata?.[key];
  return v === undefined || v === null ? undefined : String(v);
}

/** Human-readable sentence for an audit log entry. */
export function describeAudit(e: AuditLogEntry): string {
  const title = m(e, "title");
  const slug = m(e, "slug");
  const email = m(e, "email");
  const name = m(e, "name");
  const label = title || name || slug || email || e.targetId || "";
  const q = label ? `“${label}”` : "";
  switch (e.action) {
    case "blog.create": return `Created blog post ${q}`;
    case "blog.update": return `Edited blog post ${q}`;
    case "blog.publish": return `Published blog post ${q}`;
    case "blog.unpublish": return `Unpublished blog post ${q}`;
    case "blog.schedule": return `Scheduled blog post ${q}`;
    case "blog.delete": return `Deleted blog post ${q}`;
    case "template.create": return `Added template ${q}`;
    case "template.update": return `Updated template ${q}`;
    case "template.publish": return `Published template ${q}`;
    case "template.unpublish": return `Hid template ${q}`;
    case "template.delete": return `Removed template entry ${q}`;
    case "template.reorder": return "Reordered the template gallery";
    case "page.create": return `Created page ${q}`;
    case "page.update": return `Edited page ${q}`;
    case "page.publish": return `Published page ${q}`;
    case "page.unpublish": return `Unpublished page ${q}`;
    case "page.delete": return `Deleted page ${q}`;
    case "user.update": return `Edited profile of ${email || "a user"}`;
    case "user.suspend": return `Suspended ${email || "a user"}`;
    case "user.activate": return `Reactivated ${email || "a user"}`;
    case "user.verify-email": return `Verified the email of ${email || "a user"}`;
    case "user.grant-pro": return `Granted ${m(e, "days") || ""} days of Pro to ${email || "a user"}`.replace("  ", " ");
    case "user.revoke-pro": return `Removed Pro from ${email || "a user"}`;
    case "user.revoke-sessions": return `Signed ${email || "a user"} out of all devices`;
    case "user.delete": return `Deleted the account ${email || ""}`.trim();
    case "signature.delete": return `Deleted signature ${q}`;
    case "team.update": return `Changed a team's member limit to ${m(e, "memberLimit")}`;
    case "team.delete": return `Deleted team ${q}`;
    case "integration.disconnect": return `Disconnected ${m(e, "provider") || "an"} integration ${m(e, "accountEmail") || ""}`.trim();
    case "setting.update": return `Changed setting ${e.targetId}`;
    case "setting.reset": return `Reset setting ${e.targetId} to its default`;
    case "admin.grant": return `Gave ${e.targetId} the ${m(e, "role")} role`;
    case "admin.revoke": return `Removed admin access from ${e.targetId}`;
    case "notification.send": {
      const aud = m(e, "audience");
      const who = aud === "user" ? m(e, "email") || "one user" : aud === "pro" ? "Pro users" : aud === "free" ? "Free users" : "all users";
      return `Sent notification ${q} to ${who}`;
    }
    case "notification.delete": return `Withdrew notification ${q}`;
    case "inbox.update": return `Marked a contact message as ${String(m(e, "status") || "").replace("_", " ")}`;
    case "inbox.delete": return `Deleted a contact message from ${email || "a visitor"}`;
    default: return e.action;
  }
}

export const AUDIT_ACTION_GROUPS: { value: string; label: string }[] = [
  { value: "", label: "All actions" },
  { value: "user", label: "Users" },
  { value: "blog", label: "Blog" },
  { value: "template", label: "Templates" },
  { value: "page", label: "Pages" },
  { value: "signature", label: "Signatures" },
  { value: "team", label: "Teams" },
  { value: "integration", label: "Integrations" },
  { value: "setting", label: "Settings" },
  { value: "admin", label: "Admin roles" },
  { value: "inbox", label: "Inbox" },
  { value: "notification", label: "User notifications" },
];

export function describeActivity(a: PlatformActivity): string {
  switch (a.type) {
    case "user.signup": return `New account: ${a.detail?.trim() || a.userEmail}`;
    case "signature.create": return `Created signature “${a.detail}”`;
    case "team.create": return `Created team “${a.detail}”`;
    case "integration.connect": return `Connected ${a.detail}`;
    case "contact.submit": return `Sent a contact message (${a.detail})`;
    default: return a.type;
  }
}
