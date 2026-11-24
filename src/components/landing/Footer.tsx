"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { EASE_OUT_CUBIC, MOTION_VIEWPORT } from "@/components/motion/motionConfig";
import StayInTheLoop from "./StayInTheLoop";

const footerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const columnVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: EASE_OUT_CUBIC,
    },
  },
};



// Underline link styling with 44px tap row below 1024 and expanding left-to-right underline
const linkHoverClasses =
  "group relative inline-flex min-h-[44px] min-w-[44px] items-center whitespace-nowrap font-body text-[15px] sm:text-base 2xl:text-[18px] 2xl:min-h-0 2xl:min-w-0 font-normal leading-[100%] tracking-normal text-[#353A3E] transition-colors hover:text-brand 3xl:text-[20px] after:absolute after:bottom-1.5 2xl:after:bottom-[-2px] after:left-0 after:h-[1.5px] after:w-full after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-250 after:ease-out hover:after:scale-x-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

const legalLinkHoverClasses =
  "group relative inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 items-center hover:text-brand transition-colors 3xl:text-[15px] after:absolute after:bottom-1 lg:after:bottom-[-2px] after:left-0 after:h-[1.5px] after:w-full after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-250 after:ease-out hover:after:scale-x-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

function subscribeAuth(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("sig_user_update", callback);
  window.addEventListener("sig_avatar_update", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sig_user_update", callback);
    window.removeEventListener("sig_avatar_update", callback);
    window.removeEventListener("storage", callback);
  };
}

function getAuthSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    const token = localStorage.getItem("sig_access_token");
    const user = localStorage.getItem("sig_user");
    return token && user ? "1" : "";
  } catch {
    return "";
  }
}

function getAuthServerSnapshot(): string {
  return "";
}

