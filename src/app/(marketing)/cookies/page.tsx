"use client";

import { useState } from "react";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import { saveTrackingConsent, useTrackingConsent } from "@/lib/analytics/consent";
import { toast } from "@/lib/toast";

const cookieInventory = [
  {
    name: "access_token",
    purpose: "Sig Signature API authentication cookie.",
    duration: "15 minutes",
  },
  {
    name: "refresh_token",
    purpose: "Sig Signature API cookie that renews a signed-in session.",
    duration: "7 days by default",
  },
  {
    name: "sig_token",
    purpose: "Sig Signature website cookie used to recognize a signed-in browser.",
    duration: "7 days",
  },
  {
    name: "sig_cookie_consent_v1",
    purpose: "Sig Signature local storage for your analytics choice.",
    duration: "Until changed or cleared",
  },
  {
    name: "Site and session storage",
    purpose: "Keeps sign-in state, recent app settings and editor information in your browser.",
    duration: "Until cleared by the app or browser, or the session ends for session storage",
  },
  {
    name: "_ga and _ga_*",
    purpose: "Google Analytics cookies used to distinguish browsers and keep session state after you allow analytics.",
    duration: "Up to 2 years by default",
  },
  {
    name: "Google Tag Manager",
    purpose: "Loads configured website measurement tags after you allow analytics.",
    duration: "Storage depends on the tags loaded",
  },
  {
    name: "Vercel Web Analytics",
    purpose: "Measures website traffic after you allow analytics. It uses a request-based identifier for aggregate statistics.",
    duration: "Visitor session identifiers are discarded after 24 hours",
  },
];

interface InfoCard {
  title: string;
  body: string;
  footerNotice?: string;
}

const infoCards: InfoCard[] = [
  {
    title: "Cookie lifetimes",
    body: "A sign-in cookie can expire before other website data. Browser settings let you clear stored cookies and local storage at any time.",
  },
  {
    title: "Analytics providers",
    body: "Google Analytics measures visits and interactions. Vercel Web Analytics measures traffic without cookies. The Privacy Policy describes how Sig Signature uses data.",
  },
  {
    title: "Change your choice",
    body: "Turn off Analytics and save to withdraw permission for future website measurement. You can clear previously stored analytics cookies in your browser.",
  },
  {
    title: "Manage cookies in your browser",
    body: "Open your browser settings and look for Privacy, Site data or Cookies. From there, you can remove stored cookies or block future ones.",
    footerNotice: "Blocking essential cookies may prevent sign-in or other core features from working correctly.",
  },
];

