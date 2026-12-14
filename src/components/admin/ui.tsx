"use client";

/**
 * Sig Signature Admin Panel UI kit.
 * Brand: #245FD4 (brand), #449AFA (brand light), #022977 (brand dark), #FCFCFC (surface), #C1C1C1 (line).
 * Type: Montserrat (font-heading) for headings, Commissioner (font-body) for UI text.
 */
import React, { useEffect, useId, useRef } from "react";
import { AdminLink as Link } from "./AdminRouting";
import { createPortal } from "react-dom";
import { IconAlert, IconChevronLeft, IconChevronRight, IconMoreVertical, IconSearch, IconX } from "./icons";
import { initials } from "@/lib/admin/format";

import ScrollLock from "@/components/common/ScrollLock";
export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

// ─── Buttons ───────────────────────────────────────────────────────────────────
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary: "bg-cta-gradient text-white shadow-[0_1px_2px_rgba(2,41,119,0.25)] hover:opacity-95 disabled:opacity-50",
  secondary: "border border-[#D9E1EE] bg-white text-[#101B30] hover:border-[#245FD4]/40 hover:bg-[#F3F7FF] hover:text-[#245FD4] disabled:opacity-50",
  ghost: "text-[#4A5568] hover:bg-[#EEF3FC] hover:text-[#245FD4] disabled:opacity-40",
  danger: "bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:opacity-50",
  subtle: "bg-[#EEF3FC] text-[#245FD4] hover:bg-[#E1EAFB] disabled:opacity-50",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({ variant = "primary", size = "md", loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-body font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        BUTTON_STYLES[variant],
        className
      )}
      {...rest}
    >
      {loading ? <Spinner size={14} className={variant === "primary" || variant === "danger" ? "text-white" : ""} /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant = "primary", size = "md", icon, className, children, ...rest }: React.ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: "sm" | "md"; icon?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-body font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 whitespace-nowrap",
        size === "sm" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        BUTTON_STYLES[variant],
        className
      )}
      {...rest}
    >
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#EEF3FC] hover:text-[#245FD4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 disabled:opacity-40 cursor-pointer",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

// ─── Layout ────────────────────────────────────────────────────────────────────
export function PageHeader({ title, description, actions, back }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 font-body text-xs font-semibold text-[#245FD4] hover:text-[#022977]">
            <IconChevronLeft size={14} /> {back.label}
          </Link>
        )}
        <h1 className="font-heading text-2xl font-semibold tracking-[-0.02em] text-[#101B30] sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl font-body text-sm text-[#64748B]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className, children, title, description, actions, padded = true }: { className?: string; children: React.ReactNode; title?: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; padded?: boolean }) {
  return (
    <section className={cx("rounded-2xl border border-[#E4E9F2] bg-white shadow-[0_1px_2px_rgba(2,41,119,0.04)]", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF1F6] px-5 py-4">
          <div className="min-w-0">
            {title && <h2 className="font-heading text-[15px] font-semibold text-[#101B30]">{title}</h2>}
            {description && <p className="mt-0.5 font-body text-xs text-[#64748B]">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}

// ─── Feedback ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg className={cx("animate-spin text-[#245FD4]", className)} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-lg bg-[#EEF1F6]", className)} />;
}

/** Generic page placeholder: header, toolbar and a table card. Used while a route loads. */
export function PageSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1F6] p-5">
          <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
          <Skeleton className="h-10 w-64 max-w-full rounded-xl" />
        </div>
        <LoadingRows rows={rows} cols={cols} />
      </div>
    </div>
  );
}

