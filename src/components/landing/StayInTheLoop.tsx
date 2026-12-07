"use client";

import { useState, useEffect, useRef } from "react";
import Script from "next/script";
import { isValidEmail } from "@/lib/validation";
import { isValidTld } from "@/lib/tlds";

const KLAVIYO_COMPANY_ID = "W6emCj";
const KLAVIYO_LIST_ID = "R9WyB4";
const KLAVIYO_FORM_CLASS = "klaviyo-form-YuhRyw";

export function validateNewsletterEmail(emailStr: string): string | null {
  const trimmed = emailStr.trim();
  if (!trimmed) {
    return "Please enter your email address.";
  }
  if (trimmed.length > 100) {
    return "Email address cannot exceed 100 characters.";
  }
  if (/\s/.test(trimmed)) {
    return "Email address cannot contain spaces.";
  }
  if (!trimmed.includes("@")) {
    return "Email address must include an '@' symbol.";
  }
  const [localPart, domainPart] = trimmed.split("@");
  if (!localPart) {
    return "Please enter the username part before the '@'.";
  }
  if (!domainPart || !domainPart.includes(".")) {
    return "Please include a valid domain (e.g. name@company.com).";
  }
  const domainSegments = domainPart.split(".");
  const tld = domainSegments[domainSegments.length - 1];
  if (!tld || tld.length < 2) {
    return "Please enter a valid domain extension (e.g. .com, .org).";
  }
  if (!isValidTld(tld)) {
    return "Please enter a valid domain extension (e.g. .com, .org).";
  }
  if (!isValidEmail(trimmed)) {
    return "Please enter a valid email address.";
  }
  return null;
}

