"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { getStoredToken } from "@/app/lib/auth";

// Auth state lives in localStorage/cookies, which the server cannot see.
// useSyncExternalStore renders the logged-out version on the server and during
// hydration, then switches on the client, so there is no hydration mismatch.
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};
const getSnapshot = () => Boolean(getStoredToken());
const getServerSnapshot = () => false;

export default function HeroCtaLink() {
  const isAuthenticated = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <Link
      href={isAuthenticated ? "/dashboard" : "/templates?template=minimal-clean"}
      className="hero-shimmer group inline-flex w-full max-w-[360px] sm:max-w-none sm:w-auto min-h-[48px] 2xl:min-h-[54px] items-center justify-center gap-2.5 rounded-full bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3.5 2xl:px-10 2xl:py-4 font-body text-base 2xl:text-lg font-semibold text-white shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 [@media(hover:hover)]:hover:opacity-95 [@media(hover:hover)]:hover:shadow-md active:scale-95"
    >
      <span>{isAuthenticated ? "Go to Dashboard" : "Create Your Free Signature"}</span>
      <span className="hero-arrow-nudge inline-flex">
        <svg
          className="h-4 w-4 transition-transform group-hover:translate-x-1"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="2.5"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
          />
        </svg>
      </span>
    </Link>
  );
}
