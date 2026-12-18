import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import { CANONICAL_SITE_URL } from "@/lib/seo";

const termsUrl = `${CANONICAL_SITE_URL}/terms`;
const description =
  "Read the terms for Sig Signature accounts, email signatures, PDF signing, plan limits, and account closure.";
const termsDate = "2026-12-15";
const termsDateLabel = "15 December 2026";

export const metadata: Metadata = {
  title: "Terms of Service | Sig Signature",
  description,
  alternates: { canonical: termsUrl },
  openGraph: {
    title: "Terms of Service | Sig Signature",
    description,
    url: termsUrl,
    siteName: "Sig Signature",
    images: [
      {
        url: `${CANONICAL_SITE_URL}/og-image.png`,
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
    description,
    images: [`${CANONICAL_SITE_URL}/og-image.png`],
  },
};

const linkClass = "font-semibold text-brand underline underline-offset-2 hover:text-[#022977]";

const termsList = [
  {
    id: "acceptance",
    title: "Acceptance of these terms",
    content: (
      <p>
        The Nevon operates Sig Signature. By creating an account or using the service, you agree to these terms.
        If you use the service on behalf of an organization, you confirm that you have authority to agree on its behalf.
        See our <Link href="/privacy" className={linkClass}>Privacy Policy</Link> for how we handle personal information.
      </p>
    ),
  },
  {
    id: "your-account",
    title: "Your account",
    content: (
      <p>
        You must be legally able to agree to these terms to create an account. Provide accurate registration information and keep it up to date.
        You are responsible for protecting your sign-in details and for activity carried out through your account.
        Keep workspace access limited to authorized users and follow your plan’s usage limits.
      </p>
    ),
  },
  {
    id: "responsible-use",
    title: "Responsible use",
    content: (
      <p>
        Use the service and your exports lawfully. Do not impersonate another person, misrepresent an affiliation, upload harmful material,
        infringe intellectual property or use the service to support spam or fraud. Interfering with the platform, attempting unauthorized
        access and circumventing security or usage limits are prohibited.
      </p>
    ),
  },
  {
    id: "your-content",
    title: "Your content and ownership",
    content: (
      <p>
        You retain the rights you have in your text, logos, images and other material. When you submit content to Sig Signature, you give us
        permission to host, process and display it as needed to provide the service. You must have the rights and permissions to use everything you submit.
      </p>
    ),
  },
  {
    id: "plans",
    title: "Basic and Pro plans",
    content: (
      <>
        <p>
          Basic is the free plan. The standard allowance is up to three personal email signature creations per account.
          Creating a duplicate uses a slot. Deleting a signature does not restore a creation slot.
        </p>
        <p>
          A qualifying referral gives you 30 days of Pro access without payment details or an automatic charge when it expires.
          When Pro access ends, Basic limits apply to future use. Paid checkout is currently unavailable.
          See <Link href="/pricing" className={linkClass}>Pricing</Link> for the current plan options.
        </p>
      </>
    ),
  },
  {
    id: "pdf-signing",
    title: "PDF signing",
    content: (
      <>
        <p>
          The <Link href="/e-signature#upload" className={linkClass}>PDF signer</Link> adds visible marks, such as drawn or typed signatures,
          to a PDF in your browser. You retain the rights you have in your documents and signatures and must have permission to use the
          document and apply each signature. Download and keep any copy you need.
        </p>
        <p>
          The tool adds the mark without verifying a signer’s identity or applying a certificate-based digital signature.
          Whether a signed PDF is suitable depends on the document, applicable law and the recipient’s requirements.
          Check whether you need a separate signing, witnessing or verification process before relying on the file.
        </p>
      </>
    ),
  },
  {
    id: "exports-and-integrations",
    title: "Exports and third-party services",
    content: (
      <p>
        You may use email signature exports in compatible email clients, subject to your plan and the rights in the content.
        Email clients and third-party services have their own terms, technical restrictions and privacy practices.
        Their rendering and functionality can change independently of Sig Signature.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Service changes and availability",
    content: (
      <p>
        We may improve, update or discontinue features as the service evolves. Maintenance, technical issues and events outside our reasonable
        control may affect availability. Where a material change affects a paid service, we will provide notice or remedies where required by law.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and liability",
    content: (
      <p>
        The service is provided subject to the warranties and protections required by applicable law.
        To the extent permitted by law, we do not guarantee uninterrupted access or identical results across every email client.
        Responsibility for losses depends on the circumstances and the applicable legal requirements.
      </p>
    ),
  },
  {
    id: "ending-use",
    title: "Suspension and ending use",
    content: (
      <>
        <p>
          We may restrict or suspend access where reasonably necessary to address a breach, security risk, unlawful conduct or legal obligation.
          A suspension can prevent you from signing in or accessing saved designs. Where appropriate, we will explain the reason and give you
          an opportunity to resolve the issue.
        </p>
        <p>
          You can stop using the service at any time or delete your account in{" "}
          <Link href="/settings#data-privacy" className={linkClass}>Settings → Data &amp; privacy</Link>.
          Download your account data and export any signatures you need before deleting the account. Deletion ends access to the account,
          its saved designs and any remaining Pro access. Our <Link href="/privacy#retention-and-deletion" className={linkClass}>retention and deletion policy</Link>{" "}
          explains what can remain after closure.
        </p>
      </>
    ),
  },
  {
    id: "updates-and-contact",
    title: "Updates, questions and disputes",
    content: (
      <p>
        We publish updated terms and their effective date on this page. Where applicable law requires advance notice of a material change,
        we give notice before the revised terms take effect. <Link href="/contact" className={linkClass}>Contact us</Link> with a question
        about these terms or to raise a concern about the service.
      </p>
    ),
  },
];

const sectionGroups = [
  { id: "acceptance", title: "Getting started", description: "Acceptance, accounts and responsible use" },
  { id: "your-content", title: "Your work and plan", description: "Ownership, plans, PDF signing and exports" },
  { id: "availability", title: "Service and support", description: "Availability, liability, ending use and updates" },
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

      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: CANONICAL_SITE_URL },
          { name: "Terms of Service", url: termsUrl },
        ]}
      />

      <main className="flex-1">
        {/* HERO HEADER */}
        {/* Max width, horizontal padding, and alignment aligned directly with the Navbar logo */}
        <section className="pt-20 pb-8 sm:pt-24 sm:pb-10 lg:pt-12 lg:pb-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold text-[#022977] tracking-tight leading-[1.12]">
              Terms of Service
            </h1>
            <p className="mt-3 font-body text-sm sm:text-base lg:text-[17px] text-[#5A5A5A] max-w-2xl leading-relaxed">
              These terms apply to your Sig Signature account, email signatures and use of the PDF signer.
            </p>
            <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-semibold text-slate-800">Effective</dt>
                <dd><time dateTime={termsDate}>{termsDateLabel}</time></dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-semibold text-slate-800">Last updated</dt>
                <dd><time dateTime={termsDate}>{termsDateLabel}</time></dd>
              </div>
            </dl>
          </div>
        </section>

        <nav
          aria-label="Terms sections"
          className="w-full text-white shadow-xs"
          style={{
            background:
              "linear-gradient(100.16deg, #245FD4 1.32%, #00359F 50.19%, #00143C 100%)",
          }}
        >
          <ul className="mx-auto grid max-w-[1440px] gap-2 px-4 py-4 sm:grid-cols-3 sm:gap-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            {sectionGroups.map((group) => (
              <li key={group.id}>
                <a
                  href={`#${group.id}`}
                  className="block rounded-lg px-3 py-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span className="block font-heading text-base font-semibold sm:text-lg">{group.title}</span>
                  <span className="mt-1 block text-xs text-white/80 sm:text-[13px]">{group.description}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section className="pt-12 pb-8 sm:pt-16 sm:pb-10 lg:pt-20 lg:pb-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 divide-y divide-[#E2E8F0] 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
            {termsList.map((term, index) => (
              <section
                key={term.id}
                id={term.id}
                className="grid scroll-mt-28 grid-cols-1 py-8 last:pb-0 sm:grid-cols-[80px_1fr] sm:gap-8 sm:py-10 lg:grid-cols-[100px_1fr] lg:gap-12"
              >
                <div aria-hidden className="font-heading text-2xl sm:text-3xl lg:text-[32px] font-bold text-[#022977] pt-0.5 sm:pt-1">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div className="mt-2 sm:mt-0">
                  <h2 className="font-heading text-xl sm:text-2xl lg:text-[28px] font-semibold text-[#101828]">
                    {term.title}
                  </h2>
                  <div className="font-body mt-3 w-full text-sm sm:text-base leading-relaxed text-[#5A5A5A] space-y-3">
                    {term.content}
                  </div>
                </div>
              </section>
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
          <div className="mx-auto max-w-[1440px] px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8 lg:py-20 xl:px-12">
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-5xl font-semibold text-white leading-tight">
              Have questions about our terms?
            </h2>
            <p className="mx-auto mt-4 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base lg:text-[19px] lg:leading-6">
              Need help understanding our terms or how they apply to your use of Sig Signature? We’re here to help.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex min-h-11 w-full max-w-[260px] items-center justify-center rounded-full bg-[#F5FAFC] px-6 py-2 text-sm font-medium text-[#00359F] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:mt-8 sm:text-base"
            >
              Contact our team
            </Link>
            <p className="mt-3 text-xs tracking-[0.08em] text-white/90 sm:text-[13px]">
              We’re happy to clarify anything you need.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
