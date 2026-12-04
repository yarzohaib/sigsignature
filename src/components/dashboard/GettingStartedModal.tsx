"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { getSignatureRepository } from "@/lib/signatures/repository";
import { getLifetimeSignatureCount } from "@/lib/signatures/lifetimeTracker";
import {
  ONBOARDING_EVENT,
  OPEN_ONBOARDING_EVENT,
  getOnboardingFlags,
  hasAcknowledgedOnboarding,
  markOnboardingSeen,
  markOnboardingCompleted,
  markOnboardingStep,
  type OnboardingFlags,
} from "@/lib/onboarding";

type Step = {
  id: "account" | "create" | "export" | "install" | "ready";
  label: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  manualLabel?: string;
  onManual?: () => void;
  complete: boolean;
  icon: React.ReactNode;
  featureIcon: React.ReactNode;
};

const headingFont = { fontFamily: "var(--font-montserrat), Montserrat, sans-serif" };
const bodyFont = { fontFamily: "var(--font-commissioner), Commissioner, sans-serif" };

const svg = {
  className: "h-4 w-4",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const Icons = {
  // Checkmark for completed steps / Account
  check: (
    <svg {...svg} strokeWidth={2.5}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  // Pen nib for Create (matches vector pen tool in screenshot)
  create: (
    <svg {...svg}>
      <path d="M12 5l7 7 3-3-7-7-3 3z" />
      <path d="M18 11l-1.5 7.5L2 22l3.5-14.5L13 6l5 5z" />
      <path d="M2 22l7.586-7.586" />
      <circle cx="11" cy="13" r="1.5" />
    </svg>
  ),
  createLarge: (
    <svg {...svg} className="h-6 w-6">
      <path d="M12 5l7 7 3-3-7-7-3 3z" />
      <path d="M18 11l-1.5 7.5L2 22l3.5-14.5L13 6l5 5z" />
      <path d="M2 22l7.586-7.586" />
      <circle cx="11" cy="13" r="1.5" />
    </svg>
  ),
  // Download tray for Export
  export: (
    <svg {...svg}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  exportLarge: (
    <svg {...svg} className="h-6 w-6">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  // Envelope for Install
  install: (
    <svg {...svg}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  installLarge: (
    <svg {...svg} className="h-6 w-6">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  // Circle check for Finish
  finish: (
    <svg {...svg}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="16 9 10 15 7 12" />
    </svg>
  ),
  finishLarge: (
    <svg {...svg} className="h-6 w-6">
      <circle cx="12" cy="12" r="10" />
      <polyline points="16 9 10 15 7 12" />
    </svg>
  ),
  // Account icon large
  accountLarge: (
    <svg {...svg} className="h-6 w-6">
      <polyline points="20 6 9 17 4 12" strokeWidth={2.5} />
    </svg>
  ),
  // Close X
  close: (
    <svg {...svg} className="h-5 w-5">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  // Arrow right
  arrowRight: (
    <svg {...svg} className="h-4 w-4">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
};

type Props = {
  /** Id (or email) of the logged in user. The "seen" flag is stored per user. */
  userId: string;
};

export default function GettingStartedModal({ userId }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signatureCount, setSignatureCount] = useState(0);
  const [flags, setFlags] = useState<OnboardingFlags>({ exported: false, installed: false });
  const [selectedStepIndex, setSelectedStepIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const loadFlags = useCallback(() => setFlags(getOnboardingFlags(userId)), [userId]);

  const loadCount = useCallback(async () => {
    try {
      const list = await getSignatureRepository().list();
      setSignatureCount(list.length);
      return list.length;
    } catch {
      return null;
    }
  }, []);

  const hasSignature = signatureCount > 0;
  const exported = hasSignature && flags.exported;
  const installed = exported && flags.installed;

  const steps: Step[] = useMemo(
    () => [
      {
        id: "account",
        label: "Account",
        title: "Account created",
        description: "Your account is set up and verified.",
        ctaLabel: "Get Started",
        href: "/templates?from=sidebar",
        complete: true,
        icon: Icons.check,
        featureIcon: Icons.accountLarge,
      },
      {
        id: "create",
        label: "Create",
        title: "Create your email signature",
        description: "Choose a professionally designed template or build your own signature from scratch.",
        ctaLabel: "Get Started",
        href: "/templates?from=sidebar",
        complete: hasSignature,
        icon: Icons.create,
        featureIcon: Icons.createLarge,
      },
      {
        id: "export",
        label: "Export",
        title: "Copy & export your signature",
        description: "Copy the HTML or download an image of your signature.",
        ctaLabel: "Export signature",
        href: "/signatures",
        complete: exported,
        icon: Icons.export,
        featureIcon: Icons.exportLarge,
      },
      {
        id: "install",
        label: "Install",
        title: "Install in your email client",
        description: "Paste it into Gmail, Outlook, Apple Mail or another email client.",
        ctaLabel: "See setup guide",
        href: "/help?from=sidebar",
        manualLabel: "I've pasted it",
        onManual: () => markOnboardingStep("installed", true, userId),
        complete: installed,
        icon: Icons.install,
        featureIcon: Icons.installLarge,
      },
      {
        id: "ready",
        label: "Finish",
        title: "You're all set!",
        description: "Every email you send now looks professional. Create more signatures or manage your team.",
        ctaLabel: "Go to dashboard",
        href: "/dashboard",
        complete: installed,
        icon: Icons.finish,
        featureIcon: Icons.finishLarge,
      },
    ],
    [hasSignature, exported, installed]
  );

  const completed = steps.filter((s) => s.complete).length;
  const allDone = completed === steps.length;
  const currentIndex = steps.findIndex((s) => !s.complete);
  const defaultIndex = currentIndex === -1 ? 4 : currentIndex;

  const activeIndex = selectedStepIndex !== null ? selectedStepIndex : defaultIndex;
  const activeStep = steps[activeIndex] || steps[defaultIndex];

  // User explicitly skips or closes the modal: snooze for this session
  const handleDismiss = useCallback(() => {
    if (allDone) {
      markOnboardingCompleted(userId);
    } else {
      try {
        sessionStorage.setItem("sig_onboarding_snoozed", "1");
      } catch {
        // ignore storage errors
      }
      markOnboardingSeen(userId);
    }
    setOpen(false);
  }, [userId, allDone]);

  // User clicks the CTA action (e.g. "Get Started" or "Export signature"):
  // Close temporarily to let user perform the action without snoozing.
  // Once they finish or navigate back to /dashboard or /signatures, it automatically re-opens!
  const handleActionClick = useCallback(() => {
    if (allDone) {
      markOnboardingCompleted(userId);
    }
    setOpen(false);
  }, [userId, allDone]);

  // Auto-open logic: re-opens on hub pages (/dashboard, /signatures) whenever onboarding is pending
  useEffect(() => {
    let alive = true;
    let timer: NodeJS.Timeout | null = null;

    const checkAutoOpen = async () => {
      loadFlags();
      const count = await loadCount();
      if (!alive || count === null) return;

      // If user has already acknowledged and completed all onboarding steps, never auto open
      if (hasAcknowledgedOnboarding(userId)) {
        return;
      }

      // The guide is only an automatic welcome for users who have not created
      // any signatures yet. Lifetime count also covers signatures later deleted.
      if (count > 0 || getLifetimeSignatureCount(userId) > 0) {
        return;
      }

      let isSnoozed = false;
      try {
        isSnoozed = sessionStorage.getItem("sig_onboarding_snoozed") === "1";
      } catch {
        // ignore storage errors
      }

      // Automatically re-open on hub pages (/dashboard and /signatures)
      const isHubPage = pathname === "/dashboard" || pathname === "/signatures";
      if (isHubPage && !isSnoozed) {
        timer = setTimeout(() => {
          if (alive) {
            setSelectedStepIndex(null);
            setOpen(true);
          }
        }, 300);
      }
    };

    checkAutoOpen();

    // When flags change (e.g. exported or installed), clear any snooze and re-evaluate
    const onFlags = () => {
      loadFlags();
      try {
        sessionStorage.removeItem("sig_onboarding_snoozed");
      } catch {
        // ignore
      }
      checkAutoOpen();
    };

    // When signature count updates (e.g. signature created & saved), clear snooze and auto-open
    const onCount = () => {
      try {
        sessionStorage.removeItem("sig_onboarding_snoozed");
      } catch {
        // ignore
      }
      checkAutoOpen();
    };

    // When opened manually via profile menu "Setup Guide"
    const onReopen = () => {
      try {
        sessionStorage.removeItem("sig_onboarding_snoozed");
      } catch {
        // ignore
      }
      loadFlags();
      loadCount();
      setSelectedStepIndex(null);
      setOpen(true);
    };

    window.addEventListener(ONBOARDING_EVENT, onFlags);
    window.addEventListener("sig_count_update", onCount);
    window.addEventListener(OPEN_ONBOARDING_EVENT, onReopen);

    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      window.removeEventListener(ONBOARDING_EVENT, onFlags);
      window.removeEventListener("sig_count_update", onCount);
      window.removeEventListener(OPEN_ONBOARDING_EVENT, onReopen);
    };
  }, [userId, pathname, loadFlags, loadCount]);

  // Escape to close, lock page scroll, move focus into the dialog
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, handleDismiss]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="onboarding-overlay"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1220]/55 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleDismiss();
          }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="onboarding-title"
            tabIndex={-1}
            className="relative w-full max-w-[580px] rounded-[24px] bg-white p-6 sm:p-8 shadow-2xl outline-none"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {/* Close Button on top-right */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close"
              className="absolute top-6 right-6 flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
            >
              {Icons.close}
            </button>

            {/* Header: Title and subtitle (NO LOGO on this popup as requested) */}
            <div className="pr-8">
              <h2
                id="onboarding-title"
                className="text-[24px] font-bold tracking-tight text-[#0F172A] leading-tight"
                style={headingFont}
              >
                Let&apos;s get you started.
              </h2>
              <p className="mt-1.5 text-[14px] text-[#64748B]" style={bodyFont}>
                Set up your professional email signature in just a few simple steps.
              </p>
            </div>

            {/* Horizontal Stepper Progress */}
            <div className="relative mt-8 mb-6">
              {/* Connecting line track behind the circles */}
              <div className="absolute top-[18px] left-[18px] right-[18px] h-[2px] -translate-y-1/2 flex pointer-events-none">
                {steps.slice(0, 4).map((_, i) => {
                  const isPassed = i < defaultIndex;
                  return (
                    <div
                      key={i}
                      className={`flex-1 h-full transition-colors duration-300 ${
                        isPassed ? "bg-[#245FD4]" : "bg-[#E2E8F0]"
                      }`}
                    />
                  );
                })}
              </div>

              {/* 5 Step Nodes */}
              <ol className="relative z-10 flex items-start justify-between">
                {steps.map((step, idx) => {
                  const isDone = step.complete;
                  const isCurrent = idx === defaultIndex;
                  const isSelected = idx === activeIndex;

                  return (
                    <li
                      key={step.id}
                      className={`group flex flex-col items-center cursor-pointer select-none`}
                      onClick={() => setSelectedStepIndex(idx)}
                      aria-current={isCurrent ? "step" : undefined}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 ease-out transform-gpu will-change-transform group-hover:scale-105 hover:scale-105 ${
                          isDone
                            ? "bg-[#245FD4] text-white shadow-xs"
                            : isCurrent || isSelected
                            ? "bg-[#EFF6FF] border-[1.5px] border-[#245FD4] text-[#245FD4] shadow-[0_0_14px_rgba(36,95,212,0.25)]"
                            : "bg-[#F1F5F9] border border-[#E2E8F0] text-[#94A3B8]"
                        }`}
                      >
                        {isDone ? Icons.check : step.icon}
                      </span>
                      <span
                        className={`mt-2 text-[12px] transition-colors ${
                          isCurrent || isSelected
                            ? "font-bold text-[#245FD4]"
                            : isDone
                            ? "font-medium text-[#64748B]"
                            : "font-medium text-[#94A3B8]"
                        }`}
                        style={bodyFont}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Active Step Feature Card */}
            <div className="rounded-[16px] bg-[#F8FAFC] border border-[#F1F5F9] p-4.5 sm:p-5 flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#EFF6FF] text-[#245FD4]">
                {activeStep.featureIcon}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[15px] font-bold text-[#0F172A]" style={headingFont}>
                  {activeStep.title}
                </h3>
                <p className="mt-0.5 text-[13px] leading-[18px] text-[#64748B]" style={bodyFont}>
                  {activeStep.description}
                </p>
              </div>
            </div>

            {/* Bottom Actions Footer */}
            <div className="mt-6 flex items-center justify-between">
              <Link
                href={activeStep.href}
                onClick={handleActionClick}
                className="inline-flex items-center justify-center gap-1.5 rounded-[12px] bg-gradient-to-r from-[#1746B3] to-[#0E3594] hover:from-[#133C9C] hover:to-[#0B2A75] px-6 py-2.5 text-[14px] font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:shadow-lg cursor-pointer"
                style={bodyFont}
              >
                <span>{activeStep.ctaLabel}</span>
                {Icons.arrowRight}
              </Link>

              <div className="flex items-center gap-3">
                {activeStep.manualLabel && activeStep.onManual && !activeStep.complete && (
                  <button
                    type="button"
                    onClick={activeStep.onManual}
                    className="text-[13px] font-medium text-[#245FD4] hover:underline cursor-pointer"
                    style={bodyFont}
                  >
                    {activeStep.manualLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="text-[13px] font-medium text-[#64748B] hover:text-[#0F172A] transition cursor-pointer"
                  style={bodyFont}
                >
                  {allDone ? "Close" : "Skip for now"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
