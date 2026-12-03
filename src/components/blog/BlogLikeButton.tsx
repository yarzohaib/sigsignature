"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function readLiked(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Heart toggle from the design. Remembers the choice per post in this browser only. */
export default function BlogLikeButton({ slug }: { slug: string }) {
  const storageKey = `blog-liked:${slug}`;
  const liked = useSyncExternalStore(
    subscribe,
    () => readLiked(storageKey),
    () => false
  );

  const toggle = useCallback(() => {
    try {
      if (readLiked(storageKey)) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, "1");
    } catch {
      // Storage can be unavailable; nothing is saved then.
    }
    listeners.forEach((l) => l());
  }, [storageKey]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={liked ? "Remove from saved" : "Save this story"}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-[#245FD4] hover:text-[#245FD4]"
    >
      <svg
        className={`h-4 w-4 ${liked ? "fill-[#245FD4] text-[#245FD4]" : "fill-none"}`}
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 000-7.8z" />
      </svg>
    </button>
  );
}
