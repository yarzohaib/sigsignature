"use client";

import { useState } from "react";
import { adminApi, errorMessage, revalidatePublic } from "@/lib/admin/api";
import { showToast } from "@/lib/toast";
import type { CmsTag } from "@/lib/cms";
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from "./icons";
import { Button, Field, IconButton, Modal, TextInput } from "./ui";

/**
 * Edits an ordered list of category names stored as a system setting
 * ("blog.categories" or "template.categories").
 */
export default function CategoryManager({
  open,
  onClose,
  settingKey,
  title,
  description,
  initial,
  usage,
  onSaved,
  tag,
}: {
  open: boolean;
  onClose: () => void;
  settingKey: "blog.categories" | "template.categories";
  title: string;
  description: string;
  initial: string[];
  usage?: Record<string, number>;
  onSaved: (list: string[]) => void;
  tag: CmsTag;
}) {
  const [items, setItems] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setItems(initial);
      setDraft("");
      setErr(null);
    }
  }

  const draftTrim = draft.trim();
  const duplicate = items.some((i) => i.toLowerCase() === draftTrim.toLowerCase());

  function add() {
    if (!draftTrim || duplicate || draftTrim.length > 60) return;
    setItems((l) => [...l, draftTrim]);
    setDraft("");
  }

  function move(i: number, dir: -1 | 1) {
    setItems((l) => {
      const next = [...l];
      const j = i + dir;
      if (j < 0 || j >= next.length) return l;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function rename(i: number, value: string) {
    setItems((l) => l.map((v, k) => (k === i ? value : v)));
  }

  async function save() {
    const cleaned = items.map((i) => i.trim());
    if (cleaned.some((c) => !c)) return setErr("Category names cannot be empty.");
    if (new Set(cleaned.map((c) => c.toLowerCase())).size !== cleaned.length) return setErr("Category names must be unique.");
    if (cleaned.length === 0) return setErr("Keep at least one category.");
    setSaving(true);
    setErr(null);
    try {
      await adminApi.updateSetting(settingKey, cleaned);
      await revalidatePublic([tag, "cms-site-config"]);
      onSaved(cleaned);
      showToast({ type: "success", message: "Categories saved" });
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
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            Save categories
          </Button>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-2">
            <TextInput value={item} onChange={(e) => rename(i, e.target.value)} maxLength={60} aria-label={`Category ${i + 1}`} />
            {usage && <span className="w-16 shrink-0 text-right font-body text-[11px] text-[#94A3B8] tabular-nums">{usage[item] || 0} used</span>}
            <IconButton label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
              <IconArrowUp size={14} />
            </IconButton>
            <IconButton label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
              <IconArrowDown size={14} />
            </IconButton>
            <IconButton
              label="Remove category"
              onClick={() => setItems((l) => l.filter((_, k) => k !== i))}
              disabled={items.length <= 1}
              className="hover:!bg-[#FEF3F2] hover:!text-[#B42318]"
            >
              <IconTrash size={14} />
            </IconButton>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-end gap-2">
        <div className="flex-1">
          <Field label="Add a category" htmlFor={`${settingKey}-new`} error={draftTrim && duplicate ? "That category already exists" : null}>
            <TextInput
              id={`${settingKey}-new`}
              value={draft}
              maxLength={60}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder="e.g. Productivity"
            />
          </Field>
        </div>
        <Button variant="subtle" icon={<IconPlus size={16} />} onClick={add} disabled={!draftTrim || duplicate}>
          Add
        </Button>
      </div>
      <p className="mt-3 font-body text-[11px] text-[#64748B]">
        Removing a category doesn&apos;t change existing items. They keep their category until you edit them.
      </p>
      {err && (
        <p className="mt-3 font-body text-sm text-[#DC2626]" role="alert">
          {err}
        </p>
      )}
    </Modal>
  );
}

/** Reads the public site config (category lists, announcement) as the website sees it. */
export async function fetchSiteConfig(): Promise<{ "blog.categories"?: string[]; "template.categories"?: string[]; "blog.importedBuiltinSlugs"?: string[] }> {
  const { API_BASE_URL } = await import("@/app/lib/api");
  const res = await fetch(`${API_BASE_URL}/api/v1/public/content/site-config`, { cache: "no-store" });
  const json = await res.json().catch(() => null);
  return json?.data || {};
}
