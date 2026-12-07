import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/contact/ContactForm";
import { ContactPageJsonLd, BreadcrumbJsonLd } from "@/components/seo/StructuredData";

export const metadata: Metadata = {
  title: "Contact Us | Sig Signature",
  description:
    "Get in touch with the Sig Signature team for technical support, business partnerships, or product inquiries.",
  alternates: {
    canonical: "https://www.sigsignature.com/contact",
  },
  openGraph: {
    title: "Contact Us | Sig Signature",
    description:
      "Get in touch with the Sig Signature team for technical support, custom template designs, and corporate partnership inquiries.",
    url: "https://www.sigsignature.com/contact",
    siteName: "Sig Signature",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Contact Sig Signature Support",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact Us | Sig Signature",
    description:
      "Get in touch with the Sig Signature team for technical support and product inquiries.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

export default function ContactPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-surface font-body text-slate-900 selection:bg-brand selection:text-white">
      {/* Background ambient lighting matching Figma design system */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] overflow-hidden"
      >
        <div className="absolute -right-[200px] -top-[240px] h-[480px] w-[560px] rounded-full bg-[#C4DFFB] opacity-50 blur-[80px] lg:-right-[372px] lg:-top-[475px] lg:h-[946px] lg:w-[1103px] lg:blur-[162px]" />
        <div className="absolute -right-[100px] -top-[170px] h-[300px] w-[320px] rounded-full bg-[#F0F8F5] opacity-50 blur-[80px] lg:-right-[216px] lg:-top-[350px] lg:h-[598px] lg:w-[616px] lg:blur-[162px]" />
      </div>

      <ContactPageJsonLd />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: "Contact Us", url: "https://www.sigsignature.com/contact" },
        ]}
      />

      <main className="flex-1">
        {/* Keep the hero clear of the floating mobile navbar without excessive top whitespace. */}
        <section className="pt-20 pb-14 sm:pt-24 sm:pb-16 lg:pt-8 lg:pb-24">
          <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            {/* Header: Title & Subtitle */}
            <div className="max-w-3xl">
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.17]">
                Good conversations. <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">Better signatures.</span>
              </h1>
              <p className="mt-3 font-body text-sm text-[#5A5A5A] sm:text-base leading-relaxed">
                Need a hand, have a product question, or want to share an idea? You&apos;re in the right place to connect.
              </p>
            </div>

            {/* Top 2 Dedicated Direct Contact Cards */}
            <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Card 1: Direct Email Support */}
              <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 sm:p-7 shadow-xs">
                <div>
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#245FD4] to-[#022977] text-white shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-heading text-[17px] sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
                        Direct Email Support
                      </h2>
                      <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#245FD4]/15 bg-[#EFF6FF] px-2 py-0.5 text-[11px] sm:text-xs font-medium text-[#245FD4]">
                        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#245FD4]/70" />
                        Response within 24 hours
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Have questions regarding corporate billing, account access, or technical setups? Reach out directly to our engineering and support desk.
                  </p>
                  <p className="mt-3 font-heading text-sm font-semibold text-[#022977]">
                    support@sigsignature.com
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200/80">
                  <a
                    href="mailto:support@sigsignature.com"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>Send Email</span>
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                </div>
              </div>

              {/* Card 2: Social & Community Channels */}
              <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 sm:p-7 shadow-xs">
                <div>
                  <div className="flex items-start sm:items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#245FD4] to-[#022977] text-white shadow-xs">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.999-3.199a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-heading text-[17px] sm:text-lg font-bold text-slate-900 tracking-tight leading-snug [text-wrap:balance]">
                        Social &amp; Community Channels
                      </h2>
                      <span className="mt-1 block text-xs font-medium text-slate-500">
                        Follow updates &amp; connect with creators
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 font-body text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Join our creator community, discover new email signature design trends, or drop us a direct message across our official platform profiles.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-200/80 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
                  <a
                    href="https://www.linkedin.com/company/sig-signature/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sig Signature on LinkedIn"
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-[#245FD4] transition"
                  >
                    <svg className="h-4 w-4 fill-current text-[#0A66C2]" viewBox="0 0 24 24">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                    </svg>
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href="https://x.com/SigSignature_"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sig Signature on X"
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-slate-900" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                    <span>Twitter / X</span>
                  </a>
                  <a
                    href="https://www.instagram.com/sigsignature_com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sig Signature on Instagram"
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-[#E4405F] transition"
                  >
                    <svg className="h-4 w-4 text-[#E4405F]" fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor">
                      <rect x="2" y="2" width="20" height="20" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1.25" fill="currentColor" stroke="none" />
                    </svg>
                    <span>Instagram</span>
                  </a>
                  <a
                    href="https://www.facebook.com/profile.php?id=61595216736684"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sig Signature on Facebook"
                    className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-[#1877F2] transition"
                  >
                    <svg className="h-4 w-4 fill-current text-[#1877F2]" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span>Facebook</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Main 2-Column Responsive Layout */}
            <div className="mt-8 lg:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left Column: Info Cards & Quick Help */}
              <div className="order-2 lg:order-1 lg:col-span-4 space-y-6">
                {/* Card 1: How can we help? */}
                <div className="rounded-3xl border border-slate-200/90 bg-[#F8FAFC] p-6 sm:p-7 shadow-xs">
                  <h2 className="font-heading text-lg font-bold text-slate-900 tracking-tight">
                    How can we help?
                  </h2>
                  <div className="mt-5 space-y-5">
                    {/* Item 1 */}
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-[#245FD4] shadow-xs">
                        <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <circle cx="12" cy="12" r="4" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-slate-900">
                          A little technical help
                        </h3>
                        <p className="mt-0.5 font-body text-xs text-slate-500 leading-relaxed">
                          Tell us about your editor, export, or email-client issue.
                        </p>
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-[#245FD4] shadow-xs">
                        <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 18h6m-5 4h4m1.09-8a6 6 0 1 0-6.18 0c.54.4.88 1.03.88 1.7V17h4.42v-1.3c0-.67.34-1.3.88-1.7Z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-slate-900">
                          An idea worth sharing
                        </h3>
                        <p className="mt-0.5 font-body text-xs text-slate-500 leading-relaxed">
                          Suggest a template, improvement, or a new way to use signatures.
                        </p>
                      </div>
                    </div>

                    {/* Item 3 */}
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-[#245FD4] shadow-xs">
                        <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-heading text-sm font-bold text-slate-900">
                          Privacy &amp; data
                        </h3>
                        <p className="mt-0.5 font-body text-xs text-slate-500 leading-relaxed">
                          Ask about your information or make an account data request.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 2: The answer may be one click away. */}
                <div className="rounded-3xl border border-blue-200/70 bg-[#EFF6FF] p-6 sm:p-7 shadow-xs">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#245FD4] shadow-2xs">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                    </svg>
                  </div>
                  <h3 className="font-heading mt-3.5 text-base font-bold text-slate-900 tracking-tight">
                    The answer may be one click away.
                  </h3>
                  <p className="mt-1 font-body text-xs text-slate-600 leading-relaxed">
                    Explore setup guides for Gmail and Outlook, export tips, and common questions.
                  </p>
                  <Link
                    href="/help"
                    className="mt-4 inline-flex items-center gap-1.5 font-heading text-xs font-semibold text-[#245FD4] hover:underline"
                  >
                    <span>Visit Help &amp; Support</span>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </Link>
                </div>

                {/* Security note */}
                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-body px-1">
                  <svg className="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  <span>Please don&apos;t send passwords, payment details, or sensitive personal information.</span>
                </div>
              </div>

              {/* Right Column: Interactive Contact Form */}
              <div className="order-1 lg:order-2 lg:col-span-8">
                <ContactForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Full-width horizontal divider line above Footer */}
      <div className="w-full border-t border-[#D7D7D7]" />
    </div>
  );
}
