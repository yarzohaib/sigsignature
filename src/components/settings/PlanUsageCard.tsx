"use client";

import Link from "next/link";

interface PlanUsageCardProps {
  signatures: number;
  signatureLimit: number;
  isWaitlisted: boolean;
  isJoiningWaitlist: boolean;
  onJoinWaitlist: () => void;
  isProTrial?: boolean;
  trialDaysRemaining?: number | null;
}

export default function PlanUsageCard({
  signatures,
  signatureLimit,
  isWaitlisted,
  isJoiningWaitlist,
  onJoinWaitlist,
  isProTrial = false,
  trialDaysRemaining = null,
}: PlanUsageCardProps) {
  const percentUsed =
    signatureLimit > 0
      ? Math.min(100, Math.round((signatures / signatureLimit) * 100))
      : 0;

  if (isProTrial) {
    return (
      <div className="rounded-2xl border border-[#E1E6EF] bg-white p-6 shadow-xs">
        {/* Header: icon, title and one compact "Pro trial · Nd left" badge (Pro Plan (Trial) state).
            Container query: the badge sits right of the title when the header has room
            (>= 300px), otherwise just under the title, so the title is never cut off. */}
        <div className="@container border-b border-[#F1F5F9] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#245FD4]">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20" />
              </svg>
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1 @min-[300px]:flex-row @min-[300px]:items-center @min-[300px]:justify-between @min-[300px]:gap-3">
              <h2
                className="whitespace-nowrap text-[18px] font-semibold text-[#172238] leading-tight"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Plan &amp; usage
              </h2>
              <span
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#245FD4]"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Pro trial
                <span className="h-1 w-1 rounded-full bg-[#245FD4]/40" aria-hidden="true" />
                <span className="font-medium text-[#475569]">{trialDaysRemaining ?? 30}d left</span>
              </span>
            </div>
          </div>
        </div>

        {/* Usage: two compact stats */}
        <div className="mt-4 grid grid-cols-2 divide-x divide-[#E2E8F0] rounded-xl border border-[#EEF2F7] bg-[#F8FAFC]">
          <div className="px-3.5 py-2.5">
            <p
              className="text-[15px] font-bold text-[#172238] leading-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Unlimited
            </p>
            <p
              className="mt-0.5 text-[11px] text-[#64748B]"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              signatures unlocked
            </p>
          </div>
          <div className="px-3.5 py-2.5">
            <p
              className="text-[15px] font-bold text-[#172238] leading-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              {signatures}
            </p>
            <p
              className="mt-0.5 text-[11px] text-[#64748B]"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              active signatures
            </p>
          </div>
        </div>

        {/* Feature Unlocked Banner */}
        <div className="mt-3 rounded-xl border border-[#BFDBFE]/80 bg-white p-3 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#245FD4]">
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
              </svg>
            </div>
            <div>
              <p
                className="text-[12px] font-semibold text-[#172238]"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Pro features unlocked
              </p>
              <p
                className="mt-0.5 text-[11px] leading-[15px] text-[#64748B]"
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
              >
                Enjoy unlimited signatures, premium templates, and advanced export during your trial period.
              </p>
            </div>
          </div>
        </div>

        {/* Manage / Upgrade CTA */}
        <div className="mt-4">
          <Link
            href="/pricing?from=sidebar"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] py-2.5 px-4 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-95 cursor-pointer text-center"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            <span>View Pro Plans</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#E1E6EF] bg-white p-6 shadow-xs">
      {/* Header: matches the other Settings cards (icon tile, title, subtitle, divider) */}
      <div className="flex items-start justify-between gap-3 border-b border-[#F1F5F9] pb-5">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#245FD4]">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M2 10h20" />
            </svg>
          </div>
          <div className="min-w-0">
            <h2
              className="text-[18px] font-semibold text-[#172238] leading-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Plan &amp; usage
            </h2>
            <p
              className="mt-1 text-[13px] leading-snug text-[#6B7280]"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Your current plan and limits.
            </p>
          </div>
        </div>
        <span
          className="mt-0.5 inline-flex h-[22px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 text-[11px] font-semibold leading-none text-[#245FD4]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          Free plan
        </span>
      </div>

      {/* Price line */}
      <div className="mt-5 flex items-baseline gap-1 py-1">
        <span
          className="text-[26px] font-bold text-[#172238] leading-none"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          $0
        </span>
        <span
          className="text-[13px] text-[#6B7280]"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          / forever
        </span>
      </div>

      {/* Usage line */}
      <div className="mt-4 flex items-center justify-between text-xs">
        <span
          className="text-[#6B7280]"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          Saved signatures
        </span>
        <span
          className="font-bold text-[#172238]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {signatures} / {signatureLimit}
        </span>
      </div>

      {/* Progress bar */}
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-[#245FD4] transition-all duration-300"
          style={{ width: `${percentUsed}%` }}
        />
      </div>

      {/* Explanatory text */}
      <p
        className="mt-4 text-[12px] leading-relaxed text-[#6B7280]"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Premium is coming soon. Join the waitlist for more room to create.
      </p>

      {/* Join the waitlist button */}
      <div className="mt-4">
        {isWaitlisted ? (
          <button
            type="button"
            disabled
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-100 py-2.5 px-4 text-xs font-semibold text-slate-500 cursor-not-allowed"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>You are on the waitlist</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onJoinWaitlist}
            disabled={isJoiningWaitlist}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#022977] py-2.5 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-opacity-95 active:scale-95 disabled:opacity-60"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            {isJoiningWaitlist ? (
              <>
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Joining...</span>
              </>
            ) : (
              <span>Join the waitlist</span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
