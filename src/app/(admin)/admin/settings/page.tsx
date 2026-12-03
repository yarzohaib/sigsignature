"use client";

import { useEffect, useState, useCallback } from "react";
import {
  fetchAdminSettings,
  upsertAdminSetting,
  type AdminSystemSetting,
} from "@/app/lib/api";
import { toast } from "@/lib/toast";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminSystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyInput, setKeyInput] = useState("");
  const [valueInput, setValueInput] = useState("{}");
  const [descInput, setDescInput] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminSettings();
      setSettings(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load system settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleanKey = keyInput.trim();
    if (!cleanKey) {
      toast.error("Setting key is required.");
      return;
    }

    let parsedValue: unknown = valueInput;
    try {
      parsedValue = JSON.parse(valueInput);
    } catch {
      // Keep as plain string if not JSON
      parsedValue = valueInput;
    }

    setSaving(true);
    try {
      await upsertAdminSetting(cleanKey, {
        value: parsedValue,
        description: descInput.trim() || undefined,
      });
      toast.success(`Saved setting "${cleanKey}".`);
      setKeyInput("");
      setValueInput("{}");
      setDescInput("");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save setting");
    } finally {
      setSaving(false);
    }
  }

  function loadIntoEditor(item: AdminSystemSetting) {
    setKeyInput(item.key);
    setValueInput(typeof item.value === "string" ? item.value : JSON.stringify(item.value, null, 2));
    setDescInput(item.description || "");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">System Settings</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage platform-level configurations, feature flags, and limits
        </p>
      </div>

      {/* Editor Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 text-xs"
      >
        <h3 className="text-sm font-bold text-slate-900">Add or Update Setting</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Setting Key *</label>
            <input
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="e.g. maintenance_mode"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono outline-none focus:border-[#245FD4]"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Description</label>
            <input
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              placeholder="Optional description"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#245FD4]"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block font-semibold text-slate-700">Value (JSON or string)</label>
          <textarea
            rows={3}
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[11px] outline-none focus:border-[#245FD4]"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#245FD4] px-4 py-2 font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Setting"}
          </button>
        </div>
      </form>

      {/* Settings List */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 font-semibold">Key</th>
                <th className="px-5 py-3 font-semibold">Value</th>
                <th className="px-5 py-3 font-semibold">Updated By</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                    Loading settings...
                  </td>
                </tr>
              ) : settings.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                    No system settings configured yet.
                  </td>
                </tr>
              ) : (
                settings.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                      {s.key}
                      {s.description && (
                        <p className="font-sans font-normal text-[11px] text-slate-400 mt-0.5">
                          {s.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-slate-600 max-w-xs truncate">
                      {JSON.stringify(s.value)}
                    </td>
                    <td className="px-5 py-3 text-slate-500">{s.updatedBy || "—"}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => loadIntoEditor(s)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
