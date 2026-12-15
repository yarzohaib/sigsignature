"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { saveTrackingConsent, useTrackingConsent } from "@/lib/analytics/consent";

export default function CookieConsent() {
  const consent = useTrackingConsent();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || consent) return null;

  const handleEssentialOnly = () => saveTrackingConsent("essential");

  return (
    <aside
      aria-label="Cookie consent banner"
      className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-50 mx-auto w-auto max-w-xl animate-fade-in-up sm:bottom-5 sm:left-4 sm:right-4 md:max-w-3xl lg:max-w-4xl"
    >
      <div className="rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-[0_16px_40px_rgba(2,41,119,0.12)] backdrop-blur-md sm:rounded-2xl sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="max-w-xl text-[12px] leading-[1.45] text-slate-700 sm:text-[13px] sm:leading-relaxed">
            <p className="mb-0.5 text-[14px] font-semibold leading-tight text-slate-900 sm:text-base">We respect your privacy</p>
            <p>
              Essential storage keeps the site working. Optional analytics helps us understand how the site is used. Manage your choice in our{" "}
              <Link href="/cookies#cookie-settings" className="text-[#245FD4] underline underline-offset-2 hover:text-[#022977]">
                Cookie Settings
              </Link>
              {" "}and{" "}
              <Link href="/privacy" className="text-[#245FD4] underline underline-offset-2 hover:text-[#022977]">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
          <div className="grid w-full grid-cols-2 items-center gap-2 pt-0.5 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap sm:gap-2.5 sm:pt-0">
            <button
              type="button"
              onClick={handleEssentialOnly}
              aria-label="Reject non-essential cookies"
              className="min-h-10 min-w-0 w-full whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-2 text-[10px] font-semibold text-slate-700 transition hover:bg-slate-100 cursor-pointer min-[375px]:text-[11px] sm:min-h-0 sm:w-auto sm:rounded-xl sm:px-3.5 sm:text-xs"
            >
              Reject All
            </button>
            <button
              type="button"
              onClick={() => saveTrackingConsent("analytics")}
              aria-label="Allow optional analytics"
              className="min-h-10 min-w-0 w-full whitespace-nowrap rounded-lg bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-1.5 py-2 text-[10px] font-semibold text-white shadow-xs transition hover:opacity-95 cursor-pointer min-[375px]:text-[11px] sm:min-h-0 sm:w-auto sm:rounded-xl sm:px-3.5 sm:text-xs"
            >
              Allow Analytics
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
