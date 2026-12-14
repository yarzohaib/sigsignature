"use client";

import Link from "next/link";

interface TeamSignaturesHeaderProps {
  memberCount: number;
  memberLimit: number;
  onNewSignature: () => void;
  isLimitReached: boolean;
}

export default function TeamSignaturesHeader({
  memberCount,
  memberLimit,
  onNewSignature,
  isLimitReached,
}: TeamSignaturesHeaderProps) {
  const isUnlimited = memberLimit <= 0;
  const percentage = isUnlimited
    ? 100
    : Math.min(100, Math.round((memberCount / (memberLimit || 3)) * 100));

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
      {/* Title & Subtitle */}
      <div>
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#245FD4]">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h1
            className="page-heading text-[#0B1A3D]"
          >
            Team Signature
          </h1>
        </div>
        <p
          className="mt-1 text-sm text-[#64748B]"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          Create and manage signatures for the people on your team.
        </p>
      </div>

      {/* Right controls: Progress pill & Add Team Member button */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 self-start sm:flex-nowrap sm:gap-3 sm:self-auto">
        {/* Progress pill matching Figma */}
        <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-[11px] text-[#64748B] shadow-2xs sm:gap-2.5 sm:px-3.5 sm:text-xs">
          <span className="font-medium text-[#475569]">Team Signatures</span>
          {!isUnlimited && (
            <div className="h-1.5 w-10 sm:w-14 overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isLimitReached ? "bg-red-500" : "bg-[#245FD4]"
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          )}
          <span className="font-medium text-[#0F172A]">
            {isUnlimited ? "Unlimited on Pro" : `${memberCount} of ${memberLimit}`}
          </span>
        </div>

        {/* Action Button */}
        {isLimitReached ? (
          <Link
            href="/pricing?from=sidebar"
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-3 py-2 text-xs font-semibold sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm text-white shadow-xs transition hover:opacity-95"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-4 w-4 text-amber-300 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            <span>Upgrade to Pro</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={onNewSignature}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-3 py-2 text-xs font-semibold sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm text-white shadow-xs transition hover:opacity-95 cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Add Team Member</span>
          </button>
        )}
      </div>
    </div>
  );
}
