"use client";

import { useState } from "react";
import { ROLE_LABELS, useAdmin } from "@/components/admin/AdminContext";
import { IconShield } from "@/components/admin/icons";
import { Avatar, Badge, Button, Card, ConfirmDialog, ErrorState, Field, LoadingRows, PageHeader, Segmented, SelectInput, Skeleton, TextInput, Toggle } from "@/components/admin/ui";
import {
  changeAccountPassword,
  fetchAccount,
  fetchUserSessions,
  revokeOtherUserSessions,
  revokeUserSession,
  updateAccountProfile,
  type UserProfile,
} from "@/app/lib/api";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDateTime, timeAgo, titleCase, useAdminData } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminPreferences } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const PERMISSION_LABELS: Record<string, string> = {
  "dashboard.view": "Dashboard",
  "users.view": "View users",
  "users.manage": "Manage users",
  "signatures.manage": "Signatures",
  "teams.manage": "Teams",
  "integrations.manage": "Integrations",
  "content.manage": "Blog, pages & templates",
  "logs.view": "Activity & logs",
  "settings.manage": "System settings",
  "inbox.manage": "Inbox",
  "notifications.view": "Notifications",
  "notifications.send": "Send user notifications",
  "admins.manage": "Admin team",
};

export default function AdminProfilePage() {
  const [q, setQ] = useQueryState({ tab: "profile" });
  const tab = (["profile", "preferences", "security"].includes(q.tab) ? q.tab : "profile") as "profile" | "preferences" | "security";
  return (
    <>
      <PageHeader title="My account" description="Your admin profile, notification preferences and sign-in security." />
      <Segmented
        className="mb-4"
        value={tab}
        onChange={(v) => setQ({ tab: v })}
        options={[
          { value: "profile", label: "Profile" },
          { value: "preferences", label: "Preferences" },
          { value: "security", label: "Security" },
        ]}
      />
      {tab === "profile" && <ProfileTab />}
      {tab === "preferences" && <PreferencesTab />}
      {tab === "security" && <SecurityTab />}
    </>
  );
}

function ProfileTab() {
  const { data, error, loading, reload } = useAdminData(() => fetchAccount(), []);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card title="Personal details">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : data ? (
          <ProfileForm key={JSON.stringify([data.user.firstName, data.user.lastName, data.user.companyName])} user={data.user} onSaved={reload} />
        ) : null}
      </Card>
      <AccessCard />
    </div>
  );
}

