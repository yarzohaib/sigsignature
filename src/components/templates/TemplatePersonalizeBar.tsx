"use client";

import { useEffect, useRef, useState } from "react";
import { getStoredUser } from "@/app/lib/auth";
import { isValidEmail, MAX_LENGTH } from "@/lib/validation";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import { toast as appToast } from "@/lib/toast";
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
  photo: string | null;
  onPhotoChange: (photo: string | null) => void;
}

const FIELDS: Array<{
  key: keyof TemplatePersonalization;
  label: string;
  placeholder: string;
  type?: string;
  maxLength: number;
}> = [
  { key: "fullName", label: "Full name", placeholder: "e.g. Sara Ahmed", maxLength: MAX_LENGTH.NAME },
  { key: "email", label: "Email Address", placeholder: "name@gmail.com", type: "email", maxLength: MAX_LENGTH.EMAIL },
  { key: "jobTitle", label: "Job title", placeholder: "e.g. Head of Operations", maxLength: MAX_LENGTH.JOB_TITLE },
  { key: "companyName", label: "Company Name", placeholder: "e.g. Acme Corp", maxLength: MAX_LENGTH.COMPANY },
];

function validatePersonalizeField(
  key: keyof TemplatePersonalization,
  raw: string,
  maxLength: number,
  label: string
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters.`;
  }
  if (key === "email") {
    return isValidEmail(trimmed) ? null : "Please enter a valid email address.";
  }
  return trimmed.length >= 2 ? null : "Enter at least 2 characters.";
}

export default function TemplatePersonalizeBar({
  value,
  onChange,
  color,
  onColorChange,
  photo,
  onPhotoChange,
}: TemplatePersonalizeBarProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isProfileApplied, setIsProfileApplied] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "warning" } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof TemplatePersonalization, string | null>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof TemplatePersonalization, boolean>>>({});
  const active = isPersonalized(value, color) || Boolean(photo);
  const isCustomColor =
    Boolean(color) &&
    !BRAND_SWATCHES.some((s) => s.value.toLowerCase() === color!.toLowerCase());

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  function showToast(message: string, tone: "success" | "warning" = "success") {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }

  function fillFromProfile() {
    const user = getStoredUser();
    if (!user) return false;
    onChange({
      fullName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
      jobTitle: value.jobTitle,
      companyName: user.companyName || "",
      email: user.email || "",
    });
    if (user.avatarUrl) onPhotoChange(user.avatarUrl);
    return true;
  }

  function reset() {
    onChange(EMPTY_PERSONALIZATION);
    onColorChange(null);
    onPhotoChange(null);
    setIsProfileApplied(false);
    showToast("Personalization reset.");
  }

  function handleProfileButtonClick() {
    if (isProfileApplied) {
      reset();
      return;
    }
    if (fillFromProfile()) {
      setIsProfileApplied(true);
      showToast("Your profile details have been applied.");
    } else {
      showToast("Sign in to use your profile.", "warning");
    }
  }

  function handlePhotoChange(file?: File) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      appToast.error("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      appToast.error("Photo must be 5 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onPhotoChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <section
      aria-label="Preview every template with your details"
      className="rounded-[28px] border border-[#DCE3EF] bg-white p-4 shadow-sm sm:p-5 lg:p-6"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(230px,300px)] lg:gap-7">
        <div className="min-w-0">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#022977]">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19.4 2.6a2.1 2.1 0 0 0-3 0L8.2 10.8l-1 4 4-1 8.2-8.2a2.1 2.1 0 0 0 0-3ZM5.7 15.8l2.5.6.6 2.5 2-2-1-4-4-1-2 2 1.9.5ZM4 19l-1 2 2-1 2-2-2-1-1 2Z" />
                  <path d="m5 3 .7 2.3L8 6l-2.3.7L5 9l-.7-2.3L2 6l2.3-.7L5 3ZM18 11l.6 1.9 1.9.6-1.9.6L18 16l-.6-1.9-1.9-.6 1.9-.6L18 11Z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base font-bold leading-tight text-[#1E293B] sm:text-lg">Create your signature identity</h2>
                <p className="mt-1 text-xs text-[#8292AC]">Personalize once and see your details applied across the templates below.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleProfileButtonClick}
              className="inline-flex h-9 shrink-0 items-center justify-center self-start rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 text-xs font-semibold text-white transition hover:opacity-95 sm:self-auto"
            >
              {isProfileApplied ? "Reset" : "Use my profile"}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {FIELDS.map((f) => {
              const fieldError = touched[f.key] ? fieldErrors[f.key] : null;
              return (
                <div key={f.key}>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label htmlFor={`personalize-${f.key}`} className="block text-[11px] font-semibold text-[#647899]">{f.label}</label>
                    <span className="text-[10px] font-medium text-[#94A3B8]">
                      {value[f.key].length}/{f.maxLength}
                    </span>
                  </div>
                  <input
                    id={`personalize-${f.key}`}
                    type={f.type || "text"}
                    value={value[f.key]}
                    maxLength={f.maxLength}
                    placeholder={f.placeholder}
                    autoComplete="off"
                    aria-invalid={Boolean(fieldError)}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, [f.key]: true }));
                      setFieldErrors((prev) => ({
                        ...prev,
                        [f.key]: validatePersonalizeField(f.key, value[f.key], f.maxLength, f.label),
                      }));
                    }}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      onChange({ ...value, [f.key]: nextVal });
                      if (touched[f.key]) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          [f.key]: validatePersonalizeField(f.key, nextVal, f.maxLength, f.label),
                        }));
                      }
                    }}
                    className={`h-[42px] w-full rounded-xl border bg-[#FBFCFE] px-4 text-sm font-medium text-[#1E293B] placeholder-[#A2B1C7] transition focus:bg-white focus:outline-none focus:ring-2 ${
                      fieldError
                        ? "border-rose-300 focus:border-rose-400 focus:ring-rose-500/15"
                        : "border-[#DCE5F2] focus:border-[#245FD4] focus:ring-[#245FD4]/15"
                    }`}
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  />
                  {fieldError && (
                    <p role="alert" className="mt-1 text-[11px] text-rose-500">
                      {fieldError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            <div className="flex items-center justify-between sm:contents">
              <span className="text-sm font-semibold text-[#526482]">Brand colour</span>
              <button
                type="button"
                onClick={() => onColorChange(null)}
                disabled={color === null}
                title="Restore each template’s original colors"
                className="sm:order-last rounded-full border border-[#245FD4] bg-[#EFF6FF] px-4 py-1.5 text-xs font-semibold text-[#022977] transition hover:bg-blue-100 disabled:cursor-default disabled:opacity-60"
              >
                Original
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5" role="group" aria-label="Brand color">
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
                    className={`h-8 w-8 rounded-full border border-slate-200 transition hover:scale-110 ${selected ? "ring-2 ring-offset-2 ring-[#245FD4]" : ""}`}
                    style={{ backgroundColor: s.value }}
                  />
                );
              })}
              <ColorPickerPopover
                value={color || "#245FD4"}
                onChange={onColorChange}
                label="Custom brand color"
                swatches={BRAND_SWATCHES.map((swatch) => swatch.value)}
                triggerClassName="group flex items-center gap-1.5"
              >
                <span
                  className={`block h-8 w-8 rounded-full ring-1 ring-slate-200 transition-transform group-hover:scale-110 ${isCustomColor ? "ring-2 ring-offset-2 ring-[#245FD4]" : ""}`}
                  style={{ background: isCustomColor ? color! : "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)" }}
                  title="Custom color"
                />
                {/* Text label after the custom swatch, matching the template editor's color row */}
                <span
                  className={`text-[11px] font-medium transition-colors ${
                    isCustomColor ? "text-[#245FD4]" : "text-[#64748B] group-hover:text-slate-800"
                  }`}
                >
                  Custom
                </span>
              </ColorPickerPopover>
            </div>
          </div>
        </div>

        <div className="flex min-h-[210px] flex-col items-center justify-center rounded-[26px] bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-4 text-center text-white sm:min-h-[225px]">
          <span className="mb-2 text-sm font-semibold">Profile photo <span className="font-normal">(optional)</span></span>
          <div className="mb-3 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#F2F6FC] text-[#062D83]">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Profile photo preview" className="h-full w-full object-cover" />
            ) : (
              <svg className="h-12 w-12" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="24" cy="15" r="7" />
                <path d="M8 40c1.8-9 7.4-13 16-13s14.2 4 16 13" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" tabIndex={-1} onChange={(e) => { handlePhotoChange(e.target.files?.[0]); e.target.value = ""; }} />
          <button type="button" onClick={() => photoInputRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F2F6FC] px-4 text-xs font-semibold text-[#062D83] shadow-sm transition hover:bg-white">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0L8 8m4-4 4 4M5 14v5h14v-5" /></svg>
            {photo ? "Change photo" : "Upload photo"}
          </button>
          <span className="mt-3 text-[10px] text-blue-100">JPG, PNG or WEBP · Max 5 MB</span>
          {photo && <button type="button" onClick={() => onPhotoChange(null)} className="mt-2 text-[11px] text-blue-100 underline underline-offset-2 hover:text-white">Remove photo</button>}
        </div>
      </div>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`toast-mobile-bottom fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border bg-white px-4 py-3 text-sm font-medium text-[#1E293B] shadow-xl ${
            toast.tone === "warning" ? "border-amber-200" : "border-[#BFDBFE]"
          }`}
        >
          {toast.tone === "warning" ? (
            // Same warning triangle as the app-wide warning toast (FlashToast).
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600" aria-hidden="true">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <path d="M12 9v4M12 17h.01" />
              </svg>
            </span>
          ) : (
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EBF2FE] text-[#245FD4]" aria-hidden="true">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </span>
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </section>
  );
}
