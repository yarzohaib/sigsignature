"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import { updateConsentMode } from "@/lib/analytics/events";

const CONSENT_STORAGE_KEY = "sig_cookie_consent_v1";

interface CookieCategoryRow {
  number: string;
  category: string;
  whatItMayDo: string;
  yourControl: string;
}

const cookieCategories: CookieCategoryRow[] = [
  {
    number: "01",
    category: "Essential",
    whatItMayDo: "Maintain a secure session, protect the service and support core account functions.",
    yourControl: "Required where strictly necessary.",
  },
  {
    number: "02",
    category: "Preferences",
    whatItMayDo: "Remember non-essential settings to make a return visit more convenient.",
    yourControl: "Optional. Enable or withdraw consent.",
  },
  {
    number: "03",
    category: "Analytics",
    whatItMayDo: "Measure page use and identify issues so the experience can be improved.",
    yourControl: "Optional. Enable or withdraw consent.",
  },
];

interface InfoCard {
  title: string;
  subtitle?: string;
  body: string;
  footerNotice?: string;
}

const infoCards: InfoCard[] = [
  {
    title: "Some last a visit.",
    subtitle: "Others remember more.",
    body: "Session cookies usually expire when you close your browser. Persistent cookies remain until they expire or you delete them. The final cookie inventory should specify a duration for each technology used.",
  },
  {
    title: "Know who places the cookie.",
    body: "First-party cookies are set by the site you visit. Third-party technologies may be set by external services. Any providers, purposes and privacy links should be identified before this policy is published.",
  },
  {
    title: "Change your mind.",
    subtitle: "Whenever you need.",
    body: "Use Cookie settings to revisit optional choices. Withdrawing consent does not affect processing that took place before withdrawal. You can also manage stored cookies in your browser.",
  },
  {
    title: "Manage cookies in your browser",
    body: "Open your browser settings and look for Privacy, Site data or Cookies. From there, you can remove stored cookies or block future ones.",
    footerNotice: "Blocking essential cookies may prevent sign-in or other core features from working correctly.",
  },
];

