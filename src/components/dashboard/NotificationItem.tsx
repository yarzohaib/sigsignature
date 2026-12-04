"use client";

import Link from "next/link";

export type NotificationTone = "info" | "success" | "warning" | "critical";

export interface DashboardNotification {
  id: string;
  title: string;
  message: string;
  link: string | null;
  linkLabel: string | null;
  tone: NotificationTone;
  createdAt: string;
  isRead: boolean;
}

const TONE: Record<NotificationTone, { wrap: string; label: string; path: React.ReactNode }> = {
  info: {
    wrap: "bg-[#EEF3FC] text-[#245FD4]",
    label: "Update",
    path: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
  },
  success: {
    wrap: "bg-[#ECFDF3] text-[#05603A]",
    label: "Good news",
    path: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </>
    ),
  },
  warning: {
    wrap: "bg-[#FFF7E6] text-[#B45309]",
    label: "Heads up",
    path: (
      <>
        <path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9.5v4M12 17h.01" />
      </>
    ),
  },
  critical: {
    wrap: "bg-[#FEF2F2] text-[#B42318]",
    label: "Important",
    path: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.5h.01" />
      </>
    ),
  },
};

export function timeAgoShort(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** A notification as users see it in the dashboard bell. Also used for the admin preview. */
export default function NotificationItem({
  notification: n,
  onOpen,
  timeLabel,
}: {
  notification: DashboardNotification;
  onOpen?: (n: DashboardNotification) => void;
  timeLabel?: string;
}) {
  const tone = TONE[n.tone] || TONE.info;
  const external = n.link ? /^https:\/\//i.test(n.link) : false;
  return (
    <div className={`flex gap-3 rounded-xl px-2.5 py-3 transition ${n.isRead ? "" : "bg-[#F6F9FF]"}`}>
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone.wrap}`} aria-label={tone.label} role="img">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {tone.path}
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`break-words text-[13px] leading-snug text-[#1E293B] ${n.isRead ? "font-medium" : "font-bold"}`}
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {!n.isRead && <span className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-[#245FD4]" aria-label="Unread" />}
          {n.title}
        </p>
        {n.message && (
          <p className="mt-0.5 whitespace-pre-line break-words text-xs leading-relaxed text-[#64748B]" style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}>
            {n.message}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[11px] text-[#94A3B8]">{timeLabel ?? timeAgoShort(n.createdAt)}</span>
          {n.link &&
            (external ? (
              <a
                href={n.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpen?.(n)}
                className="text-[11px] font-semibold text-[#245FD4] hover:underline"
              >
                {n.linkLabel || "Open"} →
              </a>
            ) : (
              <Link href={n.link} onClick={() => onOpen?.(n)} className="text-[11px] font-semibold text-[#245FD4] hover:underline">
                {n.linkLabel || "Open"} →
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}