export function LoadingRows({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-[#EEF1F6]" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          {Array.from({ length: cols }).map((__, j) => (
            <Skeleton key={j} className={cx("h-4", j === 0 ? "w-1/3" : "w-1/6")} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
        <IconAlert size={20} />
      </span>
      <p className="max-w-md font-body text-sm text-[#475569]">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      {icon && <span className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FC] text-[#245FD4]">{icon}</span>}
      <p className="font-heading text-sm font-semibold text-[#101B30]">{title}</p>
      {description && <p className="max-w-sm font-body text-xs text-[#64748B]">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

// ─── Badges ────────────────────────────────────────────────────────────────────
type Tone = "brand" | "green" | "amber" | "red" | "slate" | "navy" | "violet";
const TONE_STYLES: Record<Tone, string> = {
  brand: "bg-[#EBF3FE] text-[#245FD4] ring-[#245FD4]/15",
  navy: "bg-[#022977] text-white ring-transparent",
  green: "bg-[#ECFDF3] text-[#067647] ring-[#067647]/15",
  amber: "bg-[#FFF8EB] text-[#B54708] ring-[#B54708]/15",
  red: "bg-[#FEF3F2] text-[#B42318] ring-[#B42318]/15",
  slate: "bg-[#F2F4F7] text-[#475467] ring-[#475467]/10",
  violet: "bg-[#F4F3FF] text-[#5925DC] ring-[#5925DC]/15",
};

export function Badge({ tone = "slate", children, dot, className }: { tone?: Tone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 font-body text-[11px] font-semibold ring-1 ring-inset", TONE_STYLES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Avatar({ user, src, size = 32 }: { user?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null; src?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.max(10, size * 0.36) };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- avatars come from many OAuth/S3 hosts
    return <img src={src} alt="" style={style} className="shrink-0 rounded-full object-cover ring-1 ring-[#E4E9F2]" />;
  }
  return (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-circle-gradient font-heading font-semibold text-white" aria-hidden="true">
      {initials(user)}
    </span>
  );
}

// ─── Form controls ─────────────────────────────────────────────────────────────
const inputBase =
  "w-full rounded-xl border bg-white px-3 font-body text-sm text-[#101B30] placeholder:text-[#94A3B8] outline-none transition focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/15 disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]";

export function Field({ label, hint, error, children, htmlFor, required, counter }: { label: string; hint?: React.ReactNode; error?: string | null; children: React.ReactNode; htmlFor?: string; required?: boolean; counter?: { value: number; max: number } }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="font-body text-xs font-semibold text-[#344054]">
          {label}
          {required && <span className="ml-0.5 text-[#DC2626]">*</span>}
        </label>
        {counter && (
          <span className={cx("font-body text-[11px] tabular-nums", counter.value > counter.max ? "text-[#DC2626]" : "text-[#94A3B8]")}>
            {counter.value}/{counter.max}
          </span>
        )}
      </div>
      {children}
      {error ? (
        <p className="font-body text-xs text-[#DC2626]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="font-body text-[11px] text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

export const TextInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function TextInput({ className, invalid, ...rest }, ref) {
    return <input ref={ref} className={cx(inputBase, "h-10", invalid ? "border-[#FDA29B]" : "border-[#D9E1EE]", className)} aria-invalid={invalid || undefined} {...rest} />;
  }
);

export const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function TextArea({ className, invalid, ...rest }, ref) {
    return <textarea ref={ref} className={cx(inputBase, "py-2.5 leading-relaxed", invalid ? "border-[#FDA29B]" : "border-[#D9E1EE]", className)} aria-invalid={invalid || undefined} {...rest} />;
  }
);

export function SelectInput({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        inputBase,
        "h-10 cursor-pointer appearance-none border-[#D9E1EE] bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9",
        "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]",
        className
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search…", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx("relative w-full sm:w-72", className)}>
      <IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cx(inputBase, "h-10 border-[#D9E1EE] pl-9 pr-8 [&::-webkit-search-cancel-button]:appearance-none")}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] hover:bg-[#EEF3FC] hover:text-[#245FD4]">
          <IconX size={14} />
        </button>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label?: string; description?: string; disabled?: boolean; id?: string }) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="flex items-start justify-between gap-4">
      {(label || description) && (
        <label htmlFor={inputId} className="min-w-0 cursor-pointer">
          {label && <span className="block font-body text-sm font-semibold text-[#101B30]">{label}</span>}
          {description && <span className="mt-0.5 block font-body text-xs text-[#64748B]">{description}</span>}
        </label>
      )}
      <button
        id={inputId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-[#245FD4]" : "bg-[#CBD5E1]"
        )}
      >
        <span className={cx("inline-block h-5 w-5 rounded-full bg-white shadow transition", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode; count?: number }[]; className?: string }) {
  return (
    <div role="tablist" className={cx("admin-scroll inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#EEF1F6] p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cx(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 font-body text-xs font-semibold transition cursor-pointer",
              active ? "bg-white text-[#022977] shadow-sm" : "text-[#64748B] hover:text-[#101B30]"
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={cx("rounded-full px-1.5 text-[10px] tabular-nums", active ? "bg-[#EBF3FE] text-[#245FD4]" : "bg-white/70 text-[#64748B]")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Table ─────────────────────────────────────────────────────────────────────
export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("admin-scroll overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] border-collapse text-left font-body text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className, align = "left" }: { children?: React.ReactNode; className?: string; align?: "left" | "right" | "center" }) {
  return (
    <th scope="col" className={cx("border-b border-[#EEF1F6] bg-[#F8FAFD] px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]", align === "right" && "text-right", align === "center" && "text-center", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className, align = "left" }: { children?: React.ReactNode; className?: string; align?: "left" | "right" | "center" }) {
  return <td className={cx("border-b border-[#F1F4F9] px-5 py-3.5 align-middle text-[#344054]", align === "right" && "text-right", align === "center" && "text-center", className)}>{children}</td>;
}

export function Pagination({ page, totalPages, total, limit, onPage }: { page: number; totalPages: number; total: number; limit: number; onPage: (p: number) => void }) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EEF1F6] px-5 py-3 sm:flex-row">
      <p className="font-body text-xs text-[#64748B]">
        Showing <span className="font-semibold text-[#101B30]">{from}</span>–<span className="font-semibold text-[#101B30]">{to}</span> of{" "}
        <span className="font-semibold text-[#101B30]">{total.toLocaleString()}</span>
      </p>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <IconChevronLeft size={16} />
        </IconButton>
        <span className="px-2 font-body text-xs font-semibold text-[#344054] tabular-nums">
          Page {page} of {totalPages}
        </span>
        <IconButton label="Next page" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          <IconChevronRight size={16} />
        </IconButton>
      </div>
    </div>
  );
}

// ─── Overlays ──────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, description, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: string; description?: React.ReactNode; children?: React.ReactNode; footer?: React.ReactNode; size?: "sm" | "md" | "lg" }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>("input, textarea, select, button[data-autofocus]");
      (first || panelRef.current)?.focus();
    }, 20);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <ScrollLock />
      <div className="absolute inset-0 bg-[#00143C]/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          "relative flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl outline-none sm:rounded-2xl",
          size === "sm" ? "sm:max-w-md" : size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EEF1F6] px-5 py-4">
          <div>
            <h2 id={titleId} className="font-heading text-base font-semibold text-[#101B30]">
              {title}
            </h2>
            {description && <div className="mt-1 font-body text-xs text-[#64748B]">{description}</div>}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <IconX size={16} />
          </IconButton>
        </div>
        {children && <div className="admin-scroll overflow-y-auto px-5 py-4">{children}</div>}
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-[#EEF1F6] px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  loading,
  requireText,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  /** When set, the user must type this text to enable the confirm button. */
  requireText?: string;
  children?: React.ReactNode;
}) {
  const [typed, setTyped] = React.useState("");
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTyped("");
  }
  const blocked = Boolean(requireText) && typed.trim() !== requireText;
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading} disabled={blocked}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
      {requireText && (
        <Field label={`Type "${requireText}" to confirm`} htmlFor="confirm-text">
          <TextInput id="confirm-text" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </Field>
      )}
    </Modal>
  );
}

// ─── Stat tile ─────────────────────────────────────────────────────────────────
export function StatTile({ label, value, sub, icon, href, trend }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; href?: string; trend?: { value: number; label: string } }) {
  const body = (
    <div className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-[#E4E9F2] bg-white p-5 shadow-[0_1px_2px_rgba(2,41,119,0.04)] transition group-hover:border-[#245FD4]/40 group-hover:shadow-[0_4px_16px_rgba(36,95,212,0.08)]">
      <div className="flex items-start justify-between gap-3">
        <p className="font-body text-xs font-semibold uppercase tracking-wide text-[#64748B]">{label}</p>
        {icon && <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF3FC] text-[#245FD4]">{icon}</span>}
      </div>
      <div>
        <p className="font-heading text-[28px] font-semibold leading-none tracking-tight text-[#101B30] tabular-nums">{value}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 font-body text-xs text-[#64748B]">
          {trend && (
            <span className={cx("inline-flex items-center gap-0.5 font-semibold", trend.value > 0 ? "text-[#067647]" : trend.value < 0 ? "text-[#B42318]" : "text-[#64748B]")}>
              {trend.value > 0 ? "▲" : trend.value < 0 ? "▼" : "•"} {trend.label}
            </span>
          )}
          {sub}
        </div>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 rounded-2xl">
      {body}
    </Link>
  ) : (
    <div className="group">{body}</div>
  );
}

export function DefinitionList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="font-body text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">{it.label}</dt>
          <dd className="mt-1 break-words font-body text-sm text-[#101B30]">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ─── Row actions menu (⋮) ─────────────────────────────────────────────────────

export interface RowMenuItem {
  label: string;
  icon?: React.ReactNode;
  onSelect?: () => void;
  href?: string;
  external?: boolean;
  tone?: "default" | "danger";
  disabled?: boolean;
  /** Draw a divider above this item. */
  separated?: boolean;
}

/**
 * A "⋮" button that opens a small actions menu. Rendered in a portal with fixed positioning
 * so scrolling table containers never clip it. Keyboard: Enter/Space opens, arrows move, Escape closes.
 */
export function RowMenu({ items, label = "Actions", disabled }: { items: RowMenuItem[]; label?: string; disabled?: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number; up: boolean } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const visible = items.filter(Boolean);

  function place() {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = 208;
    const estHeight = visible.length * 40 + 12;
    const up = r.bottom + estHeight + 8 > window.innerHeight && r.top > estHeight + 8;
    setPos({ top: up ? r.top - 6 : r.bottom + 6, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)), up });
  }

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>("[role=menuitem]:not([aria-disabled=true])")?.focus());
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const els = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not([aria-disabled=true])") || []);
    const i = els.indexOf(document.activeElement as HTMLElement);
    els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
  }

  const itemClass = (it: RowMenuItem) =>
    cx(
      "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left font-body text-sm font-medium outline-none transition",
      it.tone === "danger" ? "text-[#B42318] hover:bg-[#FEF2F2] focus:bg-[#FEF2F2]" : "text-[#101B30] hover:bg-[#EEF3FC] hover:text-[#245FD4] focus:bg-[#EEF3FC] focus:text-[#245FD4]",
      it.disabled && "pointer-events-none opacity-40"
    );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => {
          if (!open) place();
          setOpen((o) => !o);
        }}
        className={cx(
          "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#EEF3FC] hover:text-[#245FD4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40 disabled:opacity-40",
          open && "bg-[#EEF3FC] text-[#245FD4]"
        )}
      >
        <IconMoreVertical size={18} />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKey}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: 208, transform: pos.up ? "translateY(-100%)" : undefined }}
            className="z-[70] rounded-xl border border-[#E4E9F2] bg-white p-1.5 shadow-[0_12px_32px_rgba(2,41,119,0.14)]"
          >
            <ScrollLock />
            {visible.map((it) => (
              <React.Fragment key={it.label}>
                {it.separated && <div className="my-1 h-px bg-[#EEF1F6]" role="separator" />}
                {it.href ? (
                  <Link
                    href={it.href}
                    role="menuitem"
                    aria-disabled={it.disabled || undefined}
                    target={it.external ? "_blank" : undefined}
                    rel={it.external ? "noopener noreferrer" : undefined}
                    onClick={() => setOpen(false)}
                    className={itemClass(it)}
                  >
                    {it.icon}
                    {it.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    aria-disabled={it.disabled || undefined}
                    onClick={() => {
                      setOpen(false);
                      it.onSelect?.();
                    }}
                    className={itemClass(it)}
                  >
                    {it.icon}
                    {it.label}
                  </button>
                )}
              </React.Fragment>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
