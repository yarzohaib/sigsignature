"use client";

import { useMemo, useState } from "react";
import { ROLE_LABELS, useAdmin } from "@/components/admin/AdminContext";
import { IconArrowDown, IconArrowUp, IconPlus, IconShield, IconTrash } from "@/components/admin/icons";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  cx,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  LoadingRows,
  PageHeader,
  Segmented,
  SelectInput,
  Skeleton,
  Table,
  Td,
  TextInput,
  Th,
  Toggle,
} from "@/components/admin/ui";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { formatDate, formatDateTime, fullName, useAdminData } from "@/lib/admin/format";
import { useQueryState } from "@/lib/admin/useQueryState";
import type { AdminMember, SystemSetting } from "@/lib/admin/types";
import type { CmsTag, SiteAnnouncement } from "@/lib/cms";
import { showToast } from "@/lib/toast";

const NUMBER_BOUNDS: Record<string, { min: number; max: number }> = {
  "limits.signaturesPerUser": { min: 1, max: 100 },
  "limits.teamMembersFree": { min: 1, max: 500 },
};

/** Public caches to refresh when a setting changes. */
const SETTING_TAGS: Record<string, CmsTag[]> = {
  "site.announcement": ["cms-site-config"],
  "auth.signupsEnabled": ["cms-site-config"],
  "blog.categories": ["cms-site-config", "cms-blogs"],
  "template.categories": ["cms-site-config", "cms-templates"],
};

export default function AdminSettingsPage() {
  const { can } = useAdmin();
  const [q, setQ] = useQueryState({ tab: "platform" });
  const showAdmins = can("admins.manage");
  const tab = showAdmins && q.tab === "admins" ? "admins" : "platform";

  return (
    <>
      <PageHeader title="System settings" description="Platform-wide configuration. Every change is validated, applied immediately and recorded in the audit log." />
      {showAdmins && (
        <Segmented
          className="mb-4"
          value={tab}
          onChange={(v) => setQ({ tab: v })}
          options={[
            { value: "platform", label: "Platform" },
            { value: "admins", label: "Admin team" },
          ]}
        />
      )}
      {tab === "platform" ? <PlatformSettings /> : <AdminTeam />}
    </>
  );
}