export default function CookiePolicyPage() {
  const [preferencesEnabled, setPreferencesEnabled] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (saved === "all") {
      setPreferencesEnabled(true);
      setAnalyticsEnabled(true);
    } else if (saved === "essential") {
      setPreferencesEnabled(false);
      setAnalyticsEnabled(false);
    } else if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null) {
          setPreferencesEnabled(Boolean(parsed.preferences));
          setAnalyticsEnabled(Boolean(parsed.analytics));
        }
      } catch {
        // Fallback default
      }
    }
  }, []);

  const handleSavePreferences = () => {
    const consentPayload = {
      essential: true,
      preferences: preferencesEnabled,
      analytics: analyticsEnabled,
    };

    if (preferencesEnabled && analyticsEnabled) {
      localStorage.setItem(CONSENT_STORAGE_KEY, "all");
      updateConsentMode(true);
    } else if (!preferencesEnabled && !analyticsEnabled) {
      localStorage.setItem(CONSENT_STORAGE_KEY, "essential");
      updateConsentMode(false);
    } else {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consentPayload));
      updateConsentMode(analyticsEnabled);
    }

    setSavedFeedback(true);
    setTimeout(() => {
      setSavedFeedback(false);
    }, 2800);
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

      <Navbar />

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: "Cookie Policy", url: "https://www.sigsignature.com/cookies" },
        ]}
      />

      <main className="flex-1">
        {/* HERO HEADER */}
        {/* Max width, horizontal padding, and alignment aligned directly with the Navbar logo */}
        <section className="pt-20 pb-8 sm:pt-10 sm:pb-10 lg:pt-12 lg:pb-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#022977] tracking-tight leading-[1.12]">
              Cookie Policy
            </h1>
            <p className="mt-3 font-body text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-2xl leading-relaxed">
              Learn what cookies do, why a website may use them, and how to choose the
              <br className="hidden sm:inline" />
              {" "}categories you are comfortable with.
            </p>
          </div>
        </section>

        {/* MAKE YOURSELF COMFORTABLE (PREFERENCES CARD) */}
        <section className="pb-12 sm:pb-16 lg:pb-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-6 sm:pb-8 border-b border-slate-100">
                <div className="max-w-2xl">
                  <h2 className="font-heading text-xl sm:text-2xl lg:text-[26px] font-semibold text-[#101828] tracking-tight">
                    Make yourself comfortable.
                  </h2>
                  <p className="font-body mt-1.5 text-xs sm:text-sm text-[#5A5A5A] leading-relaxed">
                    Choose optional cookies by category. Essential cookies remain enabled to keep the service working.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {savedFeedback && (
                    <span className="font-body text-xs sm:text-sm font-medium text-emerald-600 animate-in fade-in duration-200">
                      Preferences saved!
                    </span>
                  )}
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
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 sm:py-5">
                  <div>
                    <h3 className="font-heading text-sm sm:text-base font-semibold text-[#101828]">
                      Essential
                    </h3>
                    <p className="font-body mt-0.5 text-xs sm:text-[13px] text-[#5A5A5A]">
                      Security, sign-in and core functionality.
                    </p>
                  </div>
                  <span className="font-body inline-flex w-fit items-center rounded-full bg-slate-100 px-3.5 py-1 text-xs font-medium text-slate-600">
                    Always on
                  </span>
                </div>

                {/* Preferences */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 sm:py-5">
                  <div>
                    <h3 className="font-heading text-sm sm:text-base font-semibold text-[#101828]">
                      Preferences
                    </h3>
                    <p className="font-body mt-0.5 text-xs sm:text-[13px] text-[#5A5A5A]">
                      Remember choices such as display settings.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferencesEnabled}
                    onClick={() => setPreferencesEnabled((prev) => !prev)}
                    className={`font-body inline-flex w-fit items-center rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      preferencesEnabled
                        ? "bg-[#EFF6FF] text-[#245FD4] border border-[#BFDBFE]"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {preferencesEnabled ? "Optional: on" : "Optional: off"}
                  </button>
                </div>

                {/* Analytics */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-4 sm:py-5">
                  <div>
                    <h3 className="font-heading text-sm sm:text-base font-semibold text-[#101828]">
                      Analytics
                    </h3>
                    <p className="font-body mt-0.5 text-xs sm:text-[13px] text-[#5A5A5A]">
                      Help understand how the service is used.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={analyticsEnabled}
                    onClick={() => setAnalyticsEnabled((prev) => !prev)}
                    className={`font-body inline-flex w-fit items-center rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      analyticsEnabled
                        ? "bg-[#EFF6FF] text-[#245FD4] border border-[#BFDBFE]"
                        : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                    }`}
                  >
                    {analyticsEnabled ? "Optional: on" : "Optional: off"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* UNDERSTANDING COOKIES (TABLE / OVERVIEW) */}
        <section className="pb-12 sm:pb-16 lg:pb-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#022977] tracking-tight leading-[1.15]">
              Understanding cookies.
            </h2>
            <p className="font-body mt-3 text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-3xl leading-relaxed">
              Cookies are small text files stored on your device when you visit a website. They help websites recognize your browser, remember certain information, and provide specific functionality.
            </p>

            {/* Table / Breakdown */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/75">
                      <th className="font-heading py-3.5 px-4 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/4">
                        Category
                      </th>
                      <th className="font-heading py-3.5 px-4 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/2">
                        What it may do
                      </th>
                      <th className="font-heading py-3.5 px-4 sm:px-6 font-semibold uppercase tracking-wider text-[11px] text-slate-500 w-1/4">
                        Your control
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cookieCategories.map((item) => (
                      <tr key={item.number} className="transition hover:bg-slate-50/50">
                        <td className="py-4 sm:py-5 px-4 sm:px-6 align-top">
                          <span className="font-heading text-xs sm:text-sm font-semibold text-[#101828]">
                            {item.number} {item.category}
                          </span>
                        </td>
                        <td className="font-body py-4 sm:py-5 px-4 sm:px-6 text-[#5A5A5A] leading-relaxed align-top">
                          {item.whatItMayDo}
                        </td>
                        <td className="font-body py-4 sm:py-5 px-4 sm:px-6 text-[#5A5A5A] leading-relaxed align-top">
                          {item.yourControl}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* 4 GRID INFO CARDS */}
        <section className="pb-16 sm:pb-20 lg:pb-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch">
              {infoCards.map((card, idx) => (
                <div
                  key={idx}
                  className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-9 shadow-xs flex flex-col justify-between h-full"
                >
                  <div className="flex flex-col flex-1">
                    <div className="min-h-0 sm:min-h-[58px] lg:min-h-[68px] flex flex-col justify-start">
                      <h3 className="font-heading text-xl sm:text-2xl font-semibold text-[#022977] tracking-tight leading-snug">
                        {card.title}
                        {card.subtitle && (
                          <>
                            <br />
                            <span>{card.subtitle}</span>
                          </>
                        )}
                      </h3>
                    </div>
                    <p className="font-body mt-3 text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                      {card.body}
                    </p>
                  </div>

                  {card.footerNotice && (
                    <p className="font-body mt-4 text-xs sm:text-[13px] font-medium text-[#245FD4] leading-relaxed">
                      {card.footerNotice}
                    </p>
                  )}
                </div>
              ))}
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
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-[38px] font-bold tracking-tight text-white">
              Have questions about our terms?
            </h2>
            <p className="font-body mt-3 text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed">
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
            <p className="font-body mt-4 text-xs sm:text-sm text-white/60">
              We&apos;re happy to clarify anything you need.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
