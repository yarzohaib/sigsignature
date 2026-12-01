"use client";

import { getStoredUser } from "@/app/lib/auth";
import {
  BRAND_SWATCHES,
  EMPTY_PERSONALIZATION,
  isPersonalized,
  type TemplatePersonalization,
} from "@/lib/templates/personalize";

interface TemplatePersonalizeBarProps {
  value: TemplatePersonalization;
  onChange: (next: TemplatePersonalization) => void;
  color: string | null;
  onColorChange: (color: string | null) => void;
}

const FIELDS: Array<{
  key: keyof TemplatePersonalization;
  label: string;
  placeholder: string;
  type?: string;
  maxLength: number;
}> = [
  { key: "fullName", label: "Full name", placeholder: "e.g. Sara Ahmed", maxLength: 60 },
  { key: "jobTitle", label: "Job title", placeholder: "e.g. Head of Operations", maxLength: 60 },
  { key: "companyName", label: "Company", placeholder: "e.g. Acme Corp", maxLength: 60 },
  { key: "email", label: "Email", placeholder: "e.g. sara@acme.com", type: "email", maxLength: 100 },
];

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export default function TemplatePersonalizeBar({
  value,
  onChange,
  color,
  onColorChange,
}: TemplatePersonalizeBarProps) {
  const active = isPersonalized(value, color);
  const isCustomColor =
    Boolean(color) &&
    !BRAND_SWATCHES.some((s) => s.value.toLowerCase() === color!.toLowerCase());

  function fillFromProfile() {
    const user = getStoredUser();
    if (!user) return;
    onChange({
      fullName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
      jobTitle: value.jobTitle,
      companyName: user.companyName || "",
      email: user.email || "",
    });
  }

  function reset() {
    onChange(EMPTY_PERSONALIZATION);
    onColorChange(null);
  }

  return (
    <section
      aria-label="Preview every template with your details"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center text-[#64748B]">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
              <circle cx="9" cy="10" r="2" />
              <path d="M6.5 15a2.5 2.5 0 0 1 5 0M14 9h4M14 12h4M14 15h2" />
            </svg>
          </div>
          <div>
            <h2
              className="font-heading text-lg sm:text-xl font-bold leading-tight text-slate-900"
            >
              Try it with your details
            </h2>
            <p
              className="text-xs text-[#64748B]"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Every template below updates live. Nothing is saved until you pick one.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={fillFromProfile}
            className="text-xs font-semibold text-[#245FD4] hover:underline cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            Use my profile
          </button>
          {active && (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B] transition cursor-pointer"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Inputs */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label
              htmlFor={`personalize-${f.key}`}
              className="block text-[11px] font-semibold text-[#64748B] mb-1"
            >
              {f.label}
            </label>
            <input
              id={`personalize-${f.key}`}
              type={f.type || "text"}
              value={value[f.key]}
              maxLength={f.maxLength}
              placeholder={f.placeholder}
              autoComplete="off"
              onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] placeholder-[#94A3B8] transition focus:border-[#245FD4] focus:outline-none focus:ring-2 focus:ring-[#245FD4]/15"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            />
          </div>
        ))}
      </div>

      {/* Brand color strip */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#F1F5F9] pt-4">
        <span
          className="text-[11px] font-semibold text-[#64748B]"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          Brand color
        </span>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Brand color">
          {/* Original colors */}
          <button
            type="button"
            onClick={() => onColorChange(null)}
            aria-pressed={color === null}
            title="Each template's own colors"
            className={`flex h-6 items-center rounded-full border px-2.5 text-[10px] font-semibold transition cursor-pointer ${
              color === null
                ? "border-[#245FD4] bg-[#EFF6FF] text-[#245FD4]"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300"
            }`}
          >
            Original
          </button>

          {BRAND_SWATCHES.map((s) => {
            const selected = color?.toLowerCase() === s.value.toLowerCase();
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => onColorChange(s.value)}
                aria-label={s.label}
                aria-pressed={selected}
                title={s.label}
                className={`h-6 w-6 rounded-full transition transform hover:scale-110 cursor-pointer ${
                  selected ? "ring-2 ring-offset-2 ring-[#245FD4] scale-110" : "hover:ring-1 hover:ring-slate-300"
                }`}
                style={{ backgroundColor: s.value }}
              />
            );
          })}

          {/* Custom color picker */}
          <label
            title="Custom color"
            className={`relative h-6 w-6 shrink-0 cursor-pointer overflow-hidden rounded-full transition transform hover:scale-110 ${
              isCustomColor ? "ring-2 ring-offset-2 ring-[#245FD4] scale-110" : ""
            }`}
            style={{
              background: isCustomColor
                ? color!
                : "conic-gradient(#EF4444, #F59E0B, #22C55E, #06B6D4, #6366F1, #EC4899, #EF4444)",
            }}
          >
            <span className="sr-only">Pick a custom color</span>
            <input
              type="color"
              value={color && HEX_RE.test(color) ? color : "#245FD4"}
              onChange={(e) => onColorChange(e.target.value.toUpperCase())}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
