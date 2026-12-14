"use client";

import { useEffect, useState, useRef, useCallback, Suspense } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ToastItem } from "@/lib/toast";

function readFlashToast(expectedMessage?: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const msg = sessionStorage.getItem("sig_flash_toast");
    if (msg && (expectedMessage === undefined || msg === expectedMessage)) {
      sessionStorage.removeItem("sig_flash_toast");
      return msg;
    }
  } catch {
    // Ignore sessionStorage access errors
  }
  return null;
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: () => void;
}) {
  if (toast.type === "copied") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-[0_12px_32px_-4px_rgba(2,41,119,0.12),0_4px_12px_-2px_rgba(2,41,119,0.06)] animate-in slide-in-from-bottom-3 fade-in duration-200"
        style={{ width: "min(440px, calc(100vw - 2.5rem))" }}
      >
        {/* Brand Blue Checkmark Circle Badge */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#245FD4] shadow-2xs">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        {/* Text Content */}
        <div className="flex-1 min-w-0 pr-2">
          <h4
            className="text-[15px] font-bold text-[#0F172A] leading-snug tracking-tight"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            {toast.title || "Signature copied!"}
          </h4>
          <p
            className="text-[12.5px] font-medium text-[#475467] leading-snug mt-0.5"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {toast.subtitle || toast.message || "Paste it into your email client settings."}
          </p>
        </div>

        {/* Close "X" Button */}
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 -mr-1 -mt-3.5 max-sm:mt-0 p-1 text-slate-400 hover:text-slate-600 transition-colors rounded-lg hover:bg-slate-100/80 cursor-pointer"
          aria-label="Close notification"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  }

  if (toast.type === "info") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-xl animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(440px,calc(100vw-2.5rem))]"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#245FD4]">
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <span
          className="text-xs font-semibold text-[#1E293B] flex-1 min-w-0"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {toast.message}
        </span>
        {toast.action && (
          <Link
            href={toast.action.href}
            className="ml-2 inline-flex items-center rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-95 transition shrink-0"
          >
            {toast.action.label}
          </Link>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 text-slate-400 hover:text-slate-600 transition rounded-lg hover:bg-slate-50"
          aria-label="Close notification"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  }

  if (toast.type === "warning") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-[0_12px_32px_-4px_rgba(217,119,6,0.12),0_4px_12px_-2px_rgba(217,119,6,0.06)] animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(460px,calc(100vw-2.5rem))]"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <span
          className="text-xs sm:text-sm font-semibold text-[#1E293B] flex-1 min-w-0"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {toast.message}
        </span>
        {toast.action && (
          <Link
            href={toast.action.href}
            className="ml-1 inline-flex items-center rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {toast.action.label}
          </Link>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 text-slate-400 hover:text-slate-600 transition rounded-lg hover:bg-slate-50 cursor-pointer"
          aria-label="Close notification"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  }

  if (toast.type === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-[0_12px_32px_-4px_rgba(2,41,119,0.12),0_4px_12px_-2px_rgba(2,41,119,0.06)] animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(440px,calc(100vw-2.5rem))]"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#245FD4]">
          <svg
            className="h-4 w-4 animate-spin text-[#245FD4]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
        <span
          className="text-xs sm:text-sm font-semibold text-[#1E293B] flex-1 min-w-0"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {toast.message}
        </span>
      </div>
    );
  }

  if (toast.type === "error") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-red-200 bg-white px-4 py-3 shadow-xl animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(440px,calc(100vw-2.5rem))]"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <span
          className="text-xs sm:text-sm font-semibold text-[#1E293B] flex-1 min-w-0"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {toast.message}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 text-slate-400 hover:text-slate-600 transition rounded-lg hover:bg-slate-50 cursor-pointer"
          aria-label="Close notification"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  }

  if (toast.type === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-[0_12px_32px_-4px_rgba(2,41,119,0.12),0_4px_12px_-2px_rgba(2,41,119,0.06)] animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(440px,calc(100vw-2.5rem))]"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#245FD4]">
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <span
          className="text-xs sm:text-sm font-semibold text-[#1E293B] flex-1 min-w-0"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {toast.message}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 p-1 text-slate-400 hover:text-slate-600 transition rounded-lg hover:bg-slate-50 cursor-pointer"
          aria-label="Close notification"
        >
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    );
  }

  // Default / Dark / Standard feedback toast: Styled to match SigSignature brand theme
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-[0_12px_32px_-4px_rgba(2,41,119,0.12),0_4px_12px_-2px_rgba(2,41,119,0.06)] animate-in slide-in-from-bottom-3 fade-in duration-200 max-w-[min(440px,calc(100vw-2.5rem))]"
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#245FD4]">
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <span
        className="text-xs sm:text-sm font-semibold text-[#1E293B] flex-1 min-w-0"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        {toast.message}
      </span>
      {toast.action && (
        <Link
          href={toast.action.href}
          className="ml-2 inline-flex items-center rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-95 transition shrink-0"
        >
          {toast.action.label}
        </Link>
      )}
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 p-1 text-slate-400 hover:text-slate-600 transition rounded-lg hover:bg-slate-50 cursor-pointer"
        aria-label="Close notification"
      >
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

