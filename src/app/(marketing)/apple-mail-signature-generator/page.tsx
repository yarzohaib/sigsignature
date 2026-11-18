import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import AppleMailGeneratorHeroMockup from "@/components/seo-landing/AppleMailGeneratorHeroMockup";
import LandingMotionConfig from "@/components/motion/LandingMotionConfig";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion";

export const metadata: Metadata = {
  title: "Apple Mail Signature Generator — Free Mac & iOS Email Signatures | Sig Signature",
  description:
    "Create a professional email signature for Apple Mail on Mac. Add your details, personalize the design, and bring a polished sign-off to every message. Free to start.",
  alternates: {
    canonical: "https://www.sigsignature.com/apple-mail-signature-generator",
  },
  openGraph: {
    title: "Apple Mail Signature Generator — Free Mac & iOS Email Signatures | Sig Signature",
    description:
      "Create a professional email signature for Apple Mail on Mac. Add your details, personalize the design, and bring a polished sign-off to every message. Free to start.",
    url: "https://www.sigsignature.com/apple-mail-signature-generator",
    siteName: "Sig Signature",
    type: "website",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Apple Mail signature generator — Sig Signature free online tool",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Apple Mail Signature Generator — Free Mac & iOS Email Signatures | Sig Signature",
    description:
      "Create a professional email signature for Apple Mail on Mac. Add your details, personalize the design, and bring a polished sign-off to every message. Free to start.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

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

        <main className="flex-1">
          {/* SECTION 1: HERO SECTION */}
          <section className="relative flex min-h-[calc(100vh-80px)] items-center pt-8 pb-14 sm:pt-12 sm:pb-16 lg:py-0">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] my-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-center">
                {/* Left Column: Tag, Heading, Body copy, CTA button */}
                <div className="lg:col-span-5 text-left max-w-[551px]">
                  {/* Tagline / Subtitle */}
                  <Reveal y={16} blur={6}>
                    <p
                      className="font-heading text-xs sm:text-[13px] font-semibold tracking-wider text-[#245FD4] uppercase mb-4"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      FREE APPLE MAIL SIGNATURE GENERATOR
                    </p>
                  </Reveal>

                  {/* Heading matching Figma: Apple Mail Signature Generator */}
                  <Reveal y={24} blur={8} delay={0.08}>
                    <h1
                      className="font-heading text-[40px] sm:text-[50px] lg:text-[56px] xl:text-[62px] font-semibold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      <span className="block">Apple Mail</span>
                      <span className="block">Signature</span>
                      <span className="block text-[#022977]">Generator</span>
                    </h1>
                  </Reveal>

                  {/* Paragraph copy from Figma */}
                  <Reveal y={20} blur={6} delay={0.14}>
                    <p
                      className="mt-5 font-body text-sm sm:text-base lg:text-[15px] xl:text-base text-slate-600 leading-relaxed max-w-lg"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Create a professional signature for Apple Mail on Mac. Add your details, personalize the design, and bring a polished sign-off to every message.
                    </p>
                  </Reveal>

                  {/* Action CTA Button from Figma */}
                  <Reveal y={16} blur={4} delay={0.2}>
                    <div className="mt-7">
                      <Link
                        href="/signup"
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3.5 font-body text-sm font-semibold text-white shadow-sm transition hover:opacity-95 hover:shadow-md cursor-pointer active:scale-95"
                        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                      >
                        <span>Create for Apple Mail</span>
                        <span>›</span>
                      </Link>
                    </div>
                  </Reveal>

                  {/* Free to start note */}
                  <Reveal y={16} blur={4} delay={0.24}>
                    <p
                      className="mt-3 text-xs text-slate-400 font-body"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      Free to start · No credit card · No developer
                    </p>
                  </Reveal>
                </div>

                {/* Right Column: Hero Window Mockup with Alex Morgan Signature */}
                <div className="lg:col-span-7 flex justify-center lg:justify-end">
                  <Reveal y={24} blur={8} delay={0.15} className="w-full">
                    <figure className="relative">
                      <Image
                        src="/og-image.png"
                        alt="Apple Mail signature generator free online tool"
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

          {/* SECTION 2: Great in the editor. Ready for the inbox. */}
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

              {/* 3 Pillars List: 01, 02, 03 from Figma */}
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
                        Bring your signature into your email client with production-ready HTML.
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
                        Download a high-quality image for the places where you need one.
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
                        Designed for Gmail, Outlook, Superhuman and more. Test in your preferred client before rollout.
                      </p>
                    </div>
                  </div>
                </RevealItem>
              </RevealGroup>
            </div>
          </section>

          {/* SECTION 3: Make every detail earn its place. */}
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
                            Add your name, role, brokerage, and professional photo to personalize your signature.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            A direct way to connect
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            Professional email, direct phone, website, and service area if useful.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-white">
                            Required business details
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                            License information and brokerage disclosures appropriate to your market.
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
                            Choose one primary next step rather than promoting every channel.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            An oversized banner
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Keep the signature compact enough to work well in a reply thread.
                          </p>
                        </div>

                        <div>
                          <h4 className="font-heading text-base font-semibold text-slate-900">
                            Outdated property information
                          </h4>
                          <p className="mt-1 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Remove expired listing links and update campaign content regularly.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* SECTION 4: Your brand doesn't fit a default. */}
          <section className="py-16 sm:py-20 lg:py-24 bg-white border-t border-slate-200/80">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                {/* Left Column: Heading and 3 Line Items */}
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
                      Make the details feel like you. Customize your colors, fonts, logo, social icons, banners and layout without writing a line of HTML.
                    </p>
                  </Reveal>

                  {/* 3 Line Items with full-width subtle underline dividers matching Figma */}
                  <div className="mt-8 space-y-4">
                    <div className="pb-3 border-b border-slate-200/80">
                      <span
                        className="font-body text-sm sm:text-[15px] font-semibold text-[#172238]"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Brand colors &amp; typography
                      </span>
                    </div>
                    <div className="pb-3 border-b border-slate-200/80">
                      <span
                        className="font-body text-sm sm:text-[15px] font-semibold text-[#172238]"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Logos, social links &amp; banners
                      </span>
                    </div>
                    <div className="pb-3 border-b border-slate-200/80">
                      <span
                        className="font-body text-sm sm:text-[15px] font-semibold text-[#172238]"
                        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                      >
                        Templates or a completely blank canvas
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Visual Preview Card from Figma */}
                <div className="lg:col-span-6 flex justify-center lg:justify-end">
                  <div className="w-full max-w-[480px] rounded-3xl bg-[#EEF4FF] p-8 sm:p-10 shadow-xs border border-[#D7E5FF] flex flex-col items-center text-center">
                    {/* The Nevon Signature Badge */}
                    <div className="w-full bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex items-center gap-4 text-left">
                      <div className="h-12 w-12 rounded-full bg-gradient-to-tr from-[#022977] to-[#245FD4] shrink-0 shadow-xs" />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-heading text-sm font-bold text-slate-900">
                          The Nevon
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Leadership Platform • Ceo
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          thenevon@gmail.com • + 655 863 1279
                        </p>
                        <div className="mt-2 flex items-center gap-1.5 text-[#245FD4]">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-[10px]">🌐</span>
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-[10px]">in</span>
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#EFF6FF] text-[10px]">📞</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 text-left w-full space-y-1">
                      <p className="font-heading text-xs font-semibold text-slate-800">
                        Fine-tune the details.
                      </p>
                      <p className="font-body text-xs text-slate-500">
                        Watch the result update as you go.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 5: BOTTOM CTA BANNER: Make your next introduction count. */}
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
                  Create a real estate email signature that puts your identity, brokerage, and next step in one place.
                </p>
              </Reveal>
              <Reveal y={16} blur={4} delay={0.18}>
                <div className="mt-8 flex flex-col items-center justify-center gap-3">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 font-body text-sm font-semibold text-[#002B7F] shadow-sm transition hover:bg-slate-100 hover:shadow-md cursor-pointer"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>Create Your Free Signature</span>
                  </Link>
                  <p className="text-xs text-white/70">
                    No credit card. No designer. No developer. Just you.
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
