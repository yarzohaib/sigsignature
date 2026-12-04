"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_BASE_URL } from "@/app/lib/api";
import type { SiteAnnouncement } from "@/lib/cms";

const TONES: Record<SiteAnnouncement["tone"], string> = {
  brand: "bg-gradient-to-r from-[#245FD4] to-[#022977] text-white",
  info: "bg-[#EBF3FE] text-[#022977]",
  warning: "bg-[#FFF7E6] text-[#7A4A00]",
  success: "bg-[#E9F8EF] text-[#14532D]",
};

function dismissKey(a: SiteAnnouncement) {
  let h = 0;
  for (const ch of a.message + a.linkUrl) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return `sig_announcement_dismissed_${h}`;
}

/**
 * Site-wide banner controlled from Admin Panel → System Settings → Announcement banner.
 * Loaded client-side so marketing pages stay statically rendered.
 */
export default function AnnouncementBanner() {
  const [announcement, setAnnouncement] = useState<SiteAnnouncement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/api/v1/public/content/site-config`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const a = json?.data?.["site.announcement"] as SiteAnnouncement | undefined;
        if (!a?.enabled || !a.message) return;
        try {
          if (sessionStorage.getItem(dismissKey(a))) return;
        } catch {
          // Storage unavailable: show the banner.
        }
        setAnnouncement(a);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!announcement) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(dismissKey(announcement), "1");
    } catch {
      // ignore
    }
    setAnnouncement(null);
  };

  const isExternal = /^https?:\/\//i.test(announcement.linkUrl);

  // On mobile the navbar is a floating pill over the top of the page, so the banner sits below it.
  return (
    <div
      role="region"
      aria-label="Announcement"
      className={`relative z-40 mx-3 mt-[76px] w-auto rounded-2xl lg:mx-0 lg:mt-0 lg:w-full lg:rounded-none ${TONES[announcement.tone] || TONES.brand}`}>
      <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-3 px-10 py-2.5 text-center font-body text-xs sm:text-sm">
        <p className="font-medium">
          {announcement.message}
          {announcement.linkUrl && announcement.linkLabel && (
            <>
              {" "}
              <Link
                href={announcement.linkUrl}
                {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="font-semibold underline underline-offset-2 hover:opacity-90"
              >
                {announcement.linkLabel}
              </Link>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 opacity-80 transition hover:bg-black/10 hover:opacity-100"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" />
          </svg>
        </button>
      </div>
    </div>
  );
}