export default function StayInTheLoop() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDismissing, setIsDismissing] = useState(false);
  const dismissTimerRef = useRef<NodeJS.Timeout | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Klaviyo's onsite SDK is only needed once the visitor is near this form,
  // so it is not downloaded or executed during the initial page load.
  const [loadKlaviyo, setLoadKlaviyo] = useState(false);

  useEffect(() => {
    if (loadKlaviyo) return;
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") {
      setLoadKlaviyo(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLoadKlaviyo(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [loadKlaviyo]);

  // Auto-dismiss success confirmation after 4 to 5 seconds with smooth fade-out
  useEffect(() => {
    if (status === "success") {
      setIsDismissing(false);

      // Start fade out at 4.2 seconds
      dismissTimerRef.current = setTimeout(() => {
        setIsDismissing(true);
      }, 4200);

      // Fully reset to idle state at 4.6 seconds (400ms transition)
      resetTimerRef.current = setTimeout(() => {
        setStatus("idle");
        setIsDismissing(false);
      }, 4600);
    } else {
      setIsDismissing(false);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    }

    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, [status]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validationError = validateNewsletterEmail(email);

    if (validationError) {
      setStatus("error");
      setErrorMessage(validationError);
      return;
    }

    const trimmed = email.trim();
    setStatus("loading");
    setErrorMessage("");

    try {
      // 1. Push to Klaviyo onsite SDK / LearnQ if available
      if (typeof window !== "undefined") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const win = window as any;
        if (win.klaviyo && typeof win.klaviyo.push === "function") {
          win.klaviyo.push(["identify", { $email: trimmed, email: trimmed }]);
          win.klaviyo.push([
            "track",
            "Subscribed to Newsletter",
            { email: trimmed, source: "Footer Stay in the loop", form_id: "YuhRyw" },
          ]);
        }
        if (win._learnq && typeof win._learnq.push === "function") {
          win._learnq.push(["identify", { $email: trimmed, email: trimmed }]);
          win._learnq.push([
            "track",
            "Subscribed to Newsletter",
            { email: trimmed, source: "Footer Stay in the loop" },
          ]);
        }
        if (win._klOnsite && typeof win._klOnsite.push === "function") {
          win._klOnsite.push(["identify", { $email: trimmed, email: trimmed }]);
        }
      }

      // 2. Subscribe profile directly to Klaviyo List R9WyB4 via Client Subscriptions API
      await fetch(
        `https://a.klaviyo.com/client/subscriptions/?company_id=${KLAVIYO_COMPANY_ID}`,
        {
          method: "POST",
          headers: {
            revision: "2024-10-15",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            data: {
              type: "subscription",
              attributes: {
                profile: {
                  data: {
                    type: "profile",
                    attributes: {
                      email: trimmed,
                      properties: {
                        source: "Footer Stay in the loop",
                        form_id: "YuhRyw",
                        newsletter_subscriber: true,
                      },
                    },
                  },
                },
              },
              relationships: {
                list: {
                  data: {
                    type: "list",
                    id: KLAVIYO_LIST_ID,
                  },
                },
              },
            },
          }),
        }
      ).catch(() => {
        // Fallback gracefully if network restricts direct client API
      });

      // 3. Ingest custom profile attributes into Klaviyo Client Profiles API
      await fetch(
        `https://a.klaviyo.com/client/profiles/?company_id=${KLAVIYO_COMPANY_ID}`,
        {
          method: "POST",
          headers: {
            revision: "2024-10-15",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            data: {
              type: "profile",
              attributes: {
                email: trimmed,
                properties: {
                  source: "Footer Stay in the loop",
                  form_id: "YuhRyw",
                  newsletter_subscriber: true,
                  klaviyo_list_id: KLAVIYO_LIST_ID,
                },
              },
            },
          }),
        }
      ).catch(() => {
        // Fallback gracefully
      });

      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
      setErrorMessage("Something went wrong. Please try again.");
    }
  }

  return (
    <div ref={rootRef} className="w-full text-center" onFocusCapture={() => setLoadKlaviyo(true)}>
      {/* Klaviyo Script & Global Proxy Initialization (deferred until the form is near the viewport) */}
      {loadKlaviyo && (
        <>
          <Script
            id="klaviyo-init-proxy"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `!function(){if(!window.klaviyo){window._klOnsite=window._klOnsite||[];try{window.klaviyo=new Proxy({},{get:function(n,i){return"push"===i?function(){var n;(n=window._klOnsite).push.apply(n,arguments)}:function(){for(var n=arguments.length,o=new Array(n),w=0;w<n;w++)o[w]=arguments[w];var t="function"==typeof o[o.length-1]?o.pop():void 0,e=new Promise((function(n){window._klOnsite.push([i].concat(o,[function(i){t&&t(i),n(i)}]))}));return e}}})}catch(n){window.klaviyo=window.klaviyo||[],window.klaviyo.push=function(){var n;(n=window._klOnsite).push.apply(n,arguments)}}}}();`,
            }}
          />
          <Script
            id="klaviyo-onsite-js"
            src="https://static.klaviyo.com/onsite/js/W6emCj/klaviyo.js?company_id=W6emCj"
            strategy="afterInteractive"
          />
        </>
      )}

      {/* Hidden container for Klaviyo form hook */}
      <div className={`${KLAVIYO_FORM_CLASS} hidden`} aria-hidden="true" style={{ display: "none" }} />

      {/* Heading matching Footer column headings scale */}
      <h3
        className="text-[20px] sm:text-[22px] lg:text-[24px] xl:text-[25px] 2xl:text-[26px] 3xl:text-[28px] font-semibold text-slate-900 tracking-tight leading-tight"
        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
      >
        Stay in the loop
      </h3>

      {/* Description matching Footer brand subtext scale */}
      <p
        className="mt-1.5 sm:mt-2 text-[13.5px] sm:text-[14.5px] lg:text-[15px] 2xl:text-[16px] text-[#64748B] leading-normal max-w-xl lg:max-w-2xl mx-auto px-4"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        New templates and signature tips, in your inbox. Occasionally, never noisy.
      </p>

      {/* Form / Success Feedback container scaled to match footer proportions */}
      <div className="mt-5 sm:mt-6 max-w-[480px] sm:max-w-[520px] lg:max-w-[560px] 2xl:max-w-[580px] mx-auto w-full px-4 sm:px-0">
        {status === "success" ? (
          <div
            role="status"
            aria-live="polite"
            className={`flex h-11 sm:h-12 lg:h-[50px] items-center justify-center gap-2.5 sm:gap-3 rounded-full border border-blue-200/90 bg-gradient-to-r from-blue-50/95 via-sky-50/80 to-blue-50/95 px-5 sm:px-6 shadow-[0_2px_8px_-2px_rgba(36,95,212,0.12)] transition-all duration-400 ${
              isDismissing
                ? "opacity-0 scale-95 pointer-events-none"
                : "opacity-100 scale-100 animate-in fade-in zoom-in-95 duration-300"
            }`}
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#245FD4] to-[#022977] text-white shadow-xs">
              <svg
                className="h-3.5 w-3.5 stroke-[2.75]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <span
              className="text-xs sm:text-[13.5px] lg:text-[14px] font-semibold text-[#022977] tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              You&apos;re subscribed! Thank you for staying in the loop.
            </span>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className={`flex items-center rounded-full border bg-white p-1 sm:p-1.5 shadow-2xs transition-all duration-200 ${
              status === "error"
                ? "border-red-500 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-100"
                : "border-slate-300/80 focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-100"
            }`}
          >
            <label htmlFor="stay-in-loop-email" className="sr-only">
              Email address
            </label>
            <input
              id="stay-in-loop-email"
              type="email"
              maxLength={100}
              aria-invalid={status === "error"}
              aria-describedby={status === "error" ? "stay-in-loop-error" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorMessage("");
                }
              }}
              placeholder="Enter your email"
              autoComplete="email"
              disabled={status === "loading"}
              className="w-full flex-1 rounded-full bg-transparent px-4 sm:px-5 py-1 text-[13.5px] sm:text-[14.5px] lg:text-[15px] text-slate-900 placeholder:text-slate-400 outline-none focus:outline-none focus:ring-0 min-w-0 disabled:opacity-60"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            />
            <button
              type="submit"
              disabled={status === "loading" || !email.trim()}
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-6 sm:px-7 py-2.5 sm:py-3 text-[13px] sm:text-[14px] lg:text-[14.5px] font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              {status === "loading" ? (
                <span className="flex items-center gap-1.5">
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Subscribing...</span>
                </span>
              ) : (
                "Subscribe"
              )}
            </button>
          </form>
        )}

        {/* Inline error feedback */}
        {status === "error" && errorMessage && (
          <div
            id="stay-in-loop-error"
            role="alert"
            aria-live="polite"
            className="mt-2.5 flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-medium text-red-600 animate-in fade-in duration-150"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-4 w-4 shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Footnote matching legal footer text scale */}
        <p
          className="mt-2.5 sm:mt-3 text-[12px] sm:text-[13px] 2xl:text-[13.5px] text-[#878787] text-center"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          No spam. Unsubscribe anytime.
        </p>
      </div>
    </div>
  );
}