function PlatformSettings() {
  const { data, setData, error, loading, reload } = useAdminData(() => adminApi.settings(), []);

  const groups = useMemo(() => {
    const map = new Map<string, SystemSetting[]>();
    for (const s of data || []) map.set(s.group, [...(map.get(s.group) || []), s]);
    return Array.from(map.entries());
  }, [data]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    );
  }

  const replace = (key: string, patch: Partial<SystemSetting>) => setData((list) => (list || []).map((s) => (s.key === key ? { ...s, ...patch } : s)));

  return (
    <div className="flex flex-col gap-5">
      {groups.map(([group, settings]) => (
        <Card key={group} title={group} padded={false}>
          <ul className="divide-y divide-[#EEF1F6]">
            {settings.map((s) => (
              <li key={s.key} className="p-5">
                <SettingRow key={JSON.stringify(s.value)} setting={s} onSaved={(value, isDefault) => replace(s.key, { value, isDefault, updatedAt: new Date().toISOString() })} />
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

function SettingRow({ setting, onSaved }: { setting: SystemSetting; onSaved: (value: unknown, isDefault: boolean) => void }) {
  const [value, setValue] = useState<unknown>(setting.value);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);


  const dirty = JSON.stringify(value) !== JSON.stringify(setting.value);
  const clientError = validate(setting, value);

  async function persist(next: unknown) {
    setSaving(true);
    setErr(null);
    try {
      const res = await adminApi.updateSetting(setting.key, next);
      await revalidatePublic(SETTING_TAGS[setting.key] || []);
      onSaved(res.value, JSON.stringify(res.value) === JSON.stringify(setting.defaultValue));
      showToast({ type: "success", message: `${setting.label} updated` });
    } catch (e) {
      setErr(errorMessage(e));
      setValue(setting.value);
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    setSaving(true);
    setErr(null);
    try {
      const res = await adminApi.resetSetting(setting.key);
      await revalidatePublic(SETTING_TAGS[setting.key] || []);
      onSaved(res.value, true);
      setResetOpen(false);
      showToast({ type: "success", message: `${setting.label} reset to default` });
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const meta = (
    <p className="mt-1 font-body text-[11px] text-[#94A3B8]">
      {setting.isDefault ? "Using default" : `Changed ${setting.updatedAt ? formatDateTime(setting.updatedAt) : ""}${setting.updatedBy ? ` by ${setting.updatedBy}` : ""}`}
    </p>
  );

  // Booleans save on toggle.
  if (setting.type === "boolean") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-body text-sm font-semibold text-[#101B30]">{setting.label}</p>
          <p className="font-body text-xs text-[#64748B]">{setting.description}</p>
          {meta}
          {err && <p className="mt-1 font-body text-xs text-[#DC2626]">{err}</p>}
        </div>
        <div className="flex items-center gap-3">
          {!setting.isDefault && (
            <Button variant="ghost" size="sm" onClick={() => setResetOpen(true)} disabled={saving}>
              Reset
            </Button>
          )}
          <Toggle
            checked={Boolean(value)}
            disabled={saving}
            onChange={(v) => {
              setValue(v);
              persist(v);
            }}
            label={value ? "On" : "Off"}
          />
        </div>
        <ResetDialog open={resetOpen} onClose={() => setResetOpen(false)} onConfirm={reset} loading={saving} setting={setting} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="max-w-2xl">
        <p className="font-body text-sm font-semibold text-[#101B30]">{setting.label}</p>
        <p className="font-body text-xs text-[#64748B]">{setting.description}</p>
        {meta}
      </div>
      {setting.type === "number" && (
        <div className="max-w-[200px]">
          <TextInput
            type="number"
            aria-label={setting.label}
            value={String(value ?? "")}
            min={NUMBER_BOUNDS[setting.key]?.min}
            max={NUMBER_BOUNDS[setting.key]?.max}
            onChange={(e) => setValue(e.target.value === "" ? "" : Number(e.target.value))}
            invalid={Boolean(clientError)}
          />
        </div>
      )}
      {setting.type === "announcement" && <AnnouncementEditor value={value as SiteAnnouncement} onChange={setValue} />}
      {setting.type === "list" && <ListEditor value={(value as string[]) || []} onChange={setValue} label={setting.label} />}
      {(clientError || err) && (
        <p className="font-body text-xs text-[#DC2626]" role="alert">
          {clientError || err}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => persist(value)} loading={saving} disabled={!dirty || Boolean(clientError)}>
          Save
        </Button>
        {dirty && (
          <Button size="sm" variant="ghost" onClick={() => setValue(setting.value)} disabled={saving}>
            Discard
          </Button>
        )}
        {!setting.isDefault && !dirty && (
          <Button size="sm" variant="ghost" onClick={() => setResetOpen(true)} disabled={saving}>
            Reset to default
          </Button>
        )}
      </div>
      <ResetDialog open={resetOpen} onClose={() => setResetOpen(false)} onConfirm={reset} loading={saving} setting={setting} />
    </div>
  );
}

function ResetDialog({ open, onClose, onConfirm, loading, setting }: { open: boolean; onClose: () => void; onConfirm: () => void; loading: boolean; setting: SystemSetting }) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      tone="primary"
      title={`Reset “${setting.label}”?`}
      description={`It goes back to the default value: ${describeValue(setting.defaultValue)}.`}
      confirmLabel="Reset"
    />
  );
}

function describeValue(v: unknown): string {
  if (typeof v === "boolean") return v ? "on" : "off";
  if (Array.isArray(v)) return v.join(", ");
  if (v && typeof v === "object") return (v as SiteAnnouncement).enabled ? "enabled" : "disabled";
  return String(v);
}

function validate(setting: SystemSetting, value: unknown): string | null {
  if (setting.type === "number") {
    const b = NUMBER_BOUNDS[setting.key] || { min: 0, max: Infinity };
    if (value === "" || typeof value !== "number" || !Number.isInteger(value)) return "Enter a whole number";
    if (value < b.min || value > b.max) return `Must be between ${b.min} and ${b.max}`;
  }
  if (setting.type === "list") {
    const list = (value as string[]) || [];
    if (list.length === 0) return "Add at least one item";
    if (list.some((i) => !i.trim())) return "Items cannot be empty";
    if (new Set(list.map((i) => i.trim().toLowerCase())).size !== list.length) return "Items must be unique";
  }
  if (setting.type === "announcement") {
    const a = (value as SiteAnnouncement) || ({} as SiteAnnouncement);
    if (a.enabled && !a.message?.trim()) return "Write a message before enabling the banner";
    if ((a.message || "").length > 180) return "Message must be 180 characters or fewer";
    if (a.linkUrl && !(a.linkUrl.startsWith("/") || /^https:\/\/\S+$/i.test(a.linkUrl))) return "Link must start with / or https://";
    if (a.linkUrl && !a.linkLabel?.trim()) return "Add a label for the link";
  }
  return null;
}

const TONES: { value: SiteAnnouncement["tone"]; label: string; className: string }[] = [
  { value: "brand", label: "Brand", className: "bg-cta-gradient text-white" },
  { value: "info", label: "Info", className: "bg-[#EEF3FC] text-[#022977]" },
  { value: "success", label: "Success", className: "bg-[#ECFDF3] text-[#05603A]" },
  { value: "warning", label: "Warning", className: "bg-[#FFF7E6] text-[#7A4D00]" },
];

function AnnouncementEditor({ value, onChange }: { value: SiteAnnouncement; onChange: (v: SiteAnnouncement) => void }) {
  const DEFAULT: SiteAnnouncement = { enabled: false, message: "", linkLabel: "", linkUrl: "", tone: "brand" };
  const v: SiteAnnouncement = { ...DEFAULT, ...((value || {}) as Partial<SiteAnnouncement>) };
  const set = (patch: Partial<SiteAnnouncement>) => onChange({ ...v, ...patch });
  const tone = TONES.find((t) => t.value === v.tone) || TONES[0];
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[#EEF1F6] p-4">
      <Toggle checked={v.enabled} onChange={(enabled) => set({ enabled })} label="Show the banner on the website" />
      <Field label="Message" htmlFor="ann-msg" counter={{ value: v.message.length, max: 180 }}>
        <TextInput id="ann-msg" value={v.message} onChange={(e) => set({ message: e.target.value })} maxLength={180} placeholder="New: push signatures to your whole Google Workspace in one click" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Link label" htmlFor="ann-ll">
          <TextInput id="ann-ll" value={v.linkLabel} onChange={(e) => set({ linkLabel: e.target.value })} maxLength={40} placeholder="Learn more" />
        </Field>
        <Field label="Link URL" htmlFor="ann-lu">
          <TextInput id="ann-lu" value={v.linkUrl} onChange={(e) => set({ linkUrl: e.target.value.trim() })} placeholder="/pricing" />
        </Field>
        <Field label="Style" htmlFor="ann-tone">
          <SelectInput id="ann-tone" value={v.tone} onChange={(e) => set({ tone: e.target.value as SiteAnnouncement["tone"] })}>
            {TONES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectInput>
        </Field>
      </div>
      <div>
        <p className="mb-1.5 font-body text-xs font-semibold text-[#344054]">Preview</p>
        <div className={cx("flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl px-4 py-2.5 text-center font-body text-sm", tone.className, !v.enabled && "opacity-50")}>
          <span>{v.message || "Your announcement"}</span>
          {v.linkLabel && <span className="font-semibold underline underline-offset-2">{v.linkLabel} →</span>}
        </div>
        {!v.enabled && <p className="mt-1 font-body text-[11px] text-[#94A3B8]">Hidden. Turn it on to show it to visitors.</p>}
      </div>
    </div>
  );
}

function ListEditor({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (!t || value.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    onChange([...value, t.slice(0, 60)]);
    setDraft("");
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <ul className="flex flex-col gap-1.5">
        {value.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <TextInput value={item} aria-label={`${label} ${i + 1}`} maxLength={60} onChange={(e) => onChange(value.map((x, k) => (k === i ? e.target.value : x)))} />
            <IconButton label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
              <IconArrowUp size={14} />
            </IconButton>
            <IconButton label="Move down" onClick={() => move(i, 1)} disabled={i === value.length - 1}>
              <IconArrowDown size={14} />
            </IconButton>
            <IconButton label="Remove" onClick={() => onChange(value.filter((_, k) => k !== i))} className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]">
              <IconTrash size={14} />
            </IconButton>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <TextInput
          aria-label={`Add to ${label}`}
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Add an item"
        />
        <Button variant="subtle" icon={<IconPlus size={14} />} onClick={add} disabled={!draft.trim()}>
          Add
        </Button>
      </div>
    </div>
  );
}

// ─── Admin team ───────────────────────────────────────────────────────────────

function AdminTeam() {
  const { me } = useAdmin();
  const { data, setData, error, loading, reload } = useAdminData(() => adminApi.admins(), []);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "editor">("editor");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toRemove, setToRemove] = useState<AdminMember | null>(null);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function add() {
    if (!emailValid) return;
    setAdding(true);
    setAddError(null);
    try {
      const list = await adminApi.upsertAdmin(email.trim().toLowerCase(), role);
      setData(list);
      showToast({ type: "success", message: `${email.trim()} is now ${role === "admin" ? "an admin" : "an editor"}` });
      setEmail("");
    } catch (e) {
      setAddError(errorMessage(e));
    } finally {
      setAdding(false);
    }
  }

  async function changeRole(m: AdminMember, next: "admin" | "editor") {
    setBusy(m.email);
    try {
      setData(await adminApi.upsertAdmin(m.email, next));
      showToast({ type: "success", message: `${m.email} is now ${ROLE_LABELS[next].toLowerCase()}` });
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!toRemove) return;
    setBusy(toRemove.email);
    try {
      setData(await adminApi.removeAdmin(toRemove.email));
      showToast({ type: "success", message: `Removed admin access for ${toRemove.email}` });
      setToRemove(null);
    } catch (e) {
      showToast({ type: "error", message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card title="Invite a team member" description="The person must already have a Sig Signature account. They get access the next time they open /admin.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
          <Field label="Email" htmlFor="adm-email" error={email && !emailValid ? "Enter a valid email address" : addError}>
            <TextInput
              id="adm-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setAddError(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && add()}
              placeholder="teammate@company.com"
              invalid={Boolean((email && !emailValid) || addError)}
            />
          </Field>
          <Field label="Role" htmlFor="adm-role">
            <SelectInput id="adm-role" value={role} onChange={(e) => setRole(e.target.value as "admin" | "editor")}>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </SelectInput>
          </Field>
          <Button icon={<IconPlus size={16} />} onClick={add} loading={adding} disabled={!emailValid}>
            Add
          </Button>
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-2 font-body text-xs text-[#64748B] md:grid-cols-3">
          <li className="rounded-xl bg-[#F8FAFD] p-3">
            <span className="font-semibold text-[#101B30]">Editor</span>: dashboard, blog, pages, templates and notifications.
          </li>
          <li className="rounded-xl bg-[#F8FAFD] p-3">
            <span className="font-semibold text-[#101B30]">Admin</span>: everything editors can do, plus users, signatures, teams, integrations, inbox, logs and settings.
          </li>
          <li className="rounded-xl bg-[#F8FAFD] p-3">
            <span className="font-semibold text-[#101B30]">Super admin</span>: full access, including this page. Set with the ADMIN_EMAILS server variable.
          </li>
        </ul>
      </Card>

      <Card title="People with access" padded={false}>
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <LoadingRows cols={3} />
        ) : !data || data.length === 0 ? (
          <EmptyState icon={<IconShield size={22} />} title="No admins configured" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Person</Th>
                <Th>Role</Th>
                <Th className="hidden md:table-cell">Added</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => {
                const self = m.email === me.email.toLowerCase();
                return (
                  <tr key={m.email}>
                    <Td>
                      <span className="flex items-center gap-3">
                        <Avatar user={m.user || { email: m.email }} src={m.user?.avatarUrl} size={32} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-[#101B30]">
                            {m.user ? fullName(m.user) : m.email}
                            {self && <span className="ml-1.5 text-xs font-normal text-[#64748B]">(you)</span>}
                          </span>
                          <span className="block truncate text-xs text-[#64748B]">{m.email}</span>
                        </span>
                      </span>
                    </Td>
                    <Td>
                      {m.source === "env" ? (
                        <Badge tone="navy">{ROLE_LABELS.superadmin}</Badge>
                      ) : (
                        <SelectInput
                          aria-label={`Role for ${m.email}`}
                          value={m.role}
                          disabled={busy === m.email}
                          onChange={(e) => changeRole(m, e.target.value as "admin" | "editor")}
                          className="!h-8 w-32 !text-xs"
                        >
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </SelectInput>
                      )}
                    </Td>
                    <Td className="hidden text-xs text-[#64748B] md:table-cell">
                      {m.source === "env" ? "Server config" : `${formatDate(m.createdAt)}${m.addedBy ? ` by ${m.addedBy}` : ""}`}
                    </Td>
                    <Td align="right">
                      {m.source === "panel" && (
                        <IconButton label="Remove access" onClick={() => setToRemove(m)} disabled={busy === m.email} className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]">
                          <IconTrash size={16} />
                        </IconButton>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(toRemove)}
        onClose={() => setToRemove(null)}
        onConfirm={remove}
        loading={Boolean(toRemove && busy === toRemove.email)}
        title="Remove admin access?"
        description={toRemove ? `${toRemove.email} will lose access to the Admin Panel. Their Sig Signature account is not affected.` : undefined}
        confirmLabel="Remove access"
      />
    </div>
  );
}
