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
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

const columnVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: EASE_OUT_CUBIC,
    },
  },
};

const linkHoverClasses =
  "group relative inline-flex max-w-full items-center whitespace-normal text-center font-body text-[14px] sm:text-[14.5px] xl:text-[15px] font-normal leading-normal text-[#353A3E] transition-colors hover:text-brand after:absolute after:bottom-[-2px] after:left-0 after:h-[1.5px] after:w-full after:origin-left after:scale-x-0 after:bg-brand after:transition-transform after:duration-250 after:ease-out hover:after:scale-x-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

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
      className="relative overflow-hidden bg-[#FCFCFC] pt-8 sm:pt-10 font-body text-slate-600"
      style={{
        paddingBottom: "max(12px, env(safe-area-inset-bottom, 12px))",
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        {/* Top Section: Brand + Products + Company + Email Signature Tools */}
        <motion.div
          initial={shouldReduceMotion ? false : "hidden"}
          whileInView={shouldReduceMotion ? undefined : "visible"}
          viewport={MOTION_VIEWPORT}
          variants={shouldReduceMotion ? undefined : footerContainerVariants}
          className="pb-7 sm:pb-8 lg:pb-10"
        >
          {/* Desktop & Tablet Layout (>= md) */}
          <div className="hidden md:grid md:grid-cols-2 md:items-start md:gap-x-8 md:gap-y-8 lg:grid-cols-4 lg:gap-x-6 xl:gap-x-10">
            {/* Column 1: Brand Logo & Tagline */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center lg:col-span-1"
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
              <p className="mt-3 max-w-[320px] font-body text-xs sm:text-[13px] leading-relaxed text-[#878787]">
                Professional email signatures ensure every email reflects a consistent and professional brand identity.
              </p>

              {/* Social Media Icons */}
              <div className="mt-5 flex items-center gap-3">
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

                {/* X (Twitter) */}
                <a
                  href="https://x.com/SigSignature_"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (formerly Twitter)"
                  className="footer-social-btn before:absolute before:-inset-2 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <svg
                    className="h-4 w-4 text-[#022977]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
                  </svg>
                </a>
              </div>
            </motion.div>

            {/* Column 2: Products */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center"
            >
              <h4
                className="font-heading text-xs sm:text-[13px] font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Products
              </h4>
              <div className="mt-3 sm:mt-4 flex flex-col items-center gap-2 sm:gap-2.5">
                <Link
                  href="/#features"
                  onClick={(e) => handleNavAnchorClick(e, "features", "start")}
                  className={linkHoverClasses}
                >
                  Features
                </Link>
                <Link href="/pricing" className={linkHoverClasses}>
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

            {/* Column 3: Company */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center"
            >
              <h4
                className="font-heading text-xs sm:text-[13px] font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Company
              </h4>
              <div className="mt-3 sm:mt-4 flex flex-col items-center gap-2 sm:gap-2.5">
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

            {/* Column 4: Email Signature Tools */}
            <motion.div
              variants={shouldReduceMotion ? undefined : columnVariants}
              className="flex flex-col items-center text-center"
            >
              <h4
                className="font-heading text-xs sm:text-[13px] font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Email Signature Tools
              </h4>
              <div className="mt-3 sm:mt-4 flex flex-col items-center gap-2 sm:gap-2.5">
                <Link href="/e-signature" className={linkHoverClasses}>
                  E-Signature Generator
                </Link>
                <Link href="/gmail-signature-generator" className={linkHoverClasses}>
                  Gmail Email Signature Creator
                </Link>
                <Link href="/outlook-signature-generator" className={linkHoverClasses}>
                  Microsoft Outlook Signature Builder
                </Link>
                <Link href="/apple-mail-signature-generator" className={linkHoverClasses}>
                  Apple Mail Signature Generator
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Mobile Layout (< md) matching Figma 390px specification */}
          <div className="flex flex-col text-center md:hidden">
            {/* Logo & Tagline */}
            <div className="flex flex-col items-center text-center">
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
              <p className="mt-2.5 max-w-sm font-body text-[13px] leading-relaxed text-[#878787]">
                Professional email signatures ensure every email reflects a consistent and professional brand identity.
              </p>
            </div>

            {/* Products & Company Columns Side by Side */}
            <div className="mt-7 grid grid-cols-2 gap-6 gap-x-5 gap-y-7 sm:gap-x-8">
              {/* Products */}
              <div className="flex flex-col items-center text-center">
                <h4
                  className="font-heading text-xs font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Products
                </h4>
                <div className="mt-3 flex flex-col items-center gap-2">
                  <Link
                    href="/#features"
                    onClick={(e) => handleNavAnchorClick(e, "features", "start")}
                    className={linkHoverClasses}
                  >
                    Features
                  </Link>
                  <Link href="/pricing" className={linkHoverClasses}>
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
              </div>

              {/* Company */}
              <div className="flex flex-col items-center text-center">
                <h4
                  className="font-heading text-xs font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Company
                </h4>
                <div className="mt-3 flex flex-col items-center gap-2">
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
              </div>
            </div>

            {/* Email Signature Tools Chevron Row List */}
            <div className="mt-7 border-t border-slate-100 pt-5">
              <h4
                className="font-heading text-xs font-bold uppercase tracking-wider text-center text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Email Signature Tools
              </h4>
              <div className="mt-2.5 divide-y divide-slate-100 border-t border-b border-slate-100">
                <Link
                  href="/e-signature"
                  className="flex items-center justify-center gap-2 py-3 text-center text-[14px] text-[#353A3E] hover:text-[#245FD4] transition-colors"
                >
                  <span>E-Signature Generator</span>
                  <svg className="h-3.5 w-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/gmail-signature-generator"
                  className="flex items-center justify-center gap-2 py-3 text-center text-[14px] text-[#353A3E] hover:text-[#245FD4] transition-colors"
                >
                  <span>Gmail Email Signature Creator</span>
                  <svg className="h-3.5 w-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/outlook-signature-generator"
                  className="flex items-center justify-center gap-2 py-3 text-center text-[14px] text-[#353A3E] hover:text-[#245FD4] transition-colors"
                >
                  <span>Microsoft Outlook Signature Builder</span>
                  <svg className="h-3.5 w-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/apple-mail-signature-generator"
                  className="flex items-center justify-center gap-2 py-3 text-center text-[14px] text-[#353A3E] hover:text-[#245FD4] transition-colors"
                >
                  <span>Apple Mail Signature Generator</span>
                  <svg className="h-3.5 w-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Horizontal Divider Line above Stay in the loop */}
        <div className="w-full border-t border-slate-200/80" />

        {/* Stay in the loop Section */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.1, ease: EASE_OUT_CUBIC }}
          className="mt-6 sm:mt-7"
        >
          <StayInTheLoop />
        </motion.div>

        {/* Social Media Icons (Mobile Only: positioned at bottom under Stay in the loop) */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, delay: shouldReduceMotion ? 0 : 0.18, ease: EASE_OUT_CUBIC }}
          className="mt-5 flex md:hidden justify-center gap-3"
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

          {/* X (Twitter) */}
          <a
            href="https://x.com/SigSignature_"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="X (formerly Twitter)"
            className="footer-social-btn before:absolute before:-inset-2 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <svg
              className="h-4 w-4 text-[#022977]"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
            </svg>
          </a>
        </motion.div>


      </div>

      {/* FULL WIDTH Horizontal Divider Line */}
      <div className="mt-6 sm:mt-7 w-full border-t border-[#D7D7D7]" />

      {/* Bottom Legal & Copyright Bar */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 pt-3 pb-0 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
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
