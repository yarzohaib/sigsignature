import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BreadcrumbJsonLd, FaqJsonLd } from "@/components/seo/StructuredData";
import AppleMailGeneratorHeroMockup from "@/components/seo-landing/AppleMailGeneratorHeroMockup";
import LandingMotionConfig from "@/components/motion/LandingMotionConfig";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion";

export const metadata: Metadata = {
  title: "Email Signature Generator for Apple Mail (Free, Mac-Ready)",
  description:
    "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, no broken formatting, and 100% free for up to 3 signatures.",
  alternates: {
    canonical: "https://www.sigsignature.com/apple-mail-signature-generator",
  },
  openGraph: {
    title: "Email Signature Generator for Apple Mail (Free, Mac-Ready)",
    description:
      "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, no broken formatting, and 100% free for up to 3 signatures.",
    url: "https://www.sigsignature.com/apple-mail-signature-generator",
    siteName: "Sig Signature",
    type: "website",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Apple Mail Signature Generator preview on macOS Sequoia and iPhone",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Email Signature Generator for Apple Mail (Free, Mac-Ready)",
    description:
      "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, no broken formatting, and 100% free for up to 3 signatures.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

const appleMailFaqs = [
  {
    question: "How do I add a signature to Apple Mail without images becoming attachments?",
    answer:
      "In Apple Mail, locally attached images often appear as file attachments (paperclip icon) to Windows and Outlook recipients. Sig Signature solves this by automatically hosting all your logos, photos, and icons on high-speed, secure Cloud CDNs. When an email is opened, the images render inline via remote web links, eliminating the attachment bug completely.",
  },
  {
    question: "How do I create a signature in Apple Mail that works in Dark Mode?",
    answer:
      "macOS and iOS Mail automatically invert white backgrounds and dark text when Dark Mode is active. Sig Signature utilizes dark-mode resilient CSS wrappers with transparent PNGs and dual-contrast color palettes, ensuring your logo and text remain legible in both Light and Dark themes.",
  },
  {
    question: "Can I use this Apple Mail signature on my iPhone and iPad?",
    answer:
      "Yes! All signatures created with Sig Signature are 100% responsive and tested across iOS 16, 17, and 18. Follow our simple iOS installation steps above to carry your signature onto your mobile devices.",
  },
  {
    question: "Is this Apple Mail signature generator really free?",
    answer:
      "Yes. You can create, customize, and export up to 3 complete HTML email signatures 100% free with zero watermarks and no credit card required.",
  },
];

export default function AppleMailSignatureGeneratorPage() {
  return (
    <LandingMotionConfig>
      <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
        {/* Background ambient lighting matching website design system */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden"
        >
          <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-40 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
          <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-40 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
        </div>

        <BreadcrumbJsonLd
          items={[
            { name: "Home", url: "https://www.sigsignature.com" },
            {
              name: "Apple Mail Signature Generator",
              url: "https://www.sigsignature.com/apple-mail-signature-generator",
            },
          ]}
        />
        <FaqJsonLd faqs={appleMailFaqs} />

        <main className="flex-1">
          {/* SECTION 1: HERO SECTION */}
          <section className="relative flex min-h-[calc(100vh-80px)] items-center pt-8 pb-14 sm:pt-12 sm:pb-16 lg:py-0">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] my-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 xl:gap-14 items-center">
                {/* Left Column: Tag, Heading, Body copy, CTA button */}
                <div className="lg:col-span-6 text-left max-w-[551px]">
                  {/* Eyebrow Tag */}
                  <Reveal y={16} blur={6}>
                    <p
                      className="font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-4"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      FREE APPLE MAIL SIGNATURE GENERATOR
                    </p>
                  </Reveal>

                  {/* Main H1 Heading — Focus Keyword */}
                  <Reveal y={24} blur={8} delay={0.08}>
                    <h1
                      className="font-heading text-[38px] sm:text-[48px] lg:text-[54px] xl:text-[60px] font-semibold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Email Signature</span>
                      <span className="block">Apple Mail:</span>
                      <span className="block text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">Free Generator</span>
                    </h1>
                  </Reveal>

                  {/* Paragraph copy */}
                  <Reveal y={20} blur={6} delay={0.14}>
                    <p
                      className="mt-5 font-body text-sm sm:text-base lg:text-[15px] xl:text-base text-slate-600 leading-relaxed max-w-lg"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Create a professional signature for Apple Mail on Mac. Add your details, personalize the design, and bring a polished sign-off to every message.
                    </p>
                  </Reveal>

                  {/* Action CTA Button */}
                  <Reveal y={16} blur={4} delay={0.2}>
                    <div className="mt-7">
                      <Link
                        href="/signup"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3.5 font-body text-sm font-semibold text-white shadow-sm transition hover:opacity-95 hover:shadow-md cursor-pointer active:scale-95"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        <span>Create for Apple Mail</span>
                        <span>→</span>
                      </Link>
                    </div>
                  </Reveal>

                  {/* Free to start note */}
                  <Reveal y={16} blur={4} delay={0.24}>
                    <p
                      className="mt-3 text-xs text-slate-400 font-body"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Free for up to 3 signatures. No credit card required.
                    </p>
                  </Reveal>
                </div>

                {/* Right Column: Hero Window Mockup with Alex Morgan Signature */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <Reveal y={24} blur={8} delay={0.15} className="w-full flex justify-center lg:justify-end">
                    <figure className="relative w-full max-w-[560px] xl:max-w-[590px] 2xl:max-w-[620px]">
                      <Image
                        src="/og-image.png"
                        alt="Apple Mail signature generator free online tool on macOS Sequoia"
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

          {/* SECTION 2: Export & Preview Capabilities */}
          <section className="py-16 sm:py-20 lg:py-24">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
                <div>
                  <Reveal y={20} blur={6}>
                    <h2
                      className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#022977] tracking-tight leading-[1.15]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Great in the editor.</span>
                      <span className="block">Ready for the inbox.</span>
                    </h2>
                  </Reveal>
                </div>
                <div className="max-w-md">
                  <Reveal y={16} blur={4} delay={0.1}>
                    <p
                      className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Get a production-ready HTML signature or export a high-quality image. Choose the format that fits your workflow.
                    </p>
                  </Reveal>
                </div>
              </div>

              {/* 3 Pillars List: 01, 02, 03 */}
              <RevealGroup stagger={0.12} className="space-y-6 sm:space-y-8">
                {/* 01 */}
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
                        HTML export
                      </h3>
                    </div>
                    <div className="sm:w-3/5">
                      <p
                        className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Bring your signature into your email client with production-ready HTML table code that renders flawlessly in Apple Mail, Gmail, and Outlook.
                      </p>
                    </div>
                  </div>
                </RevealItem>

                {/* 02 */}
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
                        Image export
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

                {/* 03 */}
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
                        Email-client preview
                      </h3>
                    </div>
                    <div className="sm:w-3/5">
                      <p
                        className="font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Designed specifically for macOS Mail, iOS Mail, Outlook, and Superhuman. Test how your signature renders before rolling it out to your team.
                      </p>
                    </div>
                  </div>
                </RevealItem>
              </RevealGroup>
            </div>
          </section>

          {/* SECTION 3: Best Practices Comparison */}
          <section className="py-16 sm:py-20 lg:py-24 bg-[#FAFCFF] border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="mb-10 sm:mb-14">
                <Reveal y={20} blur={6}>
                  <h2
                    className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-slate-900 tracking-tight leading-[1.15]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Make every detail earn its place.
                  </h2>
                </Reveal>
              </div>

              {/* Two Cards Comparison: Left (Blue Gradient) vs Right (Light) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                {/* Left Card: Include what clients need */}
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
                            Add your full name, job role, company brand, and professional headshot to personalize your email sign-off.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            A direct way to connect
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Provide click-to-call phone numbers, direct appointment links, and active professional social profiles (LinkedIn, Portfolio).
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            Clean Apple-native styling
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Use standard system typography and crisp SVG/PNG icons that adapt seamlessly to macOS light and dark appearance.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>

                {/* Right Card: Avoid the distractions */}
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
                            Choose one primary call-to-action (like &apos;Book a Call&apos; or &apos;View Portfolio&apos;) rather than cluttering with 10 different links.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            An oversized banner
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Keep the signature compact and lightweight (&lt; 100KB) so reply threads don&apos;t get bloated or trigger spam filters.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            Broken image attachments
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Avoid local copy-paste images that turn into annoying paperclip attachments. Our CDN hosting keeps images embedded inline cleanly.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* SECTION 4: Live Customization Options */}
          <section className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                {/* Left Column: Heading and Feature Bullets */}
                <div className="lg:col-span-6 text-left">
                  <Reveal y={20} blur={6}>
                    <h2
                      className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#022977] tracking-tight leading-[1.15]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Your brand doesn&apos;t</span>
                      <span className="block">fit a default.</span>
                    </h2>
                  </Reveal>

                  <Reveal y={16} blur={4} delay={0.1}>
                    <p
                      className="mt-4 font-body text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Make the details feel like you. Customize your brand colors, fonts, logos, social icons, disclaimers, and layouts without writing a single line of HTML.
                    </p>
                  </Reveal>

                  {/* Feature Bullets with clean divided list layout */}
                  <div className="mt-8 divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Brand colors &amp; typography
                      </h3>
                      <p className="mt-1 font-body text-xs sm:text-sm text-slate-500 leading-relaxed">
                        Select hex codes that match your corporate brand guide and choose web-safe fonts optimized for Apple devices (SF Pro, Helvetica, Georgia).
                      </p>
                    </div>

                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Logos, social links, &amp; banners
                      </h3>
                      <p className="mt-1 font-body text-xs sm:text-sm text-slate-500 leading-relaxed">
                        Upload high-resolution logos, add clickable social badges, and attach promotional banners with UTM tracking parameters.
                      </p>
                    </div>

                    <div className="py-4 sm:py-5">
                      <h3
                        className="font-heading text-sm sm:text-[15px] font-bold text-[#172238]"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        Templates or a completely blank canvas
                      </h3>
                      <p className="mt-1 font-body text-xs sm:text-sm text-slate-500 leading-relaxed">
                        Start from our curated library of clean, modern email signature templates or start from scratch with custom dimensions.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Column: Visual Preview Card from Figma */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <div className="w-full max-w-[520px] rounded-[32px] sm:rounded-[36px] bg-[#EEF4FF] p-6 sm:p-8 lg:p-10 shadow-xs border border-[#D7E5FF] flex flex-col items-center text-center">
                    {/* The Nevon Signature Card with grid canvas effect */}
                    <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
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
                              Leadership Development Platform · Ceo
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs sm:text-[13px] font-body">
                              <span className="text-[#245FD4] font-medium">thenevon@gmail.com</span>
                              <span className="text-slate-300">|</span>
                              <span className="text-slate-500 font-medium">+655 863 1279</span>
                            </div>
                          </div>
                        </div>

                        {/* Horizontal Divider */}
                        <div className="my-4 border-t border-slate-200/80" />

                        {/* Bottom Actions Row: Solid Navy Badge Icon Squares + CTA Pill */}
                        <div className="flex items-center justify-between gap-3 pt-1">
                          {/* Solid Navy Badge Icon Squares */}
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A2558] text-white shadow-2xs">
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918" />
                              </svg>
                            </div>
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A2558] text-white shadow-2xs">
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                              </svg>
                            </div>
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0A2558] text-white shadow-2xs">
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                              </svg>
                            </div>
                          </div>

                          {/* CTA Pill */}
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#245FD4] bg-white px-3 py-1.5 font-heading text-xs font-semibold text-[#245FD4] shadow-2xs">
                            <span>Design for what&apos;s next</span>
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Caption: Watch the result update as you go in brand blue */}
                    <div className="mt-5 text-center w-full">
                      <p className="font-heading text-xs sm:text-sm font-semibold text-[#245FD4]">
                        Watch the result update as you go
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: Step-by-Step Installation Guide (High-Volume SEO Engine) */}
          <section className="py-16 sm:py-20 lg:py-24 bg-[#FCFCFC] border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="max-w-3xl mb-12 sm:mb-16">
                <Reveal y={20} blur={6}>
                  <p
                    className="font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-3"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    INSTALLATION TUTORIAL
                  </p>
                  <h2
                    className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-slate-900 tracking-tight leading-[1.18]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    How to Add HTML Signature to Apple Mail on Mac (Step-by-Step)
                  </h2>
                </Reveal>
                <Reveal y={16} blur={4} delay={0.1}>
                  <p
                    className="mt-4 font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Adding an HTML signature to macOS Mail used to require modifying hidden .mailsignature files in the Library directory. With Sig Signature, you can install your custom signature in less than 60 seconds without touching code:
                  </p>
                </Reveal>
              </div>

              {/* 6 Steps Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {/* Step 1 */}
                <Reveal y={20} blur={6} delay={0.05}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF2FF] text-[#022977] font-heading font-bold text-sm">
                          1
                        </span>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Design &amp; Generate Your Signature
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Select your preferred template on Sig Signature, fill in your contact details, and click &quot;Copy Signature&quot;.
                      </p>
                    </div>
                  </div>
                </Reveal>

                {/* Step 2 */}
                <Reveal y={20} blur={6} delay={0.1}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF2FF] text-[#022977] font-heading font-bold text-sm">
                          2
                        </span>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Open Apple Mail Preferences
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Launch the Mail app on your Mac. In the top menu bar, click Mail → Settings... (or Preferences... on older macOS) and select the Signatures tab.
                      </p>
                    </div>
                  </div>
                </Reveal>

                {/* Step 3 */}
                <Reveal y={20} blur={6} delay={0.15}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF2FF] text-[#022977] font-heading font-bold text-sm">
                          3
                        </span>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Create a New Signature Slot
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                        In the left column, select the email account you want to use. Then click the &quot;+&quot; button at the bottom of the middle column to create a new signature.
                      </p>
                    </div>
                  </div>
                </Reveal>

                {/* Step 4 */}
                <Reveal y={20} blur={6} delay={0.2}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF2FF] text-[#022977] font-heading font-bold text-sm">
                          4
                        </span>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Paste Your Signature
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Click into the signature preview box on the right. Delete the default text, and press Cmd + V to paste your generated Sig Signature.
                      </p>
                    </div>
                  </div>
                </Reveal>

                {/* Step 5 */}
                <Reveal y={20} blur={6} delay={0.25}>
                  <div className="h-full rounded-2xl border border-blue-200 bg-[#F5F8FF] p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#022977] text-white font-heading font-bold text-sm">
                          5
                        </span>
                        <h3 className="font-heading text-base font-bold text-[#022977]">
                          Lock Font Formatting (Crucial macOS Tip)
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-700 leading-relaxed">
                        At the bottom of the Signatures window, <strong>uncheck</strong> the box that says &quot;Always match my default message font&quot;. This ensures your custom fonts, colors, and layout stay locked exactly as designed.
                      </p>
                    </div>
                  </div>
                </Reveal>

                {/* Step 6 */}
                <Reveal y={20} blur={6} delay={0.3}>
                  <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF2FF] text-[#022977] font-heading font-bold text-sm">
                          6
                        </span>
                        <h3 className="font-heading text-base font-bold text-slate-900">
                          Assign as Default
                        </h3>
                      </div>
                      <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                        Set &quot;Choose Signature&quot; to your newly created signature. Compose a new email to see your pixel-perfect HTML signature live!
                      </p>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* SECTION 6: iPhone & iPad iOS Setup */}
          <section className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="max-w-3xl mb-12 sm:mb-16">
                <Reveal y={20} blur={6}>
                  <p
                    className="font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-3"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    MOBILE SYNCHRONIZATION
                  </p>
                  <h2
                    className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-slate-900 tracking-tight leading-[1.18]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    How to Add Your Email Signature on iPhone &amp; iPad
                  </h2>
                </Reveal>
                <Reveal y={16} blur={4} delay={0.1}>
                  <p
                    className="mt-4 font-body text-sm sm:text-base text-slate-600 leading-relaxed"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Need your professional signature on the go? You can easily sync your Sig Signature to iOS Mail:
                  </p>
                </Reveal>
              </div>

              {/* iOS 5-step numbered horizontal cards */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 sm:gap-6">
                <div className="rounded-2xl border border-slate-200/80 bg-[#FAFCFF] p-5 shadow-xs">
                  <span className="font-heading text-xs font-bold text-[#245FD4] uppercase">Step 1</span>
                  <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Send an email containing your new signature from your Mac to yourself, or open your Sig Signature dashboard on iPhone Safari.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#FAFCFF] p-5 shadow-xs">
                  <span className="font-heading text-xs font-bold text-[#245FD4] uppercase">Step 2</span>
                  <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Select and Copy the signature directly from the email body or web dashboard.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#FAFCFF] p-5 shadow-xs">
                  <span className="font-heading text-xs font-bold text-[#245FD4] uppercase">Step 3</span>
                  <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    On your iPhone, navigate to <strong>Settings → Mail → Signature</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-[#FAFCFF] p-5 shadow-xs">
                  <span className="font-heading text-xs font-bold text-[#245FD4] uppercase">Step 4</span>
                  <p className="mt-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    Tap your email account, paste the signature, and give your phone a gentle physical shake.
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-200 bg-[#EEF4FF] p-5 shadow-xs">
                  <span className="font-heading text-xs font-bold text-[#022977] uppercase">Step 5 (Magic Tip)</span>
                  <p className="mt-2 text-xs sm:text-sm text-[#022977] leading-relaxed font-medium">
                    Tap &quot;Undo Change Attributes&quot; in the pop-up prompt. This preserves the original HTML layout, colors, and links on iOS!
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 7: Frequently Asked Questions (FAQ Section + Schema) */}
          <section className="py-16 sm:py-20 lg:py-24 bg-[#FAFCFF] border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="max-w-3xl mb-12 sm:mb-16">
                <Reveal y={20} blur={6}>
                  <p
                    className="font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-3"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    FREQUENTLY ASKED QUESTIONS
                  </p>
                  <h2
                    className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-slate-900 tracking-tight leading-[1.18]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Frequently Asked Questions About Apple Mail Signatures
                  </h2>
                </Reveal>
              </div>

              {/* FAQ Accordion / Cards List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                {appleMailFaqs.map((faq, idx) => (
                  <Reveal key={faq.question} y={16} blur={6} delay={idx * 0.08}>
                    <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
                      <div>
                        <h3 className="font-heading text-base sm:text-lg font-bold text-slate-900 mb-3">
                          {faq.question}
                        </h3>
                        <p className="font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 8: FINAL BOTTOM CTA BANNER: Make your next introduction count. */}
          <section
            className="py-16 sm:py-20 lg:py-24 text-white text-center"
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
                  Create a clean, retina-ready Apple Mail signature that showcases your identity, contact details, and brand in every email.
                </p>
              </Reveal>
              <Reveal y={16} blur={4} delay={0.18}>
                <div className="mt-8 flex flex-col items-center justify-center gap-3">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 font-body text-sm font-semibold text-[#002B7F] shadow-sm transition hover:bg-slate-100 hover:shadow-md cursor-pointer"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>Create Your Free Apple Mail Signature</span>
                  </Link>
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
