import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";

export const metadata: Metadata = {
  title: "Terms of Service | Sig Signature",
  description:
    "The agreement behind your account, your designs, and your use of Sig Signature. Please read these terms before using the service.",
  alternates: {
    canonical: "https://www.sigsignature.com/terms",
  },
  openGraph: {
    title: "Terms of Service | Sig Signature",
    description:
      "The agreement behind your account, your designs, and your use of Sig Signature. Please read these terms before using the service.",
    url: "https://www.sigsignature.com/terms",
    siteName: "Sig Signature",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Sig Signature Terms of Service",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service | Sig Signature",
    description:
      "The agreement behind your account, your designs, and your use of Sig Signature.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

interface TermItem {
  number: string;
  title: string;
  content: string;
}

const termsList: TermItem[] = [
  {
    number: "01",
    title: "Acceptance of these terms",
    content:
      "By creating an account or using Sig Signature, you agree to these terms and any policies referenced in them. If you use the service on behalf of an organization, you confirm that you have authority to act for it. If you do not agree, do not access or use the service.",
  },
  {
    number: "02",
    title: "Your account",
    content:
      "Provide accurate registration information and keep it up to date. You are responsible for protecting your sign-in details and for activity carried out through your account. Do not share access in a way that bypasses plan limits or gives unauthorized people access to your workspace.",
  },
  {
    number: "03",
    title: "Responsible use",
    content:
      "Use the editor and exported signatures lawfully. Do not impersonate another person, misrepresent an affiliation, upload harmful material, infringe intellectual property, or use the service to support spam or fraud. Do not interfere with the platform, attempt unauthorized access, or circumvent security or usage limits.",
  },
  {
    number: "04",
    title: "Your content & ownership",
    content:
      "You retain ownership of the text, logos, images and other materials you upload. You grant Sig Signature the limited permission needed to host, process and display those materials to provide the service. You must have the rights and permissions necessary to use everything you submit.",
  },
  {
    number: "05",
    title: "Plans, billing & cancellation",
    content:
      "The features, limits and price of a paid plan are shown before purchase. See checkout terms for the billing cycle, renewal arrangements and applicable taxes. Where a subscription renews automatically, cancel before the next renewal to avoid the next charge, subject to applicable law.",
  },
  {
    number: "06",
    title: "Exports & third-party services",
    content:
      "You may use signature exports in compatible email clients, subject to your plan and the rights in the content. Email clients and third-party services have their own terms, technical restrictions and privacy practices. Their rendering or functionality may change independently of Sig Signature.",
  },
  {
    number: "07",
    title: "Service changes & availability",
    content:
      "We may improve, update or discontinue features as the service evolves. Availability can be affected by maintenance, technical issues and events outside our reasonable control. Where a material change affects a paid service, we will provide notice or remedies where required by law.",
  },
  {
    number: "08",
    title: "Disclaimers & liability",
    content:
      "The service is provided subject to the warranties and protections required by applicable law. To the extent permitted by law, we do not guarantee uninterrupted access or identical results across every email client. Responsibility for losses depends on the circumstances and the applicable legal requirements.",
  },
  {
    number: "09",
    title: "Suspension & ending use",
    content:
      "You can stop using the service at any time. We may restrict or suspend access where reasonably necessary to address a breach, a security risk, unlawful conduct, or a legal obligation. Where appropriate, we will explain the reason and give you an opportunity to resolve the issue.",
  },
  {
    number: "10",
    title: "Updates, questions & disputes",
    content:
      "Material changes to these terms will be communicated through an appropriate channel before they take effect where required. The published version should identify its effective date. For questions about these terms, or to raise a concern, start with the Contact Us page so we can help resolve it.",
  },
];

export default function TermsPage() {
  return (
    <div className="relative isolate flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
      {/* Background ambient lighting from Figma system */}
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
          { name: "Terms of Service", url: "https://www.sigsignature.com/terms" },
        ]}
      />

      <main className="flex-1">
        {/* HERO HEADER */}
        {/* Max width, horizontal padding, and alignment aligned directly with the Navbar logo */}
        <section className="pt-20 pb-8 sm:pt-10 sm:pb-10 lg:pt-12 lg:pb-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#022977] tracking-tight leading-[1.12]">
              Terms of service.
            </h1>
            <p className="mt-3 font-body text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-2xl leading-relaxed">
              The agreement behind your account, your designs, and your use of Sig Signature.
              <br className="hidden sm:inline" />
              {" "}Please read these terms before using the service.
            </p>
          </div>
        </section>

        {/* BLUE NAV / CATEGORY BANNER (01-03, 04-06, 07-10) */}
        <section
          className="w-full text-white shadow-xs"
          style={{
            background:
              "linear-gradient(100.16deg, #245FD4 1.32%, #00359F 50.19%, #00143C 100%)",
          }}
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 py-5 sm:py-6 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
              {/* Pillar 1 */}
              <div>
                <span className="block font-body text-[11px] font-medium tracking-wide text-white/60">
                  01 - 03
                </span>
                <h3 className="font-heading mt-1 text-base sm:text-lg font-semibold text-white">
                  Getting started
                </h3>
                <p className="font-body mt-1 text-xs sm:text-[13px] text-white/70">
                  Acceptance · Accounts · Responsible use
                </p>
              </div>

              {/* Pillar 2 */}
              <div>
                <span className="block font-body text-[11px] font-medium tracking-wide text-white/60">
                  04 - 06
                </span>
                <h3 className="font-heading mt-1 text-base sm:text-lg font-semibold text-white">
                  Your work &amp; your plan
                </h3>
                <p className="font-body mt-1 text-xs sm:text-[13px] text-white/70">
                  Content · Subscriptions · Integrations
                </p>
              </div>

              {/* Pillar 3 */}
              <div>
                <span className="block font-body text-[11px] font-medium tracking-wide text-white/60">
                  07 - 10
                </span>
                <h3 className="font-heading mt-1 text-base sm:text-lg font-semibold text-white">
                  The important details
                </h3>
                <p className="font-body mt-1 text-xs sm:text-[13px] text-white/70">
                  Availability · Liability · Ending use · Contact
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* NUMBERED TERMS LIST (01 through 10) */}
        <section className="py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 divide-y divide-[#E2E8F0] 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            {termsList.map((term) => (
              <div
                key={term.number}
                className="grid grid-cols-1 py-8 sm:grid-cols-[80px_1fr] sm:gap-8 sm:py-10 lg:grid-cols-[100px_1fr] lg:gap-12"
              >
                {/* Number */}
                <div className="font-heading text-2xl sm:text-3xl lg:text-[32px] font-semibold text-[#101828]">
                  {term.number}
                </div>

                {/* Title & Body */}
                <div className="mt-2 sm:mt-0">
                  <h2 className="font-heading text-xl sm:text-2xl lg:text-[28px] font-semibold text-[#101828]">
                    {term.title}
                  </h2>
                  <p className="font-body mt-3 max-w-4xl text-sm sm:text-base leading-relaxed text-[#5A5A5A]">
                    {term.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* BLUE CTA BANNER: "Have questions about our terms?" */}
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
              Need help understanding our terms or how they apply to your use of Sig Signature? We&apos;re here to help.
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