export default function CookiePolicyPage() {
  const consent = useTrackingConsent();
  const [analyticsChoice, setAnalyticsChoice] = useState<boolean | null>(null);
  const analyticsEnabled = analyticsChoice ?? consent === "analytics";

  const handleSavePreferences = () => {
    const withdrawing = consent === "analytics" && !analyticsEnabled;
    const saved = saveTrackingConsent(analyticsEnabled ? "analytics" : "essential");
    setAnalyticsChoice(null);

    if (!saved) {
      toast.info("Choice applied for this page. Your browser blocked saving it.");
      return;
    }

    if (withdrawing) {
      // Refresh this page to unload the third-party scripts already running in it.
      window.location.reload();
      return;
    }

    toast.success("Preferences saved!");
  };

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
      {/* Background ambient lighting matching design system */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden"
      >
        <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-50 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
        <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-50 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
      </div>

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: "Cookie Policy", url: "https://www.sigsignature.com/cookies" },
        ]}
      />

      <main className="flex-1">
        {/* HERO HEADER */}
        {/* Max width, horizontal padding, and alignment aligned directly with the Navbar logo */}
        <section className="pt-20 pb-8 sm:pt-24 sm:pb-10 lg:pt-12 lg:pb-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#022977] tracking-tight leading-[1.12]">
              Cookie Policy
            </h1>
            <p className="mt-3 font-body text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-2xl leading-relaxed">
              See which cookies and browser storage Sig Signature uses and choose whether to allow optional analytics.
            </p>
          </div>
        </section>

        {/* MAKE YOURSELF COMFORTABLE (PREFERENCES CARD) */}
        <section id="cookie-settings" className="scroll-mt-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-9 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 sm:pb-7 border-b border-slate-100">
                <div className="max-w-2xl">
                  <h2 className="font-heading text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#101828] tracking-tight">
                    Cookie settings
                  </h2>
                  <p className="font-body mt-1.5 text-xs sm:text-sm text-[#5A5A5A] leading-relaxed">
                    Essential storage keeps the service working. Choose whether to allow Google and Vercel website analytics.
                  </p>
                </div>

                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={handleSavePreferences}
                    className="font-heading inline-flex items-center justify-center rounded-full bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-6 py-2.5 sm:px-7 sm:py-3 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-98 cursor-pointer"
                  >
                    Save preferences
                  </button>
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-slate-100">
                {/* Essential */}
                <div className="flex items-center justify-between gap-3 py-4 sm:py-5">
                  <div className="pr-4">
                    <h3 className="font-heading text-sm sm:text-base font-semibold text-[#101828]">
                      Essential
                    </h3>
                    <p className="font-body mt-0.5 text-xs sm:text-[13px] text-[#5A5A5A]">
                      Security, sign-in and core functionality.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 shrink-0">
                    <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span>Always on</span>
                  </div>
                </div>

                {/* Analytics */}
                <div className="flex items-center justify-between gap-3 py-4 sm:py-5">
                  <div className="pr-4">
                    <h3 id="analytics-label" className="font-heading text-sm sm:text-base font-semibold text-[#101828]">
                      Analytics
                    </h3>
                    <p className="font-body mt-0.5 text-xs sm:text-[13px] text-[#5A5A5A]">
                      Measure website visits and interactions.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={analyticsEnabled}
                    aria-labelledby="analytics-label"
                    onClick={() => setAnalyticsChoice(!analyticsEnabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#245FD4] focus:ring-offset-2 ${
                      analyticsEnabled ? "bg-[#245FD4]" : "bg-slate-200"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        analyticsEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* UNDERSTANDING COOKIES (TABLE / OVERVIEW) */}
        <section className="py-8 sm:py-10 lg:py-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#022977] tracking-tight leading-[1.15]">
              Cookies and storage we use
            </h2>
            <p className="font-body mt-3 text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-3xl leading-relaxed">
              Essential storage supports your account and records your choice. Analytics services in the table load after you enable Analytics.
            </p>

            {/* Open Table Layout with Clean Horizontal Row Separator Lines */}
            <div className="mt-8 overflow-x-auto">
              <table className="w-full table-fixed text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC]">
                    <th scope="col" className="font-heading break-words py-3.5 px-2 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/4">
                      Name
                    </th>
                    <th scope="col" className="font-heading break-words py-3.5 px-2 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/2">
                      Purpose
                    </th>
                    <th scope="col" className="font-heading break-words py-3.5 px-2 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/4">
                      Duration
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 border-b border-slate-100">
                  {cookieInventory.map((item) => (
                    <tr key={item.name} className="transition hover:bg-slate-50/50">
                      <th scope="row" className="break-words px-2 py-5 text-left align-top sm:px-6 sm:py-6">
                        <span className="font-heading text-sm sm:text-[15px] font-bold text-[#022977] tracking-tight">
                          {item.name}
                        </span>
                      </th>
                      <td className="font-body break-words py-5 sm:py-6 px-2 sm:px-6 text-[#5A5A5A] leading-relaxed align-top">
                        {item.purpose}
                      </td>
                      <td className="font-body break-words py-5 sm:py-6 px-2 sm:px-6 text-[#5A5A5A] leading-relaxed align-top">
                        {item.duration}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4 GRID INFO MATRIX (2X2 SEPARATOR LINES LAYOUT) */}
        <section className="pt-6 sm:pt-8 lg:pt-10 pb-12 sm:pb-16 lg:pb-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 border-y border-slate-200/80">
              {/* Row 1, Col 1 */}
              <div className="px-4 py-6 sm:p-8 lg:p-10 flex flex-col justify-between md:border-b md:border-slate-200/80">
                <div className="flex flex-col flex-1">
                  <div className="min-h-0 sm:min-h-[64px] lg:min-h-[72px] flex flex-col justify-start">
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#022977] leading-snug">
                      {infoCards[0].title}
                    </h3>
                  </div>
                  <p className="font-body mt-4 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                    {infoCards[0].body}
                  </p>
                </div>
              </div>

              {/* Row 1, Col 2 */}
              <div className="px-4 py-6 sm:p-8 lg:p-10 flex flex-col justify-between md:border-b md:border-slate-200/80">
                <div className="flex flex-col flex-1">
                  <div className="min-h-0 sm:min-h-[64px] lg:min-h-[72px] flex flex-col justify-start">
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#022977] leading-snug">
                      {infoCards[1].title}
                    </h3>
                  </div>
                  <p className="font-body mt-4 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                    {infoCards[1].body}
                  </p>
                </div>
              </div>

              {/* Row 2, Col 1 */}
              <div className="px-4 py-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                <div className="flex flex-col flex-1">
                  <div className="min-h-0 sm:min-h-[64px] lg:min-h-[72px] flex flex-col justify-start">
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#022977] leading-snug">
                      {infoCards[2].title}
                    </h3>
                  </div>
                  <p className="font-body mt-4 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                    {infoCards[2].body}
                  </p>
                </div>
              </div>

              {/* Row 2, Col 2 */}
              <div className="px-4 py-6 sm:p-8 lg:p-10 flex flex-col justify-between">
                <div className="flex flex-col flex-1">
                  <div className="min-h-0 sm:min-h-[64px] lg:min-h-[72px] flex flex-col justify-start">
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#022977] leading-snug">
                      {infoCards[3].title}
                    </h3>
                  </div>
                  <p className="font-body mt-4 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                    {infoCards[3].body}
                  </p>
                </div>
                {infoCards[3].footerNotice && (
                  <p className="font-body mt-4 text-xs sm:text-[13px] font-medium text-[#245FD4] leading-relaxed">
                    {infoCards[3].footerNotice}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* BLUE CTA BANNER: "Have questions about our terms?" / cookies */}
        <section
          className="w-full text-white"
          style={{
            background:
              "linear-gradient(100.16deg, #245FD4 1.32%, #00359F 50.19%, #00143C 100%)",
          }}
        >
          <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20 xl:px-12 text-center 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-[38px] font-semibold text-white tracking-normal leading-snug">
              Have questions about our terms?
            </h2>
            <p className="font-body mt-3 text-sm sm:text-base text-white/85 max-w-xl mx-auto leading-relaxed">
              If you have questions about this Cookie Policy, our use of cookies, or the choices available to you, our team is here to help.
            </p>
            <div className="mt-6 flex justify-center">
              <Link
                href="/contact"
                className="font-heading inline-flex items-center justify-center rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#00359F] shadow-sm transition hover:bg-slate-50 hover:shadow-md active:scale-[0.98]"
              >
                Contact our team
              </Link>
            </div>
            <p className="font-body mt-4 text-xs sm:text-sm text-white/70">
              We&apos;re happy to clarify anything you need.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
