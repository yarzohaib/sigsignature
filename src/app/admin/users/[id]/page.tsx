"use client";

import { AdminLink as Link, useAdminRouter } from "@/components/admin/AdminRouting";
import { use, useState } from "react";
import { useAdmin } from "@/components/admin/AdminContext";
import { describeAudit } from "@/components/admin/describeAudit";
import { IconCrown, IconEdit, IconLogout, IconMail, IconShield, IconTrash } from "@/components/admin/icons";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DefinitionList,
  ErrorState,
  Field,
  Modal,
  PageHeader,
  SelectInput,
  Skeleton,
  Table,
  Td,
  TextInput,
  Th,
} from "@/components/admin/ui";
import { adminApi, errorMessage } from "@/lib/admin/api";
import { formatDate, formatDateTime, fullName, timeAgo, titleCase, useAdminData } from "@/lib/admin/format";
import type { AdminUserDetail, UserAction } from "@/lib/admin/types";
import { showToast } from "@/lib/toast";

const ACTION_COPY: Record<Exclude<UserAction, "grant-pro">, { title: string; body: string; confirm: string; tone: "danger" | "primary"; done: string }> = {
  suspend: {
    title: "Suspend this account?",
    body: "The user is signed out of every device immediately and can't sign in until reactivated. Their data is kept.",
    confirm: "Suspend account",
    tone: "danger",
    done: "Account suspended",
  },
  activate: { title: "Reactivate this account?", body: "The user will be able to sign in again.", confirm: "Reactivate", tone: "primary", done: "Account reactivated" },
  "verify-email": {
    title: "Mark email as verified?",
    body: "Use this when you've confirmed the user owns this address (for example, through support).",
    confirm: "Mark verified",
    tone: "primary",
    done: "Email marked as verified",
  },
  "revoke-pro": { title: "Remove Pro access?", body: "The account returns to the Free plan and its limits immediately.", confirm: "Remove Pro", tone: "danger", done: "Pro access removed" },
  "revoke-sessions": {
    title: "Sign out of all devices?",
    body: "Every active session for this user is revoked. They'll need to sign in again.",
    confirm: "Sign out everywhere",
    tone: "danger",
    done: "All sessions revoked",
  },
};

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useAdminRouter();
  const { me, can } = useAdmin();
  const { data: user, setData, error, loading, reload } = useAdminData(() => adminApi.user(id), [id]);
  const [pending, setPending] = useState<UserAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const canManage = can("users.manage");
  const isSelf = user?.id === me.id;

  async function runAction(action: UserAction, days?: number) {
    setBusy(true);
    try {
      const updated = await adminApi.userAction(id, action, days);
      setData(updated);
      showToast({ type: "success", message: action === "grant-pro" ? `Granted ${days} days of Pro` : ACTION_COPY[action as Exclude<UserAction, "grant-pro">].done });
      setPending(null);
      setProOpen(false);
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  async function deleteUser() {
    setBusy(true);
    try {
      await adminApi.deleteUser(id);
      showToast({ type: "success", message: "Account permanently deleted" });
      router.replace("/admin/users");
    } catch (err) {
      showToast({ type: "error", message: errorMessage(err) });
      setBusy(false);
    }
  }

  if (error && !user) {
    return (
      <>
        <PageHeader title="User" back={{ href: "/admin/users", label: "All users" }} />
        <Card>
          <ErrorState message={error} onRetry={reload} />
        </Card>
      </>
    );
  }

  if (loading && !user) {
    return (
      <>
        <PageHeader title="Loading user…" back={{ href: "/admin/users", label: "All users" }} />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        </div>
      </>
    );
  }
  if (!user) return null;

  const copy = pending && pending !== "grant-pro" ? ACTION_COPY[pending] : null;

  return (
    <>
      <PageHeader
        title={fullName(user)}
        description={user.email}
        back={{ href: "/admin/users", label: "All users" }}
        actions={
          canManage && (
            <Button variant="secondary" icon={<IconEdit size={16} />} onClick={() => setEditing(true)}>
              Edit profile
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="flex flex-col gap-6">
          <Card>
            <div className="flex items-center gap-4">
              <Avatar user={user} src={user.avatarUrl} size={56} />
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-semibold text-[#101B30]">{fullName(user)}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {user.isActive ? <Badge tone="green" dot>Active</Badge> : <Badge tone="red" dot>Suspended</Badge>}
                  {user.plan === "pro" ? <Badge tone="brand">Pro</Badge> : <Badge>Free</Badge>}
                  {user.isVerified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Unverified</Badge>}
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-[#EEF1F6] pt-5">
              <DefinitionList
                items={[
                  { label: "Company", value: user.companyName || "—" },
                  { label: "Joined", value: formatDate(user.createdAt) },
                  { label: "Last active", value: timeAgo(user.lastActiveAt) },
                  { label: "Sign-in methods", value: user.loginMethods.length ? user.loginMethods.map(titleCase).join(", ") : "—" },
                  { label: "Pro until", value: user.plan === "pro" ? formatDate(user.proTrialUntil) : "—" },
                  { label: "Referrals", value: `${user.referralCount} · code ${user.referralCode || "—"}` },
                ]}
              />
            </div>
          </Card>

          {canManage && (
            <Card title="Account actions" description={isSelf ? "Some actions aren't available on your own account." : undefined}>
              <div className="flex flex-col gap-2">
                {user.isActive ? (
                  <ActionRow icon={<IconShield size={16} />} label="Suspend account" hint="Block sign-in and end all sessions" onClick={() => setPending("suspend")} disabled={isSelf} danger />
                ) : (
                  <ActionRow icon={<IconShield size={16} />} label="Reactivate account" hint="Allow the user to sign in again" onClick={() => setPending("activate")} />
                )}
                {!user.isVerified && <ActionRow icon={<IconMail size={16} />} label="Mark email verified" hint="Skip the verification email" onClick={() => setPending("verify-email")} />}
                <ActionRow icon={<IconCrown size={16} />} label={user.plan === "pro" ? "Extend Pro access" : "Grant Pro access"} hint="Give Pro for a number of days" onClick={() => setProOpen(true)} />
                {user.plan === "pro" && <ActionRow icon={<IconCrown size={16} />} label="Remove Pro access" hint="Return to the Free plan now" onClick={() => setPending("revoke-pro")} danger />}
                <ActionRow
                  icon={<IconLogout size={16} />}
                  label="Sign out of all devices"
                  hint={`${user.activeSessionCount} active session${user.activeSessionCount === 1 ? "" : "s"}`}
                  onClick={() => setPending("revoke-sessions")}
                  disabled={user.activeSessionCount === 0}
                />
                <ActionRow icon={<IconTrash size={16} />} label="Delete account" hint="Permanently remove the user and all data" onClick={() => setDeleteOpen(true)} disabled={isSelf} danger />
              </div>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-6 xl:col-span-2">
          <Card title={`Signatures (${user.signatureCount})`} padded={false}>
            {user.signatures.length === 0 ? (
              <p className="p-6 text-center font-body text-xs text-[#94A3B8]">This user hasn&apos;t saved a signature yet.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Template</Th>
                    <Th>Updated</Th>
                  </tr>
                </thead>
                <tbody>
                  {user.signatures.map((s) => (
                    <tr key={s.id}>
                      <Td className="font-semibold text-[#101B30]">{s.name}</Td>
                      <Td>
                        <Badge tone="slate">{s.templateId}</Badge>
                      </Td>
                      <Td className="text-xs text-[#64748B]">{formatDateTime(s.updatedAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Team">
              {user.team ? (
                <DefinitionList
                  items={[
                    { label: "Name", value: can("teams.manage") ? <Link href={`/admin/teams?team=${user.team.id}`} className="text-[#245FD4] hover:underline">{user.team.name}</Link> : user.team.name },
                    { label: "Members", value: `${user.team.memberCount} / ${user.team.memberLimit || "∞"}` },
                    { label: "Type", value: titleCase(user.team.kind) },
                    { label: "Created", value: formatDate(user.team.createdAt) },
                  ]}
                />
              ) : (
                <p className="font-body text-xs text-[#94A3B8]">No team created.</p>
              )}
            </Card>
            <Card title="Connected mailboxes">
              {user.connections.length === 0 && !user.workspace ? (
                <p className="font-body text-xs text-[#94A3B8]">No integrations connected.</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {user.connections.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-body text-sm font-semibold text-[#101B30]">{c.provider === "gmail" ? "Gmail" : c.provider === "zoho" ? "Zoho Mail" : titleCase(c.provider)}</span>
                        <span className="block truncate font-body text-xs text-[#64748B]">{c.accountEmail}</span>
                      </span>
                      <span className="font-body text-[11px] text-[#94A3B8]">pushed {timeAgo(c.lastPushedAt)}</span>
                    </li>
                  ))}
                  {user.workspace && (
                    <li className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-body text-sm font-semibold text-[#101B30]">Google Workspace</span>
                        <span className="block truncate font-body text-xs text-[#64748B]">{user.workspace.domain}</span>
                      </span>
                      {user.workspace.dnsVerifiedAt ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Pending DNS</Badge>}
                    </li>
                  )}
                </ul>
              )}
            </Card>
          </div>

          <Card title="Recent sessions" padded={false}>
            {user.sessions.length === 0 ? (
              <p className="p-6 text-center font-body text-xs text-[#94A3B8]">No sessions recorded.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Device</Th>
                    <Th>IP</Th>
                    <Th>Started</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {user.sessions.map((s) => (
                    <tr key={s.id}>
                      <Td className="max-w-[260px] truncate" >{s.deviceName || s.userAgent || "Unknown device"}</Td>
                      <Td className="font-mono text-xs">{s.ipAddress || "—"}</Td>
                      <Td className="text-xs text-[#64748B]">{formatDateTime(s.createdAt)}</Td>
                      <Td>{s.isActive ? <Badge tone="green">Active</Badge> : s.revokedAt ? <Badge>Ended</Badge> : <Badge>Expired</Badge>}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card title="Admin history" description="Actions taken on this account from the Admin Panel">
            {user.history.length === 0 ? (
              <p className="font-body text-xs text-[#94A3B8]">No admin actions yet.</p>
            ) : (
              <ol className="relative ml-2 border-l border-[#E4E9F2]">
                {user.history.map((h) => (
                  <li key={h.id} className="mb-4 ml-4 last:mb-0">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[#245FD4] ring-4 ring-white" aria-hidden="true" />
                    <p className="font-body text-sm text-[#101B30]">{describeAudit(h)}</p>
                    <p className="font-body text-[11px] text-[#94A3B8]">
                      {h.actorEmail} · {formatDateTime(h.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      {copy && pending && (
        <ConfirmDialog
          open
          onClose={() => setPending(null)}
          onConfirm={() => runAction(pending)}
          title={copy.title}
          description={copy.body}
          confirmLabel={copy.confirm}
          tone={copy.tone}
          loading={busy}
        />
      )}

      <GrantProModal open={proOpen} onClose={() => setProOpen(false)} onSubmit={(days) => runAction("grant-pro", days)} loading={busy} user={user} />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteUser}
        title="Delete this account permanently?"
        description={`This removes ${user.email}, their ${user.signatureCount} signature(s), team, sessions and integrations. It cannot be undone.`}
        confirmLabel="Delete forever"
        requireText="DELETE"
        loading={busy}
      />

      <EditProfileModal open={editing} onClose={() => setEditing(false)} user={user} onSaved={(u) => setData(u)} />
    </>
  );
}

function ActionRow({ icon, label, hint, onClick, disabled, danger }: { icon: React.ReactNode; label: string; hint: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center gap-3 rounded-xl border border-[#EEF1F6] px-3.5 py-3 text-left transition hover:border-[#245FD4]/40 hover:bg-[#F5F9FF] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
    >
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${danger ? "bg-[#FEF3F2] text-[#B42318]" : "bg-[#EEF3FC] text-[#245FD4]"}`}>{icon}</span>
      <span className="min-w-0">
        <span className={`block font-body text-sm font-semibold ${danger ? "text-[#B42318]" : "text-[#101B30]"}`}>{label}</span>
        <span className="block font-body text-xs text-[#64748B]">{hint}</span>
      </span>
    </button>
  );
}

function GrantProModal({ open, onClose, onSubmit, loading, user }: { open: boolean; onClose: () => void; onSubmit: (days: number) => void; loading: boolean; user: AdminUserDetail }) {
  const [days, setDays] = useState("30");
  const [custom, setCustom] = useState("");
  const value = days === "custom" ? Number(custom) : Number(days);
  const invalid = !Number.isInteger(value) || value < 1 || value > 3650;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user.plan === "pro" ? "Extend Pro access" : "Grant Pro access"}
      description={user.plan === "pro" ? `Days are added to the current end date (${formatDate(user.proTrialUntil)}).` : "Pro starts immediately."}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => onSubmit(value)} disabled={invalid} loading={loading}>
            Grant {invalid ? "" : `${value} days`}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Duration" htmlFor="pro-days">
          <SelectInput id="pro-days" value={days} onChange={(e) => setDays(e.target.value)}>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="365">1 year</option>
            <option value="custom">Custom…</option>
          </SelectInput>
        </Field>
        {days === "custom" && (
          <Field label="Number of days" htmlFor="pro-custom" error={custom && invalid ? "Enter a whole number between 1 and 3650" : null}>
            <TextInput id="pro-custom" type="number" min={1} max={3650} value={custom} onChange={(e) => setCustom(e.target.value)} invalid={Boolean(custom) && invalid} />
          </Field>
        )}
      </div>
    </Modal>
  );
}

function EditProfileModal({ open, onClose, user, onSaved }: { open: boolean; onClose: () => void; user: AdminUserDetail; onSaved: (u: AdminUserDetail) => void }) {
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName || "");
  const [companyName, setCompanyName] = useState(user.companyName || "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const firstInvalid = firstName.trim().length === 0 || firstName.trim().length > 60;

  async function save() {
    if (firstInvalid) return;
    setSaving(true);
    setErr(null);
    try {
      const updated = await adminApi.updateUser(user.id, { firstName: firstName.trim(), lastName: lastName.trim() || null, companyName: companyName.trim() || null });
      onSaved(updated);
      showToast({ type: "success", message: "Profile updated" });
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit profile"
      description="The email address can only be changed by the user."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={firstInvalid}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="u-first" required error={firstInvalid ? "First name is required (max 60 characters)" : null}>
          <TextInput id="u-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={60} invalid={firstInvalid} />
        </Field>
        <Field label="Last name" htmlFor="u-last">
          <TextInput id="u-last" value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Company" htmlFor="u-company">
            <TextInput id="u-company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} maxLength={120} />
          </Field>
        </div>
        {err && <p className="font-body text-sm text-[#DC2626] sm:col-span-2" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}
