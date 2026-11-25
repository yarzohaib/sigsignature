import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import LandingMotionConfig from "@/components/motion/LandingMotionConfig";
import { Reveal } from "@/components/motion";
import ESignatureFaqSection from "@/components/esignature/ESignatureFaqSection";
import ESignatureClientInteractive from "@/components/esignature/ESignatureClientInteractive";
import ESignatureNavButton from "@/components/esignature/ESignatureNavButton";
import {
  fontGreatVibes,
  fontDancingScript,
  fontAlexBrush,
  fontSacramento,
  fontAllura,
  fontParisienne,
  fontCaveat,
  fontHomemadeApple,
} from "@/lib/fonts/signatureFonts";

export const metadata: Metadata = {
  title: "Free Online Signature Generator & Creator | Sig Signature",
  description:
    "Create and download your free digital signature in seconds. Draw by hand or type your name in elegant handwriting styles with transparent PNG download.",
  alternates: {
    canonical: "https://www.sigsignature.com/e-signature",
  },
  openGraph: {
    title: "Free Online Signature Generator & Creator | Sig Signature",
    description:
      "Turn your name into a polished digital signature in seconds. Draw by hand or type in elegant cursive with transparent background export.",
    url: "https://www.sigsignature.com/e-signature",
    siteName: "Sig Signature",
    type: "website",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free Online E-Signature Generator - Sig Signature",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online Signature Generator & Creator | Sig Signature",
    description:
      "Turn your name into a polished digital signature in seconds. Draw by hand or type in elegant cursive with transparent background export.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

const FEATURED_SIGNATURES = [
  {
    name: "Arthur King",
    style: "Executive Signature",
    fontClass: fontAlexBrush.className,
    color: "#0F172A",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Richard Evans",
    style: "Modern Cursive",
    fontClass: fontGreatVibes.className,
    color: "#022977",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Matthew Morrison",
    style: "Creative Signature",
    fontClass: fontDancingScript.className,
    color: "#0F172A",
    sizeClass: "text-xl sm:text-2xl lg:text-[22px] xl:text-[26px]",
  },
  {
    name: "Angela Sanders",
    style: "Elegant Handwriting",
    fontClass: fontSacramento.className,
    color: "#0F172A",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Oliver James",
    style: "Minimal Signature",
    fontClass: fontCaveat.className,
    color: "#0F172A",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Sophia Bennett",
    style: "Classic Script",
    fontClass: fontAllura.className,
    color: "#022977",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Daniel Parker",
    style: "Professional Signature",
    fontClass: fontParisienne.className,
    color: "#0F172A",
    sizeClass: "text-2xl sm:text-3xl lg:text-[28px] xl:text-3xl",
  },
  {
    name: "Emma Wilson",
    style: "Stylish Cursive",
    fontClass: fontHomemadeApple.className,
    color: "#0F172A",
    sizeClass: "text-lg sm:text-xl lg:text-[20px] xl:text-[22px]",
  },
];

export default function ESignaturePage() {
  return (
    <LandingMotionConfig>
      <div
        className={`relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white ${fontGreatVibes.variable} ${fontDancingScript.variable} ${fontAlexBrush.variable} ${fontSacramento.variable} ${fontAllura.variable} ${fontParisienne.variable} ${fontCaveat.variable} ${fontHomemadeApple.variable}`}
      >
        <BreadcrumbJsonLd
          items={[
            { name: "Home", url: "https://www.sigsignature.com" },
            {
              name: "E-Signature",
              url: "https://www.sigsignature.com/e-signature",
            },
          ]}
        />

        <main className="flex-1">
          {/* SECTION 1: HERO & DRAW / TYPE SIGNATURE BOXES */}
          <section className="relative pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              {/* Header */}
              <div className="mx-auto max-w-4xl text-center">
                <Reveal y={20} blur={6}>
                  <h1
                    className="font-heading text-3xl sm:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] text-slate-900 leading-[1.14]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Create A Signature That{" "}
                    <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
                      Feels Like You.
                    </span>
                  </h1>
                </Reveal>

                <Reveal y={16} blur={4} delay={0.1}>
                  <p
                    className="mt-5 font-body text-sm sm:text-base lg:text-[15px] xl:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Turn your name into a polished digital signature in seconds. Draw it by hand or type your name and explore elegant handwriting styles. Customize the look, choose your ink color, and download your signature with a transparent background.
                  </p>
                </Reveal>
              </div>

              {/* Draw Signature & Type Signature Interactive Cards */}
              <div className="mt-12 sm:mt-16">
                <ESignatureClientInteractive />
              </div>
            </div>
          </section>

          {/* SECTION 2: EXPLORE MORE FREE SIGNING TOOLS & PDF DOCUMENT PREVIEW */}
          <section className="py-12 sm:py-16 lg:py-20">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                {/* Left Column: Heading, Subtext, Sign PDF Now Button, 4 Process Cards Grid */}
                <div className="lg:col-span-6 text-left">
                  <Reveal y={20} blur={6}>
                    <h2
                      className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight leading-[1.16] text-slate-900"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Explore More Free{" "}
                      <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
                        Signing Tools
                      </span>
                    </h2>
                  </Reveal>

                  <Reveal y={16} blur={4} delay={0.1}>
                    <p
                      className="mt-4 font-body text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Easily sign PDFs, Word documents, scanned images, and more with SigSignature&apos;s free online signing tools.
                    </p>
                  </Reveal>

                  {/* Sign PDF Now Button */}
                  <Reveal y={16} blur={4} delay={0.15}>
                    <div className="mt-6">
                      <ESignatureNavButton
                        mode="upload"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-7 py-3 font-body text-sm font-semibold text-white shadow-xs transition hover:opacity-95 hover:shadow-md cursor-pointer active:scale-95"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        <span>Sign PDF Now</span>
                        <span>›</span>
                      </ESignatureNavButton>
                    </div>
                  </Reveal>

                  {/* 4 Cards Grid (2x2) with rounded borders, icon & subtle chevron */}
                  <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Card 1: Upload your PDF */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FE] text-[#245FD4]">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5L12 3m0 0l7.5 7.5M12 3v18" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-heading text-xs sm:text-[13px] font-bold text-slate-900">
                            Upload your PDF
                          </h4>
                          <p className="font-body text-[11px] text-slate-500">
                            Start with your document
                          </p>
                        </div>
                      </div>
                      <span className="text-slate-300">›</span>
                    </div>

                    {/* Card 2: Add your signature */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FE] text-[#245FD4]">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-heading text-xs sm:text-[13px] font-bold text-slate-900">
                            Add your signature
                          </h4>
                          <p className="font-body text-[11px] text-slate-500">
                            Create or use a saved one
                          </p>
                        </div>
                      </div>
                      <span className="text-slate-300">›</span>
                    </div>

                    {/* Card 3: Adjust placement */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FE] text-[#245FD4]">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                            <rect x="3" y="3" width="7" height="7" rx="1.5" />
                            <rect x="14" y="3" width="7" height="7" rx="1.5" />
                            <rect x="14" y="14" width="7" height="7" rx="1.5" />
                            <rect x="3" y="14" width="7" height="7" rx="1.5" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-heading text-xs sm:text-[13px] font-bold text-slate-900">
                            Adjust placement
                          </h4>
                          <p className="font-body text-[11px] text-slate-500">
                            Position and resize with ease
                          </p>
                        </div>
                      </div>
                      <span className="text-slate-300">›</span>
                    </div>

                    {/* Card 4: Download your PDF */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FE] text-[#245FD4]">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 13.5L12 21m0 0l-7.5-7.5M12 21V3" />
                          </svg>
                        </div>
                        <div>
                          <h4 className="font-heading text-xs sm:text-[13px] font-bold text-slate-900">
                            Download your PDF
                          </h4>
                          <p className="font-body text-[11px] text-slate-500">
                            Your signed document ready
                          </p>
                        </div>
                      </div>
                      <span className="text-slate-300">›</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Realistic Contract Document Mockup */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <div className="relative w-full max-w-[540px] rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xl">
                    <div className="text-center pb-4 border-b border-slate-100">
                      <span className="text-[10px] font-mono tracking-widest uppercase text-slate-400">
                        SYNFOCAST GLOBAL
                      </span>
                      <h4 className="font-heading text-sm sm:text-base font-bold text-slate-900 mt-1">
                        Master Consulting &amp; Non-Disclosure Agreement
                      </h4>
                      <p className="text-[10px] font-body text-slate-400 mt-1">
                        Executed on Nov 17, 2026 · Standard Form
                      </p>
                    </div>

                    <div className="py-4 space-y-2 text-[11px] text-slate-500 font-body leading-relaxed border-b border-slate-100">
                      <p>
                        This agreement confirms that in consideration of $7,500.00 USD, the undersigned shall render advisory services to Aether Dynamics.
                      </p>
                      <p className="text-[10px] text-slate-400">
                        1. Scope &amp; Confidentiality: Proprietary source code and financial records disclosed during collaboration remain protected.
                      </p>
                    </div>

                    {/* Two Signatures Box Side-by-Side */}
                    <div className="pt-5">
                      <span className="text-[9px] font-heading font-bold text-slate-400 uppercase tracking-widest block mb-3">
                        AUTHORIZED SIGNATURES &amp; EXECUTION
                      </span>
                      <div className="grid grid-cols-2 gap-4">
                        {/* Signature 1 */}
                        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold block">CLIENT</span>
                          <p className={`text-2xl text-[#022977] my-1 truncate ${fontAlexBrush.className}`}>
                            Alexander
                          </p>
                          <div className="border-t border-slate-200 pt-1">
                            <p className="text-[10px] font-bold text-slate-800">Alexander Wright</p>
                            <p className="text-[9px] text-slate-400">CEO, Aether Dynamics · Verified</p>
                          </div>
                        </div>

                        {/* Signature 2 */}
                        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold block">ADVISOR</span>
                          <p className={`text-2xl text-slate-800 my-1 truncate ${fontSacramento.className}`}>
                            Victoria S.
                          </p>
                          <div className="border-t border-slate-200 pt-1">
                            <p className="text-[10px] font-bold text-slate-800">Victoria Sterling</p>
                            <p className="text-[9px] text-slate-400">Partner, Synfocast · Verified</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: CREATE EMAIL SIGNATURE IN 3 EASY STEPS (TIMELINE) */}
          <section className="py-12 sm:py-16 lg:py-20">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] text-center">
              <Reveal y={20} blur={6}>
                <h2
                  className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-slate-900 leading-[1.16]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Create Email Signature{" "}
                  <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
                    In 3 Easy Steps
                  </span>
                </h2>
              </Reveal>

              {/* 3 Steps Timeline with Figma Curvy Design */}
              {/* Spans full content width to align Step 1 with left logo and Step 3 with right profile pill */}
              <div className="relative mt-14 sm:mt-20 w-full mx-auto">
                {/* Desktop Curvy connecting line (visible on md+) */}
                {/* Exact 1:1 Figma gentle S-curve connecting the circles */}
                <div
                  aria-hidden
                  className="hidden md:block absolute -top-5 inset-x-0 h-32 -z-0 pointer-events-none"
                >
                  <svg
                    viewBox="0 0 1000 120"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M 167 60 C 265 10, 400 110, 500 60 C 600 10, 735 110, 833 60"
                      stroke="#245FD4"
                      strokeWidth="2.2"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 relative z-10">
                  {/* Step 1 */}
                  <div className="flex flex-col items-center text-center">
                    <div className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-full border-[2.5px] border-dashed border-[#245FD4] bg-surface text-slate-800 shadow-xs">
                      <svg className="h-7 w-7 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <line x1="12" y1="4" x2="12" y2="20" />
                        <line x1="3" y1="12" x2="21" y2="12" />
                      </svg>
                    </div>
                    <h3
                      className="font-heading text-base sm:text-lg font-bold text-slate-900 mt-5"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Pick a template
                    </h3>
                    <p
                      className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed max-w-[240px]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Clean, confident. Sets the foundation with minimal words.
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="flex flex-col items-center text-center">
                    <div className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-full border-[2.5px] border-dashed border-[#245FD4] bg-surface text-slate-800 shadow-xs">
                      <svg className="h-7 w-7 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                        <circle cx="8" cy="8" r="2" />
                        <line x1="10" y1="8" x2="20" y2="8" />
                        <line x1="4" y1="8" x2="6" y2="8" />
                        <circle cx="16" cy="16" r="2" />
                        <line x1="4" y1="16" x2="14" y2="16" />
                        <line x1="18" y1="16" x2="20" y2="16" />
                      </svg>
                    </div>
                    <h3
                      className="font-heading text-base sm:text-lg font-bold text-slate-900 mt-5"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Customize
                    </h3>
                    <p
                      className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed max-w-[240px]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Direct and modern clearly shows value and tech power.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="flex flex-col items-center text-center">
                    <div className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-full border-[2.5px] border-dashed border-[#245FD4] bg-surface text-slate-800 shadow-xs">
                      <svg className="h-7 w-7 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                        <circle cx="12" cy="12" r="9" />
                        <line x1="3.6" y1="9" x2="20.4" y2="9" />
                        <line x1="3.6" y1="15" x2="20.4" y2="15" />
                        <path d="M12 3a15.3 15.3 0 0 1 4 9 15.3 15.3 0 0 1-4 9 15.3 15.3 0 0 1-4-9 15.3 15.3 0 0 1 4-9z" />
                      </svg>
                    </div>
                    <h3
                      className="font-heading text-base sm:text-lg font-bold text-slate-900 mt-5"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Launch your site
                    </h3>
                    <p
                      className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed max-w-[240px]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Clear and motivating focused on action and result.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: FEATURED SIGNATURE EXAMPLES (8-CARD GRID) */}
          <section className="py-12 sm:py-16 lg:py-20">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] text-center">
              <Reveal y={20} blur={6}>
                <h2
                  className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-slate-900 leading-[1.16]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Featured Signature{" "}
                  <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
                    Examples
                  </span>
                </h2>
              </Reveal>
              <Reveal y={16} blur={4} delay={0.1}>
                <p
                  className="mt-3 font-body text-xs sm:text-sm text-slate-500 leading-relaxed max-w-xl mx-auto"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Discover unique signature styles and find the perfect look for your name.
                </p>
              </Reveal>

              {/* 8 Cards 4x2 Grid */}
              <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {FEATURED_SIGNATURES.map((sig, idx) => (
                  <div
                    key={sig.name}
                    className="group relative rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#245FD4]/30"
                  >
                    <div
                      className={`min-h-[100px] flex items-center justify-center rounded-xl border border-slate-100/80 px-3 py-4 transition-colors duration-200 ${
                        idx % 2 === 0 ? "bg-slate-50/70 group-hover:bg-blue-50/30" : "bg-white group-hover:bg-slate-50/50"
                      }`}
                    >
                      <span
                        className={`text-center whitespace-nowrap select-none leading-relaxed drop-shadow-2xs ${sig.sizeClass} ${sig.fontClass}`}
                        style={{ color: sig.color }}
                      >
                        {sig.name}
                      </span>
                    </div>
                    <div className="pt-4 border-t border-slate-100/80 mt-3">
                      <h4
                        className="font-heading text-sm font-bold text-slate-900 tracking-tight"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        {sig.name}
                      </h4>
                      <p
                        className="font-body text-xs font-semibold text-[#245FD4] mt-0.5 tracking-normal"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        {sig.style}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Caption & Create Your Own Signature Button */}
              <div className="mt-12 text-center">
                <p
                  className="font-body text-xs sm:text-sm text-slate-500 max-w-lg mx-auto"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Not sure which style suits you? Explore different designs, experiment with colors, and find a signature that feels naturally yours.
                </p>
                <div className="mt-6 flex justify-center">
                  <ESignatureNavButton
                    mode="type"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3.5 font-body text-sm font-semibold text-white shadow-xs transition hover:opacity-95 hover:shadow-md cursor-pointer active:scale-95"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>Create Your Own Signature</span>
                    <span>›</span>
                  </ESignatureNavButton>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: FREQUENTLY ASKED QUESTIONS (EXACT LANDING PAGE UI) */}
          <ESignatureFaqSection />
        </main>

        {/* Full-width horizontal divider line above Footer */}
        <div className="w-full border-t border-[#D7D7D7]" />
      </div>
    </LandingMotionConfig>
  );
}