function FlashToastContent() {
  const pathname = usePathname();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Mount-only initialization for session flash messages to guarantee identical SSR and hydration output
  useEffect(() => {
    const initial = readFlashToast();
    if (initial) {
      addToast({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: "info",
        message: initial,
        duration: 4000,
        createdAt: Date.now(),
      });
    }
  }, []);

  const removeToast = useCallback((id: string, isManualDismiss = false) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (isManualDismiss && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sig_toast_dismissed", { detail: { id } }));
    }
  }, []);

  const addToast = useCallback((toastItem: ToastItem) => {
    // If a toast with the same id already exists (e.g. updating loading -> success), update it in place
    let updatedExisting = false;
    setToasts((prev) => {
      const existingIndex = prev.findIndex((t) => t.id === toastItem.id);
      if (existingIndex !== -1) {
        updatedExisting = true;
        const updated = [...prev];
        updated[existingIndex] = toastItem;
        return updated;
      }
      // Prevent duplicate toasts with the identical message
      if (prev.some((t) => t.message === toastItem.message)) {
        return prev;
      }
      // Keep up to 4 toasts at once to maintain clean UI
      const trimmed = prev.length >= 4 ? prev.slice(1) : prev;
      return [...trimmed, toastItem];
    });

    // Reset or clear existing timer for this toast id
    const existingTimer = timersRef.current.get(toastItem.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(toastItem.id);
    }

    const duration = toastItem.duration || 4000;
    const timer = setTimeout(() => {
      removeToast(toastItem.id);
    }, duration);

    timersRef.current.set(toastItem.id, timer);
  }, [removeToast]);

  // Check for session flash messages on pathname change
  useEffect(() => {
    const timer = setTimeout(() => {
      const msg = readFlashToast();
      if (msg) {
        addToast({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: "info",
          message: msg,
          duration: 4000,
          createdAt: Date.now(),
        });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname, addToast]);

  // Listen to global toast events
  useEffect(() => {
    function handleGlobalToast(e: Event) {
      const customEvent = e as CustomEvent<ToastItem>;
      if (customEvent.detail) {
        addToast(customEvent.detail);
      }
    }

    function handleGlobalDismiss(e: Event) {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        removeToast(customEvent.detail);
      }
    }

    function handleSigToast(e: Event) {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        addToast({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: "dark",
          message: customEvent.detail,
          duration: 4000,
          createdAt: Date.now(),
        });
      }
    }

    function handleFlashToastEvent(e: Event) {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        // Consume the matching fallback when the live event delivers it first.
        readFlashToast(customEvent.detail);
        addToast({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: "info",
          message: customEvent.detail,
          duration: 4000,
          createdAt: Date.now(),
        });
      }
    }

    window.addEventListener("sig_global_toast", handleGlobalToast);
    window.addEventListener("sig_global_toast_dismiss", handleGlobalDismiss);
    window.addEventListener("sig_toast", handleSigToast);
    window.addEventListener("sig_flash_toast", handleFlashToastEvent);

    return () => {
      window.removeEventListener("sig_global_toast", handleGlobalToast);
      window.removeEventListener("sig_global_toast_dismiss", handleGlobalDismiss);
      window.removeEventListener("sig_toast", handleSigToast);
      window.removeEventListener("sig_flash_toast", handleFlashToastEvent);
    };
  }, [addToast, removeToast]);

  // Cleanup timers on unmount
  useEffect(() => {
    const currentTimers = timersRef.current;
    return () => {
      currentTimers.forEach((t) => clearTimeout(t));
      currentTimers.clear();
    };
  }, []);

  if (toasts.length === 0) return null;
  const isDesignStudio = pathname?.startsWith("/design-studio") ?? false;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className={
        isDesignStudio
          ? // Design Studio: every toast type sits top-centre so it never covers the bottom action bar or canvas tools.
            "toast-mobile-top fixed top-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center max-sm:items-stretch max-sm:[&>*]:max-w-none gap-3 pointer-events-none w-max max-w-[calc(100vw-2.5rem)]"
          : "toast-mobile-bottom fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-[100] flex flex-col-reverse items-end max-sm:items-stretch max-sm:[&>*]:max-w-none gap-3 pointer-events-none max-w-[calc(100vw-2.5rem)]"
      }
    >
      {toasts.map((item) => (
        <ToastCard
          key={item.id}
          toast={item}
          onDismiss={() => removeToast(item.id, true)}
        />
      ))}
    </div>
  );
}

export default function FlashToast() {
  return (
    <Suspense fallback={null}>
      <FlashToastContent />
    </Suspense>
  );
}