function ProfileForm({ user, onSaved }: { user: UserProfile; onSaved: () => void }) {
  const { me, updateMe } = useAdmin();
  const [firstName, setFirstName] = useState(user.firstName || "");
  const [lastName, setLastName] = useState(user.lastName || "");
  const [companyName, setCompanyName] = useState(user.companyName || "");
  const [saving, setSaving] = useState(false);

  const firstError = firstName.trim().length < 1 ? "First name is required" : firstName.length > 50 ? "Max 50 characters" : null;
  const dirty = firstName !== (user.firstName || "") || lastName !== (user.lastName || "") || companyName !== (user.companyName || "");

  async function save() {
    if (firstError) return;
    setSaving(true);
    try {
      const updated = await updateAccountProfile({ firstName: firstName.trim(), lastName: lastName.trim() || null, companyName: companyName.trim() || null });
      updateMe({ firstName: updated.firstName, lastName: updated.lastName ?? null });
      showToast({ type: "success", message: "Profile updated" });
      onSaved();
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  }

  return (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <Avatar user={me} src={me.avatarUrl} size={56} />
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-semibold text-[#101B30]">{[me.firstName, me.lastName].filter(Boolean).join(" ")}</p>
                <p className="truncate font-body text-sm text-[#64748B]">{me.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="First name" htmlFor="pf-first" required error={firstError}>
                <TextInput id="pf-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={50} invalid={Boolean(firstError)} />
              </Field>
              <Field label="Last name" htmlFor="pf-last">
                <TextInput id="pf-last" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={50} />
              </Field>
              <Field label="Company" htmlFor="pf-company">
                <TextInput id="pf-company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} maxLength={100} />
              </Field>
              <Field label="Email" htmlFor="pf-email" hint="Your email identifies your admin access and can't be changed here.">
                <TextInput id="pf-email" value={me.email} disabled />
              </Field>
            </div>
            <div>
              <Button onClick={save} loading={saving} disabled={!dirty || Boolean(firstError)}>
                Save profile
              </Button>
            </div>
          </div>
  );
}

function AccessCard() {
  const { me } = useAdmin();
  return (
      <Card title="Admin access">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <IconShield size={18} className="text-[#245FD4]" />
            <Badge tone={me.role === "superadmin" ? "navy" : me.role === "admin" ? "brand" : "violet"}>{ROLE_LABELS[me.role]}</Badge>
          </div>
          <p className="font-body text-xs text-[#64748B]">You can access:</p>
          <ul className="flex flex-wrap gap-1.5">
            {me.permissions.map((p) => (
              <li key={p}>
                <Badge tone="slate">{PERMISSION_LABELS[p] || p}</Badge>
              </li>
            ))}
          </ul>
          {me.role !== "superadmin" && <p className="font-body text-[11px] text-[#94A3B8]">Ask a super admin if you need more access.</p>}
        </div>
      </Card>
  );
}

function PreferencesTab() {
  const { me, setPreferences } = useAdmin();
  const [prefs, setPrefs] = useState<AdminPreferences>(me.preferences);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(prefs) !== JSON.stringify(me.preferences);

  async function save() {
    setSaving(true);
    try {
      const saved = await adminApi.updatePreferences(prefs);
      setPreferences(saved);
      setPrefs(saved);
      showToast({ type: "success", message: "Preferences saved" });
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setSaving(false);
    }
  }

  const set = <K extends keyof AdminPreferences>(k: K, v: AdminPreferences[K]) => setPrefs((p) => ({ ...p, [k]: v }));

  return (
    <div className="flex flex-col gap-5">
      <Card title="Notifications" description="Choose which events appear in your notification bell. System health alerts are always shown.">
        <div className="flex flex-col gap-4">
          <Toggle checked={prefs.notifySignups} onChange={(v) => set("notifySignups", v)} label="New sign-ups" description="When someone creates a Sig Signature account." />
          <Toggle checked={prefs.notifyContact} onChange={(v) => set("notifyContact", v)} label="Contact form messages" description="When a visitor sends a message through the website." />
          <Toggle checked={prefs.notifyAccountDeletions} onChange={(v) => set("notifyAccountDeletions", v)} label="Account deletions" description="When a user deletes their account." />
          <Toggle checked={prefs.emailDigest} onChange={(v) => set("emailDigest", v)} label="Weekly email digest" description="A summary of platform activity, sent to your inbox when email delivery is enabled on the server." />
        </div>
      </Card>
      <Card title="Display">
        <Field label="Rows per page" htmlFor="pref-size" hint="Used by every list in the Admin Panel.">
          <SelectInput id="pref-size" value={String(prefs.defaultListSize)} onChange={(e) => set("defaultListSize", Number(e.target.value) as AdminPreferences["defaultListSize"])} className="max-w-[160px]">
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </SelectInput>
        </Field>
      </Card>
      <div className="flex gap-2">
        <Button onClick={save} loading={saving} disabled={!dirty}>
          Save preferences
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setPrefs(me.preferences)} disabled={saving}>
            Discard
          </Button>
        )}
      </div>
    </div>
  );
}

const PASSWORD_RULES: { test: (p: string) => boolean; label: string }[] = [
  { test: (p) => p.length >= 8, label: "At least 8 characters" },
  { test: (p) => /[A-Z]/.test(p), label: "An uppercase letter" },
  { test: (p) => /[a-z]/.test(p), label: "A lowercase letter" },
  { test: (p) => /[0-9]/.test(p), label: "A number" },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: "A special character" },
];

