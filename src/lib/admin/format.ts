"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const numberFmt = new Intl.NumberFormat("en-US");

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
}

export function formatNumber(n?: number | null): string {
  return numberFmt.format(Number(n || 0));
}

export function timeAgo(value?: string | null): string {
  if (!value) return "never";
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return "—";
  const diff = Date.now() - t;
  const future = diff < 0;
  const s = Math.abs(diff) / 1000;
  const fmt = (n: number, unit: string) => {
    const v = Math.floor(n);
    const label = `${v} ${unit}${v === 1 ? "" : "s"}`;
    return future ? `in ${label}` : `${label} ago`;
  };
  if (s < 45) return future ? "in a moment" : "just now";
  if (s < 3600) return fmt(s / 60, "minute");
  if (s < 86400) return fmt(s / 3600, "hour");
  if (s < 86400 * 30) return fmt(s / 86400, "day");
  return formatDate(value);
}

export function fullName(u?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null): string {
  if (!u) return "Unknown user";
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
  return name || u.email || "Unknown user";
}

export function initials(u?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null): string {
  const name = fullName(u);
  const parts = name.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] || "?") + (parts[1]?.[0] || "")).toUpperCase();
}

/** Turns "Hello, World!" into "hello-world". */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 110);
}

/** ISO string -> value for <input type="datetime-local"> in the browser's timezone. */
export function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function titleCase(s: string): string {
  return s.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Loads data for a screen. Re-runs when `deps` change; `reload()` re-fetches on demand.
 * Stale responses (from earlier deps) are ignored.
 */
export function useAdminData<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  // The request key that last finished, and its error (if any). While the current key
  // differs from the finished one, the screen is loading; previous data stays visible.
  const [settled, setSettled] = useState<{ key: string; error: string | null } | null>(null);
  const [tick, setTick] = useState(0);
  const loaderRef = useRef(loader);
  useLayoutEffect(() => {
    loaderRef.current = loader;
  });

  const key = JSON.stringify([...deps, tick]);

  useEffect(() => {
    let cancelled = false;
    loaderRef
      .current()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setSettled({ key, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setSettled({ key, error: e instanceof Error ? e.message : "Failed to load data." });
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const loading = settled?.key !== key;
  const error = !loading ? settled?.error ?? null : null;
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, setData, error, loading, reload };
}

/** Debounces a value (used for search boxes). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
