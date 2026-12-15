"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { getStoredUser, getStoredToken } from "@/app/lib/auth";
import ReferralModal from "@/components/common/ReferralModal";

function CheckCircleIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="9" stroke="#93C5FD" strokeWidth="1.5" />
      <path
        d="M6.5 10.2L8.8 12.5L13.5 7.8"
        stroke="#245FD4"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PricingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromSidebar = searchParams.get("from") === "sidebar";
  const [premiumToast, setPremiumToast] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [isFreePlanUser, setIsFreePlanUser] = useState(false);
  const [isProTrialActive, setIsProTrialActive] = useState(false);
  const [proTrialUntilDate, setProTrialUntilDate] = useState<string | null>(null);
  const [isReferralOpen, setIsReferralOpen] = useState(false);

  useEffect(() => {
    function checkAuth() {
      const user = getStoredUser();
      const token = getStoredToken();
      const isPro = Boolean(
        user?.isProTrialActive ||
        (user?.proTrialUntil && new Date(user.proTrialUntil).getTime() > Date.now())
      );
      setIsProTrialActive(isPro);
      setProTrialUntilDate(user?.proTrialUntil || null);
      setIsFreePlanUser(Boolean((user || token) && !isPro));
    }
    checkAuth();
    window.addEventListener("sig_user_update", checkAuth);
    window.addEventListener("storage", checkAuth);
    return () => {
      window.removeEventListener("sig_user_update", checkAuth);
      window.removeEventListener("storage", checkAuth);
    };
  }, []);

  function handleGoPremium() {
    const user = getStoredUser();
    const token = getStoredToken();
    if (!user && !token) {
      router.push("/login?redirect=/pricing");
      return;
    }

    if (isProTrialActive) {
      setPremiumToast("Your Pro trial is active.");
      setTimeout(() => setPremiumToast(null), 4000);
      return;
    }

    // Offer the referral flow when the account has no prior Pro trial.
    const hasAvailed = Boolean(
      user?.isProTrialActive ||
      user?.proTrialUntil ||
      (user?.referralCount && user.referralCount > 0)
    );

    if (!hasAvailed) {
      setIsReferralOpen(true);
      return;
    }

    setPremiumToast("Paid Pro checkout is currently unavailable.");
    setTimeout(() => {
      setPremiumToast(null);
    }, 4000);
  }

  const formattedTrialExpiration = (() => {
    if (!proTrialUntilDate) return null;
    try {
      const d = new Date(proTrialUntilDate);
      if (isNaN(d.getTime())) return null;
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch {
      return null;
    }
  })();

  return (
    <div className="flex w-full flex-1 flex-col justify-start bg-transparent">
      {/* Toast Notification */}
      {premiumToast && (
        <div className="toast-mobile-top fixed top-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 shadow-lg animate-in slide-in-from-top duration-200">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#245FD4]">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p
            className="text-xs sm:text-sm font-medium text-[#1E293B]"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {premiumToast}
          </p>
          <button
            type="button"
            onClick={() => setPremiumToast(null)}
            className="text-slate-400 hover:text-slate-600 ml-2 cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      <main
        className={`flex w-full flex-1 flex-col justify-start gap-6 px-4 py-6 sm:px-6 sm:py-7 sm:gap-8 lg:px-8 lg:py-8 ${
          fromSidebar
            ? "w-full xl:px-10 2xl:px-12"
            : "mx-auto max-w-[1440px] xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]"
        }`}
      >
        {/* Top Heading Section */}
        <div className="w-full text-left shrink-0 mb-2 sm:mb-4">
          <h1
            className="text-2xl sm:text-3xl lg:text-[32px] font-semibold text-[#101828] tracking-tight"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            Choose Your Package.
          </h1>
          <p
            className="mt-1.5 text-[14px] sm:text-[15px] text-[#64748B] max-w-xl leading-relaxed"
            style={{
              fontFamily: "var(--font-commissioner), Commissioner, sans-serif",
            }}
          >
            Create email signatures on Basic or earn temporary Pro access through referrals.
          </p>

          {/* 1 Month Free Referral Callout Banner */}
          {!isProTrialActive && (
            <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-blue-200/90 bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-blue-50/90 p-3.5 sm:p-4 text-xs sm:text-sm text-slate-800 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white shadow-2xs text-[#245FD4] shrink-0">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                  </svg>
                </span>
                <div>
                  <span className="font-bold text-[#1E293B]">Earn 30 days of Pro</span>
                  <span className="text-[#64748B] ml-1.5 hidden sm:inline">A qualifying referral unlocks Pro without payment details.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const user = getStoredUser();
                  const token = getStoredToken();
                  if (!user && !token) {
                    router.push("/signup?redirect=/pricing");
                    return;
                  }
                  setIsReferralOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 cursor-pointer shrink-0 whitespace-nowrap"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                <span>Invite a colleague</span>
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Plans Container: Fixed-size cards centered on wide screens */}
        <div className="mx-auto grid w-full max-w-[1080px] grid-cols-1 items-stretch gap-8 pt-1 lg:grid-cols-2 lg:gap-10 xl:gap-12">
              {/* Basic Plan Card */}
              <div
                className="mx-auto flex w-full max-w-[495px] flex-col justify-start rounded-[24px] border border-[#E2E8F0] bg-white"
                style={{
                  width: "100%",
                  maxWidth: "495px",
                  minHeight: "540px",
                  padding: "26.5px",
                  borderRadius: "24.28px",
                }}
              >
                <div className="flex h-full w-full flex-col">
                  {/* Title */}
                  <h2
                    className="text-[20px] font-semibold text-[#101828]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Basic
                  </h2>

                  {/* Price */}
                  <div className="mt-2.5 flex items-baseline gap-1.5">
                    <span
                      className="text-[42px] font-bold text-[#101828] leading-none tracking-tight"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      $0
                    </span>
                    <span
                      className="text-[14px] text-[#64748B]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      /month
                    </span>
                  </div>

                  {/* Subtitle */}
                  <p
                    className="mt-2 text-[14px] text-[#64748B]"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Try us out first
                  </p>

                  {/* Button */}
                  <div className="mt-6">
                    {isProTrialActive ? (
                      <div
                        className="w-full h-[46px] rounded-full bg-[#F1F5F9] text-[#64748B] text-[14px] sm:text-[15px] font-semibold flex items-center justify-center select-none cursor-default"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Included in Pro
                      </div>
                    ) : isFreePlanUser ? (
                      <Link
                        href="/dashboard"
                        className="w-full h-[46px] rounded-full bg-[#F1F5F9] text-[#101828] text-[14px] sm:text-[15px] font-semibold flex items-center justify-center transition-colors hover:bg-[#E2E8F0]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Current Plan
                      </Link>
                    ) : (
                      <Link
                        href="/signup?redirect=/pricing"
                        className="w-full h-[46px] rounded-full bg-[#F1F5F9] text-[#101828] text-[14px] sm:text-[15px] font-semibold flex items-center justify-center transition-colors hover:bg-[#E2E8F0]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Get Started
                      </Link>
                    )}
                  </div>

                  {/* Horizontal Divider Line */}
                  <div className="w-full border-t border-[#F1F5F9] mt-6" />

                  {/* Bullets with slightly reduced, cohesive spacing */}
                  <ul
                    className="mt-6 flex flex-col gap-3.5 sm:gap-[18px]"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    {[
                      "Up to 3 personal email signature creations",
                      "3 Team member signatures",
                      "Standard minimalist & corporate templates",
                      "1-Click HTML & webmail copy export",
                      "Gmail, Outlook & Apple Mail install support",
                      "Standard community & Help Center support",
                    ].map((feature) => (
                      <li key={feature} className="flex items-center gap-3">
                        <CheckCircleIcon />
                        <span className="text-[13.5px] sm:text-[14px] text-[#475467] leading-snug">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Pro Plan Card */}
              <div
                className="relative mx-auto flex w-full max-w-[495px] flex-col"
                style={{
                  width: "100%",
                  maxWidth: "495px",
                  minHeight: "540px",
                  padding: "3px",
                  borderRadius: "24.28px",
                  background:
                    "conic-gradient(from 225deg at 50% 50%, #245FD4 0%, #A8CDFC 12%, #2457F0 25%, #89ADFF 37%, #6B8BFF 50%, #2A74FF 62%, #6898F2 75%, #3F72D0 87%, #5389FF 95%, #245FD4 100%)",
                }}
              >
                {/* Paid checkout status */}
                <div className="absolute -top-[14px] left-1/2 -translate-x-1/2 z-10 inline-flex items-center rounded-full bg-[#133E9A] px-5 py-1.5 shadow-md whitespace-nowrap">
                  <span
                    className="text-[12px] font-semibold text-white tracking-wide"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Paid checkout coming soon
                  </span>
                </div>

                <div
                  className="flex h-full w-full flex-col justify-start bg-white"
                  style={{
                    height: "100%",
                    minHeight: "534px",
                    padding: "23.5px",
                    borderRadius: "21.28px",
                  }}
                >
                  <div className="flex h-full w-full flex-col">
                    {/* Title */}
                    <h2
                      className="text-[20px] font-semibold text-[#101828]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Pro
                    </h2>

                    {/* Price */}
                    <div className="mt-2.5 flex items-baseline gap-1.5">
                      <span
                        className="text-[42px] font-bold text-[#101828] leading-none tracking-tight"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        $10
                      </span>
                      <span
                        className="text-[14px] text-[#64748B]"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        /month
                      </span>
                    </div>

                    {/* Subtitle */}
                    <p
                      className="mt-2 text-[14px] text-[#64748B]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Good for small businesses and pro users
                    </p>

                    {/* Button */}
                    <div className="mt-6">
                      {isProTrialActive ? (
                        <div className="flex flex-col items-center gap-1.5">
                          <div
                            className="w-full h-[46px] rounded-full bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white text-[14px] sm:text-[15px] font-semibold flex items-center justify-center shadow-xs"
                            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                          >
                            <span className="flex items-center gap-1.5">
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>Active Trial</span>
                            </span>
                          </div>
                          {formattedTrialExpiration && (
                            <span
                              className="text-[11.5px] font-medium text-[#245FD4]"
                              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                            >
                              Valid through {formattedTrialExpiration}
                            </span>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleGoPremium}
                          className="w-full h-[46px] rounded-full bg-[#245FD4] text-white text-[14px] sm:text-[15px] font-semibold flex items-center justify-center cursor-pointer transition hover:opacity-95"
                          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                        >
                          Explore Pro access
                        </button>
                      )}
                    </div>

                    {/* Horizontal Divider Line */}
                    <div className="w-full border-t border-[#F1F5F9] mt-6" />

                    {/* Bullets with slightly reduced, cohesive spacing */}
                    <ul
                      className="mt-6 flex flex-col gap-3.5 sm:gap-[18px]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      {[
                        "Unlimited personal signatures",
                        "Unlimited team workspace signatures",
                        "Full access to all premium templates",
                        "2x Retina high-DPI logo CDN hosting",
                        "Outlook MSO Compiler (Zero distortion)",
                        "Priority email & dedicated fast support",
                      ].map((feature) => (
                        <li key={feature} className="flex items-center gap-3">
                          <CheckCircleIcon />
                          <span className="text-[13.5px] sm:text-[14px] text-[#475467] leading-snug">
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Support and community */}
            <div className="mx-auto mt-4 mb-4 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-slate-600 font-body text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[#245FD4]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-.874-.993l.635-1.636A7.838 7.838 0 013 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                </svg>
                <span className="font-medium text-slate-700">24/7 Live support</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[#245FD4]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
                <span className="font-medium text-slate-700">10k+ users globally</span>
              </div>
            </div>

            {/* Questions, answered */}
            <section
              className="w-full shrink-0 mt-6 sm:mt-8 lg:mt-10 mb-6 sm:mb-8"
              aria-labelledby="pricing-faq-heading"
            >
              <div className="mb-6">
                <h2
                  id="pricing-faq-heading"
                  className="text-2xl sm:text-3xl lg:text-[32px] font-semibold text-[#101828] tracking-tight"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Questions, answered.
                </h2>
                <p
                  className="mt-1.5 text-[14px] sm:text-[15px] text-[#64748B] max-w-xl leading-relaxed"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Helpful details to make choosing your plan feel easy.
                </p>
              </div>

              <div className="border-t border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                {[
                  {
                    number: "01",
                    question: "Can I buy Pro now?",
                    answer:
                      "Paid Pro checkout is currently unavailable. Eligible accounts can earn temporary Pro access through a qualifying referral.",
                  },
                  {
                    number: "02",
                    question: "How many personal signatures can I create on Basic?",
                    answer:
                      "The standard Basic allowance is up to three personal email signature creations per account. Duplicates count toward that limit. Deleting a signature does not restore a slot.",
                  },
                  {
                    number: "03",
                    question: "What happens when my trial ends?",
                    answer:
                      "Your account returns to Basic limits for future use. Signatures already installed in your email client stay there.",
                  },
                  {
                    number: "04",
                    question: "Who can manage account settings?",
                    answer:
                      "Sign in to manage your own account settings. Team owners can manage members and the team signature from their workspace.",
                  },
                  {
                    number: "05",
                    question: "How many team member signatures are included?",
                    answer:
                      "The standard Basic team allowance is up to three team member signatures. Pro access removes that plan limit while it is active.",
                  },
                  {
                    number: "06",
                    question: "How do I earn a Pro trial?",
                    answer:
                      "Share your referral link with a colleague. A qualifying referral adds 30 days of Pro access when the invited user completes signup and verification.",
                  },
                  {
                    number: "07",
                    question: "Do I need to cancel my referral trial?",
                    answer:
                      "The trial expires automatically. It requires no payment details and creates no recurring charge.",
                  },
                  {
                    number: "08",
                    question: "Which email clients can I use?",
                    answer:
                      "You can export your signature for use in email clients such as Gmail, Microsoft Outlook and Apple Mail. Rendering and installation steps vary by client.",
                  },
                  {
                    number: "09",
                    question: "How do you protect my data?",
                    answer: (
                      <span>
                        See our <Link href="/privacy#security" className="font-semibold text-brand underline underline-offset-2">Privacy Policy</Link>{" "}
                        for information about security, data handling and your choices.
                      </span>
                    ),
                  },
                ].map((item, index) => {
                  const isOpen = openFaq === index;
                  const answerId = `pricing-faq-answer-${index}`;
                  const questionId = `pricing-faq-question-${index}`;

                  return (
                    <article key={item.number} className="py-4 sm:py-5">
                      <button
                        id={questionId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={answerId}
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                        className="group flex w-full items-start justify-between gap-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4] focus-visible:ring-offset-2 rounded-lg cursor-pointer"
                      >
                        <div className="flex items-start gap-4 sm:gap-6 min-w-0 pr-2">
                          <span
                            className="text-[14px] sm:text-[15px] font-medium text-[#94A3B8] shrink-0 pt-0.5"
                            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                          >
                            {item.number}
                          </span>
                          <h3
                            className="text-[15px] sm:text-[16px] lg:text-[17px] font-semibold text-[#101828] leading-snug"
                            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                          >
                            {item.question}
                          </h3>
                        </div>

                        <div className="shrink-0 pt-0.5">
                          <div
                            className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-all duration-300 ease-out ${
                              isOpen
                                ? "bg-[#245FD4] text-white shadow-xs scale-100"
                                : "bg-white text-[#94A3B8] border border-[#E2E8F0] shadow-2xs group-hover:bg-[#EFF6FF] group-hover:text-[#245FD4] group-hover:border-[#C8D8FA]"
                            }`}
                          >
                            {isOpen ? (
                              <svg
                                className="h-3 w-3 stroke-[3]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
                              </svg>
                            ) : (
                              <svg
                                className="h-3 w-3 stroke-[2.5]"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                              </svg>
                            )}
                          </div>
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={answerId}
                            role="region"
                            aria-labelledby={questionId}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            <div className="pt-3 sm:pt-3.5 pl-8 sm:pl-12 pr-4 text-xs sm:text-sm text-[#475467] leading-relaxed">
                              {item.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </article>
                  );
                })}
              </div>
            </section>
          </main>

      {/* Referral Modal */}
      <ReferralModal
        isOpen={isReferralOpen}
        onClose={() => setIsReferralOpen(false)}
      />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={null}>
      <PricingContent />
    </Suspense>
  );
}