function SecurityTab() {
  const account = useAdminData(() => fetchAccount(), []);
  const sessions = useAdminData(() => fetchUserSessions(), []);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [revokeAllOpen, setRevokeAllOpen] = useState(false);

  const rulesOk = PASSWORD_RULES.every((r) => r.test(next));
  const mismatch = confirm.length > 0 && confirm !== next;
  const canSubmit = current.length > 0 && rulesOk && confirm === next && current !== next;

  async function changePassword() {
    if (!canSubmit) return;
    setSaving(true);
    setPwError(null);
    try {
      await changeAccountPassword({ currentPassword: current, newPassword: next });
      setCurrent("");
      setNext("");
      setConfirm("");
      showToast({ type: "success", message: "Password changed. Other devices were signed out." });
      sessions.reload();
    } catch (e) {
      setPwError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function revoke(id: string) {
    setBusy(id);
    try {
      await revokeUserSession(id);
      sessions.setData((list) => (list || []).filter((s) => s.id !== id));
      showToast({ type: "success", message: "Device signed out" });
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  async function revokeOthers() {
    setBusy("all");
    try {
      const { count } = await revokeOtherUserSessions();
      showToast({ type: "success", message: count ? `Signed out ${count} other device${count === 1 ? "" : "s"}` : "Signed out all other devices" });
      setRevokeAllOpen(false);
      sessions.reload();
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  const others = (sessions.data || []).filter((s) => !s.isCurrent);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card title="Password">
        {account.loading && !account.data ? (
          <Skeleton className="h-40" />
        ) : account.data && !account.data.hasPassword ? (
          <p className="font-body text-sm text-[#64748B]">
            You sign in with {account.data.providers.map((p) => titleCase(p)).join(" or ") || "a social provider"}, so there&apos;s no password to change. Manage security in that provider&apos;s account settings.
          </p>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              changePassword();
            }}
          >
            <Field label="Current password" htmlFor="pw-current">
              <TextInput id="pw-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
            </Field>
            <Field label="New password" htmlFor="pw-new">
              <TextInput id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
            </Field>
            {next && (
              <ul className="grid grid-cols-1 gap-1 font-body text-xs sm:grid-cols-2">
                {PASSWORD_RULES.map((r) => (
                  <li key={r.label} className={r.test(next) ? "text-[#05603A]" : "text-[#64748B]"}>
                    {r.test(next) ? "✓" : "○"} {r.label}
                  </li>
                ))}
              </ul>
            )}
            <Field label="Confirm new password" htmlFor="pw-confirm" error={mismatch ? "Passwords don't match" : current && next && current === next ? "New password must be different" : null}>
              <TextInput id="pw-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} invalid={mismatch} />
            </Field>
            {pwError && (
              <p className="font-body text-sm text-[#DC2626]" role="alert">
                {pwError}
              </p>
            )}
            <div>
              <Button type="submit" loading={saving} disabled={!canSubmit}>
                Change password
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Card
        title="Signed-in devices"
        description="Sign out of devices you don't recognise."
        actions={
          others.length > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setRevokeAllOpen(true)}>
              Sign out others
            </Button>
          )
        }
        padded={false}
      >
        {sessions.error ? (
          <ErrorState message={sessions.error} onRetry={sessions.reload} />
        ) : sessions.loading && !sessions.data ? (
          <LoadingRows rows={3} cols={2} />
        ) : (
          <ul className="divide-y divide-[#EEF1F6]">
            {(sessions.data || []).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate font-body text-sm font-medium text-[#101B30]">
                    {s.deviceName || s.device || "Unknown device"}
                    {s.isCurrent && (
                      <Badge tone="green" className="ml-2">
                        This device
                      </Badge>
                    )}
                  </p>
                  <p className="truncate font-body text-xs text-[#64748B]" title={formatDateTime(s.lastUsedAt)}>
                    {s.ipAddress ? `${s.ipAddress} · ` : ""}Active {timeAgo(s.lastUsedAt)}
                  </p>
                </div>
                {!s.isCurrent && (
                  <Button variant="ghost" size="sm" onClick={() => revoke(s.id)} loading={busy === s.id}>
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={revokeAllOpen}
        onClose={() => setRevokeAllOpen(false)}
        onConfirm={revokeOthers}
        loading={busy === "all"}
        tone="primary"
        title="Sign out all other devices?"
        description="You'll stay signed in on this device only."
        confirmLabel="Sign out others"
      />
    </div>
  );
}
