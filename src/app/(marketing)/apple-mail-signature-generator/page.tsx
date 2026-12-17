import type { Metadata } from "next";
import Link from "next/link";
import CreateSignatureLink from "@/components/landing/CreateSignatureLink";
import Image from "next/image";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import AppleMailGeneratorHeroMockup from "@/components/seo-landing/AppleMailGeneratorHeroMockup";
import LandingMotionConfig from "@/components/motion/LandingMotionConfig";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion";

export const metadata: Metadata = {
  title: "Apple Mail Email Signature Creator | Sig Signature",
  description:
    "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures.",
  keywords: [
    "email signature apple mail",
    "mac email signature creator",
    "mac mail signature creator",
    "mail signature template",
    "signature mail mac",
    "mac mail app signature",
    "sigsignature",
  ],
  alternates: {
    canonical: "https://www.sigsignature.com/apple-mail-signature-generator",
  },
  openGraph: {
    title: "Apple Mail Email Signature Creator | Sig Signature",
    description:
      "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures.",
    url: "https://www.sigsignature.com/apple-mail-signature-generator",
    siteName: "Sig Signature",
    type: "website",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Apple Mail Email Signature Creator preview on macOS and iPhone",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Apple Mail Email Signature Creator | Sig Signature",
    description:
      "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

export default function AppleMailSignatureGeneratorPage() {
  return (
    <LandingMotionConfig>
      <div className="relative isolate flex min-h-screen flex-col bg-[#FCFCFC] font-body text-slate-900 selection:bg-brand selection:text-white">
        {/* Background ambient lighting matching website design system */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden"
        >
          <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-40 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
        </div>

        <BreadcrumbJsonLd
          items={[
            { name: "Home", url: "https://www.sigsignature.com" },
            {
              name: "Apple Mail Email Signature Creator",
              url: "https://www.sigsignature.com/apple-mail-signature-generator",
            },
          ]}
        />

        <main className="flex-1">
          {/* SECTION 1: HERO (Top Fold) */}
          <section className="relative flex min-h-[calc(100vh-80px)] items-center pt-24 pb-16 sm:pt-24 sm:pb-16 lg:py-0">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] my-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 sm:gap-8 lg:gap-12 xl:gap-14 items-center">
                {/* Left Column: Eyebrow, H1, Subtitle, CTA Button, Micro-copy */}
                <div className="lg:col-span-6 text-left max-w-[551px]">
                  {/* Eyebrow */}
                  <Reveal y={16} blur={6}>
                    <p
                      className="hidden sm:block font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-4"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      FREE APPLE MAIL EMAIL SIGNATURE CREATOR
                    </p>
                  </Reveal>

                  {/* H1 Heading (3 Lines in Figma) */}
                  <Reveal y={24} blur={8} delay={0.08}>
                    <h1
                      className="font-heading text-[clamp(1.8rem,1.125rem+2.25vw,2.7rem)] lg:text-[43px] xl:text-[49px] 2xl:text-[56px] 3xl:text-[61px] font-semibold tracking-tight text-slate-900 leading-[1.15] lg:leading-[1.12] [text-wrap:balance]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Apple Mail</span>
                      <span className="block">Email Signature</span>
                      <span className="block text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">Creator</span>
                    </h1>
                  </Reveal>

                  {/* Hero Subtitle */}
                  <Reveal y={20} blur={6} delay={0.14}>
                    <p
                      className="mt-4 sm:mt-5 font-body text-[15px] sm:text-base lg:text-[15px] xl:text-base text-slate-600 leading-relaxed max-w-lg"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Design a custom email signature for Apple Mail on Mac and iPhone. Personalize your layout, add clickable social icons, and export clean HTML code in minutes. Free for up to 3 signatures.
                    </p>
                  </Reveal>

                  {/* Action CTA Button */}
                  <Reveal y={16} blur={4} delay={0.2}>
                    <div className="mt-6 sm:mt-7">
                      <Link
                        href="/signup"
                        className="group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-6 py-3 text-[13px] sm:px-8 sm:py-3.5 font-body sm:text-sm font-semibold text-white shadow-sm transition hover:opacity-95 hover:shadow-md cursor-pointer active:scale-95"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        <span>Create for Apple Mail</span>
                        <svg
                          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </Link>
                    </div>
                  </Reveal>

                  {/* Micro-copy (Under Button) */}
                  <Reveal y={16} blur={4} delay={0.24}>
                    <p
                      className="mt-3 text-xs text-slate-400 font-body"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Up to 3 signatures 100% free. No credit card required.
                    </p>
                  </Reveal>
                </div>

                {/* Right Side Mockup (Compose Window Text) */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <Reveal y={24} blur={8} delay={0.15} className="w-full flex justify-center lg:justify-end">
                    <figure className="relative w-full max-w-[560px] xl:max-w-[590px] 2xl:max-w-[620px]">
                      <Image
                        src="/og-image.png"
                        alt="Apple Mail Email Signature Creator free online tool on Mac and iPhone"
                        className="sr-only"
                        width={1200}
                        height={630}
                      />
                      <AppleMailGeneratorHeroMockup />
                    </figure>
                  </Reveal>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 2: CORE EXPORT CAPABILITIES */}
          <section className="py-16 sm:py-20 lg:py-24">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="mb-12 text-center sm:mb-16">
                <Reveal y={20} blur={6}>
                  <h2
                    className="font-heading mx-auto max-w-3xl text-center text-3xl font-semibold tracking-tight leading-[1.15] text-slate-900 sm:text-4xl lg:text-[44px] [text-wrap:balance]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span className="block">Great in the editor.</span>
                    <span className="block text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">Ready for the inbox.</span>
                  </h2>
                </Reveal>
              </div>

              {/* 3 Numbered Rows: 01, 02, 03 */}
              <RevealGroup stagger={0.12} className="space-y-6 sm:space-y-8">
                {/* 01 | HTML export: */}
                <RevealItem>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 py-6 border-b border-slate-200/80">
                    <div className="flex items-baseline gap-10 sm:gap-14 lg:gap-16 sm:w-2/5">
                      <span className="font-heading text-lg sm:text-xl font-bold text-[#022977] min-w-[36px]">
                        01
                      </span>
                      <h3
                        className="font-heading text-base sm:text-lg font-bold text-slate-900"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        HTML export:
                      </h3>
                    </div>
                    <div className="sm:w-3/5">
                      <p
                        className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Bring your signature into your email client with production-ready HTML code that renders flawlessly in Apple Mail, iPhone, and Mac clients.
                      </p>
                    </div>
                  </div>
                </RevealItem>

                {/* 02 | Image export: */}
                <RevealItem>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 py-6 border-b border-slate-200/80">
                    <div className="flex items-baseline gap-10 sm:gap-14 lg:gap-16 sm:w-2/5">
                      <span className="font-heading text-lg sm:text-xl font-bold text-[#022977] min-w-[36px]">
                        02
                      </span>
                      <h3
                        className="font-heading text-base sm:text-lg font-bold text-slate-900"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Image export:
                      </h3>
                    </div>
                    <div className="sm:w-3/5">
                      <p
                        className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Download a crisp 2x retina image export for simple drag-and-drop needs or platforms where raw HTML code isn&apos;t supported.
                      </p>
                    </div>
                  </div>
                </RevealItem>

                {/* 03 | Email-client preview: */}
                <RevealItem>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 py-6">
                    <div className="flex items-baseline gap-10 sm:gap-14 lg:gap-16 sm:w-2/5">
                      <span className="font-heading text-lg sm:text-xl font-bold text-[#022977] min-w-[36px]">
                        03
                      </span>
                      <h3
                        className="font-heading text-base sm:text-lg font-bold text-slate-900"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Email-client preview:
                      </h3>
                    </div>
                    <div className="sm:w-3/5">
                      <p
                        className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Tested thoroughly for macOS Mail, iOS Mail, and modern Apple apps. Preview exactly how your mac mail app signature looks before sending.
                      </p>
                    </div>
                  </div>
                </RevealItem>
              </RevealGroup>
            </div>
          </section>

          {/* SECTION 3: BEST PRACTICES COMPARISON */}
          <section className="py-16 sm:py-20 lg:py-24">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="mb-10 text-center sm:mb-14">
                <Reveal y={20} blur={6}>
                  <h2
                    className="font-heading mx-auto max-w-3xl text-center text-3xl font-semibold tracking-tight leading-[1.15] text-slate-900 sm:text-4xl lg:text-[44px] [text-wrap:balance]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Make every detail <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">earn its place.</span>
                  </h2>
                </Reveal>
              </div>

              {/* Two Cards Comparison: Left (Dark Blue) vs Right (White) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                {/* Left Card (Dark Blue) — Include what clients need */}
                <Reveal y={24} blur={8}>
                  <div
                    className="h-full rounded-3xl p-7 sm:p-9 text-white shadow-lg flex flex-col justify-between"
                    style={{
                      background:
                        "linear-gradient(100.16deg, #245FD4 1.32%, #00359F 50.19%, #00143C 100%)",
                    }}
                  >
                    <div>
                      <h3
                        className="font-heading text-xl sm:text-2xl font-bold mb-6 text-white"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Include what clients need
                      </h3>

                      <div className="space-y-6">
                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            A clear identity
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Add your full name, job role, company brand, and professional headshot to personalize your signature.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            A direct way to connect
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Provide click-to-call phone numbers, active professional profiles, and calendar links where relevant.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            Clean Apple-native styling
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Clean HTML tables and crisp Retina graphics that adapt seamlessly to macOS light and dark appearance.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>

                {/* Right Card (White) — Avoid the distractions */}
                <Reveal y={24} blur={8} delay={0.1}>
                  <div className="h-full rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-9 text-slate-900 shadow-xs flex flex-col justify-between">
                    <div>
                      <h3
                        className="font-heading text-xl sm:text-2xl font-bold mb-6 text-[#0E0E10]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Avoid the distractions
                      </h3>

                      <div className="space-y-6">
                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            Too many competing links
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Choose one primary next action rather than spreading attention across every social network.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            An oversized banner
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Keep your signature compact and well-proportioned so messages load instantly without clutter.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            Broken or unhosted images
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Use cloud-hosted CDN assets so Apple Mail never blocks your logo or shows missing image boxes.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* SECTION 4: LIVE CUSTOMIZER & CANVAS OPTIONS */}
          <section className="py-16 sm:py-20 lg:py-24">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                {/* Left Column: H2 + Subtitle + 3 Simple Menu Tabs */}
                <div className="lg:col-span-6 text-left">
                  <Reveal y={20} blur={6}>
                    <h2
                      className="font-heading mx-auto w-full text-center text-3xl font-semibold tracking-tight leading-[1.15] text-slate-900 sm:text-4xl lg:text-[42px] [text-wrap:balance]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Your brand doesn&apos;t</span>
                      <span className="block text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">fit a default.</span>
                    </h2>
                  </Reveal>

                  <Reveal y={16} blur={4} delay={0.1}>
                    <p
                      className="mt-4 font-body text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Make every detail feel like you. As a flexible mac mail signature creator, customize your colors, fonts, logos, social icons, and layout without touching raw HTML.
                    </p>
                  </Reveal>

                  {/* 3 Simple Menu Tabs */}
                  <div className="mt-8 divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Brand colors &amp; typography
                      </h3>
                    </div>

                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Logos, social links, &amp; banners
                      </h3>
                    </div>

                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Mail signature template or blank canvas
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Right Side Preview Card */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <div className="w-full max-w-[520px] rounded-[28px] sm:rounded-[36px] bg-[#EEF4FF] p-4 sm:p-8 lg:p-10 shadow-xs border border-[#D7E5FF] flex flex-col items-center text-center">
                    {/* The Nevon Signature Card with grid canvas effect */}
                    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 min-[360px]:p-5 sm:p-6 shadow-sm">
                      {/* Grid background lines */}
                      <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 opacity-[0.35]"
                        style={{
                          backgroundImage:
                            "linear-gradient(#93C5FD 1px, transparent 1px), linear-gradient(90deg, #93C5FD 1px, transparent 1px)",
                          backgroundSize: "28px 28px",
                        }}
                      />

                      {/* Card Content */}
                      <div className="relative z-10">
                        <div className="flex items-center gap-4 text-left">
                          {/* 3D Sphere Avatar */}
                          <div
                            className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full shadow-inner"
                            style={{
                              background:
                                "radial-gradient(circle at 35% 35%, #3B82F6 0%, #1E40AF 45%, #0B1C43 100%)",
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="font-heading text-base sm:text-lg font-bold text-slate-900 truncate">
                              The Nevon
                            </h4>
                            <p className="font-body text-xs sm:text-[13px] text-slate-500 font-medium">
                              Creative Agency &amp; Co.
                            </p>
                            {/* Phones: email and phone on their own lines (no dangling separator); inline from sm */}
                            <div className="mt-1 flex flex-col gap-0.5 text-xs font-body sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:gap-y-0 sm:text-[13px]">
                              <span className="truncate text-[#245FD4] font-medium">info@thenevon.com</span>
                              <span aria-hidden="true" className="hidden text-slate-300 sm:inline">|</span>
                              <span className="text-slate-500 font-medium">+1 888 620 1279</span>
                            </div>
                          </div>
                        </div>

                        {/* Horizontal Divider */}
                        <div className="my-4 border-t border-slate-200/80" />

                        {/* Bottom Actions Row: Solid Navy Badge Icon Squares + CTA Pill */}
                        <div className="flex items-center justify-between gap-2 sm:gap-3 pt-1">
                          {/* Solid Navy Badge Icon Squares */}
                          <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-2">
                            <a
                              href="https://www.thenevon.com"
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Visit The Nevon website"
                              className="flex h-6 w-6 min-[360px]:h-7 min-[360px]:w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md sm:rounded-lg bg-[#0A2558] text-white shadow-2xs transition hover:bg-[#081c44] hover:scale-105"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918" />
                              </svg>
                            </a>
                            <a
                              href="mailto:info@thenevon.com"
                              aria-label="Email The Nevon team"
                              className="flex h-6 w-6 min-[360px]:h-7 min-[360px]:w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md sm:rounded-lg bg-[#0A2558] text-white shadow-2xs transition hover:bg-[#081c44] hover:scale-105"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                              </svg>
                            </a>
                            <a
                              href="tel:+18886201279"
                              aria-label="Call The Nevon"
                              className="flex h-6 w-6 min-[360px]:h-7 min-[360px]:w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md sm:rounded-lg bg-[#0A2558] text-white shadow-2xs transition hover:bg-[#081c44] hover:scale-105"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                              </svg>
                            </a>
                          </div>

                          {/* CTA Pill */}
                          <span className="inline-flex shrink-0 items-center gap-1 sm:gap-1.5 whitespace-nowrap rounded-md sm:rounded-lg border border-[#245FD4] bg-white px-1.5 min-[360px]:px-2 py-1.5 sm:px-3 font-heading text-[10.5px] sm:text-xs font-semibold leading-none text-[#245FD4] shadow-2xs">
                            <span>Design what&apos;s next</span>
                            <svg className="hidden h-2.5 w-2.5 min-[360px]:block sm:h-3 sm:w-3" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Micro-text Below Card */}
                    <div className="mt-5 text-center w-full space-y-1">
                      <p className="font-heading text-xs sm:text-sm font-semibold text-[#022977]">
                        Fine-tune the details.
                      </p>
                      <p className="font-heading text-xs sm:text-sm font-semibold text-[#245FD4]">
                        Watch the result update as you go.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: BOTTOM CTA BANNER */}
          <section
            className="py-16 text-center text-white sm:py-20 lg:py-24"
            style={{
              background:
                "linear-gradient(100.16deg, #245FD4 1.32%, #00359F 50.19%, #00143C 100%)",
            }}
          >
            <div className="mx-auto max-w-5xl 2xl:max-w-[1440px] px-4 sm:px-6 lg:px-8 text-center">
              <Reveal y={24} blur={8}>
                <h2
                  className="font-heading text-center mx-auto text-[clamp(1.75rem,1.1rem+2vw,2.5rem)] lg:text-[36px] xl:text-[44px] 2xl:text-[50px] font-semibold tracking-tight text-white leading-tight sm:leading-[1.2] [text-wrap:balance]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Make your next introduction count.
                </h2>
              </Reveal>
              <Reveal y={16} blur={6} delay={0.1}>
                <p
                  className="mt-4 font-body text-base sm:text-lg text-white/90 leading-relaxed max-w-xl mx-auto"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Create a custom HTML email signature for Apple Mail that elevates your professional brand across Mac and iPhone. Free for up to 3 signatures.
                </p>
              </Reveal>
              <Reveal y={16} blur={4} delay={0.18}>
                <div className="mt-8 flex flex-col items-center justify-center gap-3">
                  <CreateSignatureLink
                    className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 font-body text-sm font-semibold text-[#002B7F] shadow-sm transition hover:bg-slate-100 hover:shadow-md cursor-pointer"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>Create Your Free Signature</span>
                  </CreateSignatureLink>
                  <p className="text-xs text-white/70">
                    No credit card required. Up to 3 signatures 100% free.
                  </p>
                </div>
              </Reveal>
            </div>
          </section>
        </main>
      </div>
    </LandingMotionConfig>
  );
}
