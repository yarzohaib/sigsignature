"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import type { Team } from "@/types/team";
import { getStudioUnlinkedWarning } from "@/lib/team/boundFields";

import ScrollLock from "@/components/common/ScrollLock";
interface TeamTemplateBarProps {
  team: Team;
  onDeleteTeam: () => void;
}

export default function TeamTemplateBar({ team, onDeleteTeam }: TeamTemplateBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAlertDismissed, setIsAlertDismissed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const unlinkedWarning = getStudioUnlinkedWarning(team);

  // Check session storage on mount so dismissed state persists per session
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      if (typeof window !== "undefined" && sessionStorage.getItem(`team_unlinked_alert_dismissed_${team.id}`)) {
        timeoutId = setTimeout(() => setIsAlertDismissed(true), 0);
      }
    } catch {
      // ignore
    }

    return () => {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [team.id]);

  const handleDismissAlert = () => {
    setIsAlertDismissed(true);
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(`team_unlinked_alert_dismissed_${team.id}`, "true");
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const kindBadge = team.kind === "studio" ? "Design Studio" : `Template (${team.templateId})`;

  return (
    <div className="mb-6 space-y-2">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:py-3">
        {/* Template info */}
        {/* Desktop: one line "Team template: name · badge" + Options. Mobile (grid): small label
            and Options on the first row, name + badge across the full second row. */}
        <div className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap max-sm:contents">
          <span
            className="shrink-0 self-center font-semibold max-sm:col-start-1 max-sm:row-start-1 text-[#1E293B] max-sm:text-[11px] max-sm:font-medium max-sm:uppercase max-sm:tracking-wider max-sm:text-[#64748B]"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            Team template<span className="max-sm:hidden">:</span>
          </span>
          <span className="flex min-w-0 items-center gap-2 max-sm:col-span-2 max-sm:row-start-2 sm:contents">
            {team.name?.trim() && (
              <>
                <span
                  className="min-w-0 font-medium text-[#94A3B8] truncate max-sm:font-semibold max-sm:text-[#1E293B]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  {team.name}
                </span>
                <span className="shrink-0 text-[#CBD5E1] max-sm:hidden" aria-hidden="true">·</span>
              </>
            )}
            <span
              className="min-w-0 max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 max-sm:shrink-0 max-sm:max-w-[75%]"
              title={kindBadge}
            >
              {kindBadge}
            </span>
          </span>
        </div>

        {/* Actions menu */}
        <div className="relative shrink-0 max-sm:col-start-2 max-sm:row-start-1" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B] transition cursor-pointer max-sm:border max-sm:border-[#E2E8F0] max-sm:py-1.5"
            aria-label="Team template options"
            aria-expanded={menuOpen}
          >
            <span>Options</span>
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg z-30">
              <ScrollLock />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDeleteTeam();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
                <span>Delete team signature</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {unlinkedWarning && !isAlertDismissed && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#245FD4]/20 bg-[#245FD4]/[0.03] p-3 sm:px-4 sm:py-3 text-xs shadow-2xs transition-all animate-in fade-in duration-150">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-[#245FD4]/25 text-[#245FD4] shadow-2xs shrink-0">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </span>
            <div className="leading-relaxed text-[#1E293B]">
              <span className="font-semibold text-[#0B1A3D]">Note: </span>
              <span className="text-[#334155]">{unlinkedWarning}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center ml-auto sm:ml-0">
            <Link
              href="/design-studio"
              className="inline-flex items-center gap-1.5 rounded-lg bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] hover:opacity-95 text-white px-3 py-1.5 font-semibold text-[11px] shadow-2xs transition active:scale-95 cursor-pointer"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              <span>Edit in Studio</span>
              <svg className="h-3 w-3 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </Link>

            <button
              type="button"
              onClick={handleDismissAlert}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
              aria-label="Dismiss notice"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