export default function Footer() {
  const shouldReduceMotion = useReducedMotion();

const isAuthenticated =
  useSyncExternalStore(subscribeAuth, getAuthSnapshot, getAuthServerSnapshot) === "1";

  function handleLogoClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (typeof window !== "undefined" && window.location.pathname !== "/") return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    e.preventDefault();
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  function handleNavAnchorClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    targetId: string,
    align: ScrollLogicalPosition = "start"
  ) {
    if (typeof window === "undefined") return;
    if (window.location.pathname !== "/" && window.location.pathname !== "") return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    e.preventDefault();

    if (targetId === "pricing") {
      const cardsEl = document.getElementById("pricing-cards") || document.getElementById("pricing");
      if (cardsEl) {
        cardsEl.scrollIntoView({ behavior: "smooth", block: "center" });
        history.pushState(null, "", "#pricing");
        return;
      }
    }

    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: align });
      history.pushState(null, "", `#${targetId}`);
    }
  }

  return (
    <footer
      className="relative overflow-hidden bg-[#FCFCFC] pt-10 font-body text-slate-600 sm:pt-12"
      style={{
        paddingBottom: "max(12px, env(safe-area-inset-bottom, 12px))",
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        {/* Brand Header */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.5, ease: EASE_OUT_CUBIC }}
          className="flex flex-col items-center text-center"
        >
          <Link
            href="/"
            scroll
            onClick={handleLogoClick}
            aria-label="Sig Signature, back to top"
            className="inline-flex items-center gap-2.5 transition hover:opacity-90"
          >
            <Image
              src="/logo.svg"
              alt="Sig Signature logo"
              width={54}
              height={30}
              className="h-8 w-auto"
            />
            <span className="font-heading text-2xl font-semibold text-[#022977] 3xl:text-3xl">
              Sig Signature
            </span>
          </Link>
          <p className="mt-3 max-w-lg text-center font-body text-[14px] leading-normal text-[#878787] sm:max-w-xl lg:max-w-none lg:whitespace-nowrap 3xl:text-[16px]">
            Professional email signatures ensure every email reflects a consistent and professional brand identity.
          </p>
        </motion.div>

        {/* Navigation Groups:
            - Row 1: 2 columns (Products, Company)
            - Row 2: 1 full-width row with the 3 generator pages centered
         */}
        <motion.div
          initial={shouldReduceMotion ? false : "hidden"}
          whileInView={shouldReduceMotion ? undefined : "visible"}
          viewport={MOTION_VIEWPORT}
          variants={shouldReduceMotion ? undefined : footerContainerVariants}
          className="mt-10 flex flex-col gap-y-8 sm:mt-12"
        >
          {/* Top 2 Columns: Products & Company */}
          <div className="grid grid-cols-2 gap-x-4 sm:gap-6 lg:gap-10">
            {/* Products Group */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center"
            >
              <h4 className="font-body text-sm font-semibold tracking-tight text-black sm:text-base lg:text-[24px] lg:font-medium lg:leading-[100%] lg:tracking-normal 3xl:text-[27px]">
                Products
              </h4>
              <div className="mt-2 flex flex-col items-center text-center sm:mt-3 xl:mt-5 xl:flex-row xl:flex-nowrap xl:justify-center xl:gap-x-4 2xl:gap-x-5 3xl:gap-x-7">
                <Link
                  href="/#features"
                  onClick={(e) => handleNavAnchorClick(e, "features", "start")}
                  className={linkHoverClasses}
                >
                  Features
                </Link>
                <Link
                  href="/pricing"
                  className={linkHoverClasses}
                >
                  Pricing
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link href="/dashboard" className={linkHoverClasses}>
                      Dashboard
                    </Link>
                    <Link href="/design-studio" className={linkHoverClasses}>
                      Design
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/login" className={linkHoverClasses}>
                      Login
                    </Link>
                    <Link href="/signup" className={linkHoverClasses}>
                      Sign Up
                    </Link>
                  </>
                )}
              </div>
            </motion.div>

            {/* Company Group */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center"
            >
              <h4 className="font-body text-sm font-semibold tracking-tight text-black sm:text-base lg:text-[24px] lg:font-medium lg:leading-[100%] lg:tracking-normal 3xl:text-[27px]">
                Company
              </h4>
              <div className="mt-2 flex flex-col items-center text-center sm:mt-3 xl:mt-5 xl:flex-row xl:flex-nowrap xl:justify-center xl:gap-x-4 2xl:gap-x-5 3xl:gap-x-7">
                <Link href="/about" className={linkHoverClasses}>
                  About
                </Link>
                <Link href="/team" className={linkHoverClasses}>
                  Our Team
                </Link>
                <Link href="/contact" className={linkHoverClasses}>
                  Contact Us
                </Link>
                <Link href="/updates" className={linkHoverClasses}>
                  Updates
                </Link>
                <Link href="/help" className={linkHoverClasses}>
                  Help
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Bottom Full Line: Generator & Use Case Landing Pages */}
          <motion.div
            variants={shouldReduceMotion ? undefined : columnVariants}
            className="flex flex-col items-center text-center"
          >
            <div className="flex flex-col items-center justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2 lg:gap-x-8">
              <Link
                href="/gmail-signature-generator"
                className={linkHoverClasses}
              >
                Gmail Email Signature Creator
              </Link>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">&bull;</span>
              <Link
                href="/outlook-signature-generator"
                className={linkHoverClasses}
              >
                Microsoft Outlook Signature Builder
              </Link>
              <span className="hidden text-slate-300 sm:inline" aria-hidden="true">&bull;</span>
              <Link
                href="/apple-mail-signature-generator"
                className={linkHoverClasses}
              >
                Apple Mail Signature Generator
              </Link>
              {/* <span className="hidden text-slate-300 sm:inline" aria-hidden="true">&bull;</span>
              <Link
                href="/email-signature-for-real-estate-agents"
                className={linkHoverClasses}
              >
                Real Estate Email Signature
              </Link> */}
            </div>
          </motion.div>
        </motion.div>

        {/* Horizontal Divider Line above Stay in the loop */}
        <div className="mt-9 sm:mt-11 w-full border-t border-slate-200/80" />

        {/* Stay in the loop Section */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.15, ease: EASE_OUT_CUBIC }}
          className="mt-8 sm:mt-10"
        >
          <StayInTheLoop />
        </motion.div>

        {/* Social Media Icons */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.25, ease: EASE_OUT_CUBIC }}
          className="mt-7 flex justify-center gap-3 sm:mt-8"
        >
          {/* Facebook */}
          <a
            href="https://www.facebook.com/profile.php?id=61595216736684"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            className="footer-social-btn before:absolute before:-inset-2 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span
              className="font-heading text-base font-bold leading-none select-none text-[#022977]"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              f
            </span>
          </a>

          {/* Instagram */}
          <a
            href="https://www.instagram.com/sigsignature_com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="footer-social-btn before:absolute before:-inset-2 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <svg
              className="h-5 w-5 text-[#022977]"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.8"
              stroke="currentColor"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1.25" fill="currentColor" stroke="none" />
            </svg>
          </a>

          {/* LinkedIn */}
          <a
            href="https://www.linkedin.com/company/sig-signature/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="footer-social-btn before:absolute before:-inset-2 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span
              className="font-heading text-sm font-bold leading-none tracking-tight select-none text-[#022977]"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              in
            </span>
          </a>
        </motion.div>
      </div>

      {/* FULL WIDTH Horizontal Divider Line */}
      <div className="mt-10 sm:mt-12 w-full border-t border-[#D7D7D7]" />

      {/* Bottom Legal & Copyright Bar */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 pt-3 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left text-xs sm:text-[13px] text-[#878787]">
          <p className="flex flex-wrap items-center justify-center sm:justify-start gap-1">
            <span>© 2026 Sig Signature. All rights reserved.</span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span>
              Powered by{" "}
              <Link
                href="https://www.thenevon.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#1243A3] hover:text-[#022977] transition"
              >
                @The Nevon
              </Link>
            </span>
          </p>
          <div className="flex items-center justify-center gap-1.5 text-[#878787]">
            <Link href="/terms" className="hover:text-brand transition px-1">
              Terms
            </Link>
            <span className="text-slate-400" aria-hidden="true">&bull;</span>
            <Link href="/privacy" className="hover:text-brand transition px-1">
              Privacy
            </Link>
            <span className="text-slate-400" aria-hidden="true">&bull;</span>
            <Link href="/cookies" className="hover:text-brand transition px-1">
              Cookies
            </Link>
            <span className="text-slate-400" aria-hidden="true">&bull;</span>
            <Link href="/blog" className="hover:text-brand transition px-1">
              Blog
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}


