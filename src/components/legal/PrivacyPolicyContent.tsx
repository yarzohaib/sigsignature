import type { ReactNode } from "react";
import Link from "next/link";

const POLICY_DATE = "2026-12-15";
const POLICY_DATE_LABEL = "15 December 2026";
const PRIVACY_EMAIL = "support@sigsignature.com";
const linkClass = "font-semibold text-brand underline decoration-[#245FD4] underline-offset-2 hover:text-[#022977] hover:decoration-[#022977]";

function PolicySection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 grid gap-4 border-b border-slate-200/80 py-8 first:pt-0 last:border-b-0 last:pb-0 sm:py-10 lg:grid-cols-12 lg:gap-10">
      <h2 className="font-heading text-xl font-semibold tracking-tight text-[#0B1A3D] sm:text-2xl lg:col-span-4">
        {title}
      </h2>
      <div className="min-w-0 space-y-4 text-sm leading-relaxed text-slate-700 sm:text-base lg:col-span-8">
        {children}
      </div>
    </section>
  );
}

const providers = [
  ["Hosting and data storage", "Website and API hosting, PostgreSQL database hosting, and Amazon Web Services S3 for uploaded images."],
  ["Google and GitHub", "Optional sign-in and account profile information. Google also provides the optional Gmail connection."],
  ["Zoho", "Optional Zoho Mail connection to install the email signature you choose."],
  ["Resend", "Service emails such as verification, password resets, team invitations and account notifications."],
  ["Google Analytics, Google Tag Manager and Vercel Web Analytics", "Optional website measurement. Tag Manager loads the configured tags after you allow analytics."],
  ["Klaviyo", "Newsletter delivery and subscription management, plus account activity and feedback events sent by our service."],
];

export default function PrivacyPolicyContent() {
  return (
    <div className="w-full">
      <header className="mb-8 rounded-[28px] border border-slate-200/80 bg-[#FAFBFD] p-6 shadow-xs sm:rounded-[36px] sm:p-10 lg:p-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <h1 className="font-heading text-4xl font-semibold leading-tight tracking-tight text-[#0B1A3D] sm:text-5xl lg:text-[56px]">
              Privacy Policy
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-700 sm:text-base">
              The Nevon operates Sig Signature. This policy explains how we handle personal information when you use our website, email signature tools and PDF signer.
            </p>
            <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-semibold text-slate-800">Effective</dt>
                <dd><time dateTime={POLICY_DATE}>{POLICY_DATE_LABEL}</time></dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-semibold text-slate-800">Last updated</dt>
                <dd><time dateTime={POLICY_DATE}>{POLICY_DATE_LABEL}</time></dd>
              </div>
            </dl>
          </div>
          <div className="w-full shrink-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs lg:w-[320px]">
            <p className="text-sm font-semibold text-[#0B1A3D]">Privacy controls</p>
            <ul className="mt-2 divide-y divide-slate-200/80 text-sm">
              <li className="py-2"><Link href="/cookies#cookie-settings" className={linkClass}>Cookie settings</Link></li>
              <li className="py-2"><Link href="/settings#data-privacy" className={linkClass}>Account data and deletion</Link></li>
              <li className="pt-2"><a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>Email us about privacy</a></li>
            </ul>
          </div>
        </div>
      </header>

      <div className="rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-xs sm:rounded-[36px] sm:p-10 lg:p-14">
        <PolicySection id="information-we-collect" title="Information we collect">
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Account information.</strong> Your name, email address, profile picture, account settings and sign-in records. Password-based accounts have a stored password hash.</li>
            <li><strong>Email signature content.</strong> When you save an email signature, we store its layout and the information you enter, such as your name, job title, contact details and social links. Team features also process member details and invitations.</li>
            <li><strong>Uploaded images.</strong> We store hosted photos, logos and other signature media in cloud storage. Hosted images have URLs that can be opened by anyone with the link, including recipients of emails that display them.</li>
            <li><strong>Support and usage information.</strong> We receive the information you send us, such as contact requests and feedback. Requests to our service include network and browser information used to operate and protect the service. Optional website analytics measures page visits and interactions.</li>
          </ul>
        </PolicySection>

        <PolicySection id="pdf-signing" title="PDF signing">
          <p>
            The <Link href="/e-signature" className={linkClass}>PDF signer</Link> opens your file and applies drawings, typed signatures, initials, dates and text in your browser. The selected PDF, annotations and finished document stay in that browser during editing. Sig Signature does not upload those files or annotations to its servers or keep a server copy to access or delete.
          </p>
          <p>
            Close or reload the editor to clear the working copy. You control downloaded PDFs and any copies you save, share or delete on your device or through another service.
          </p>
        </PolicySection>

        <PolicySection id="how-we-use-information" title="How we use information">
          <p>Where data protection law requires a legal basis, the purpose of the processing determines which one applies.</p>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Provide the service.</strong> We process data needed to create and manage your account, save and export email signatures, send service messages and connect supported email clients at your request. Where applicable, we do this to perform our agreement with you.</li>
            <li><strong>Operate and secure the service.</strong> We use request, account activity and support information to protect accounts, prevent abuse, diagnose problems and understand which features are used. Where applicable, we rely on legitimate interests subject to your rights and interests.</li>
            <li><strong>Optional analytics and newsletters.</strong> We use your analytics choice to control optional website measurement and your subscription choice to send newsletter emails. You can withdraw these choices through <Link href="/cookies#cookie-settings" className={linkClass}>Cookie settings</Link> or an unsubscribe link.</li>
            <li><strong>Legal obligations.</strong> We process or disclose information when required by applicable law.</li>
          </ul>
        </PolicySection>

        <PolicySection id="cookies-and-analytics" title="Cookies and analytics">
          <p>
            Essential cookies and browser storage support sign-in and remember your cookie choice. Optional website analytics loads after you allow it. The <Link href="/cookies" className={linkClass}>Cookie Policy</Link> describes the technologies, providers and durations. You can change your choice at any time in <Link href="/cookies#cookie-settings" className={linkClass}>Cookie settings</Link>.
          </p>
        </PolicySection>

        <PolicySection id="third-party-services" title="Service providers">
          <p>We use these providers and services to deliver and operate Sig Signature.</p>
          <dl className="divide-y divide-slate-200">
            {providers.map(([name, purpose]) => (
              <div key={name} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-4">
                <dt className="font-semibold text-slate-900">{name}</dt>
                <dd>{purpose}</dd>
              </div>
            ))}
          </dl>
        </PolicySection>

        <PolicySection id="google-user-data" title="Google user data">
          <p>
            When you use Google Sign-In, we receive your email address, name, Google Account ID and available profile photo to create or identify your account and display your profile. We store the account identifier and profile details and may store a copy of your photo in our image storage. Google Sign-In itself does not require us to retain a Google refresh token.
          </p>
          <p>
            If you separately connect Gmail, we request the <code className="break-all text-[0.9em]">gmail.settings.basic</code> permission to install the signature you select. We store your connected email address and an encrypted refresh token so we can update your Gmail signature on request. We do not use this permission to read or send emails.
          </p>
          <p>
            We use Google user data to provide these features and share it with service providers as needed to host, store or deliver them. We do not sell Google user data or use it for advertising or training AI models. Our use and transfer of Google API data follows the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" className={linkClass}>Google API Services User Data Policy</a>, including its Limited Use requirements.
          </p>
          <p>
            Disconnect Gmail in Settings to remove the stored connection. You can also revoke access in your{" "}
            <a href="https://myaccount.google.com/permissions" className={linkClass}>Google Account permissions</a>. To delete your account or request removal of a hosted profile photo, see <a href="#retention-and-deletion" className={linkClass}>Retention and deletion</a>.
          </p>
        </PolicySection>

        <PolicySection id="retention-and-deletion" title="Retention and deletion">
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Account records and saved signatures.</strong> We keep account and workspace records while the account exists, and saved signatures until you delete them or delete the account that owns them.</li>
            <li><strong>Sessions and connections.</strong> Sign-in cookies expire as described in the Cookie Policy. You can end active sessions and disconnect your email integrations in Settings.</li>
            <li><strong>Hosted images and other records.</strong> Deleting an account removes its main account records. Hosted image files can remain available by URL after account deletion. Contact us to request removal. Other records, such as service logs, provider records and backups, may have separate retention based on operational, security or legal needs.</li>
          </ul>
          <p>
            To delete your account, sign in and go to <Link href="/settings#data-privacy" className={linkClass}>Settings → Data &amp; privacy</Link>. Choose <strong>Delete account</strong> and complete the confirmation. Email us if you cannot sign in or want to request deletion of other data. Copies already downloaded, shared or installed in an email client are managed where they were saved.
          </p>
        </PolicySection>

        <PolicySection id="security" title="Security">
          <p>
            We use HTTPS for website and account traffic. We hash account passwords with Argon2, check authentication and ownership for private account records, and encrypt stored refresh tokens for connected email accounts. Hosted images can be fetched through their URLs so they can display in exported email signatures.
          </p>
        </PolicySection>

        <PolicySection id="privacy-rights" title="Your privacy rights">
          <p>
            In <Link href="/settings#data-privacy" className={linkClass}>Settings</Link>, you can update your profile, download an account data export or delete your account. For other requests, email <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>. We may ask for information to verify your identity before fulfilling a request.
          </p>
          <p>
            Depending on the law that applies, you may have rights to access, correct, delete or receive a portable copy of personal data, restrict or object to processing, withdraw consent, and complain to a data protection authority. Withdrawing consent applies to future processing.
          </p>
        </PolicySection>

        <PolicySection id="international-transfers" title="International processing">
          <p>
            Our hosting, storage, email and analytics providers may process information in countries other than your own. Contact us for details about where your data is processed and which safeguards apply to a particular transfer.
          </p>
        </PolicySection>

        <PolicySection id="children" title="Children’s privacy">
          <p>
            Sig Signature is designed for professional and team use. If you believe a child has provided personal information through the service, contact us so we can review and address the request.
          </p>
        </PolicySection>

        <PolicySection id="newsletter" title="Newsletter">
          <p>
            If you sign up for tips and updates, we send your email address and available subscription details to Klaviyo to manage and deliver those emails. You can unsubscribe using the link in any newsletter or ask us for help by email. Service emails such as verification and security notices are handled separately.
          </p>
        </PolicySection>

        <PolicySection id="policy-updates" title="Policy updates and contact">
          <p>
            We post policy updates on this page and revise the date above. For significant changes, we will provide an additional notice when required by applicable law.
          </p>
          <p>
            For privacy questions or requests, contact The Nevon at <a href={`mailto:${PRIVACY_EMAIL}`} className={linkClass}>{PRIVACY_EMAIL}</a>.
          </p>
        </PolicySection>
      </div>
    </div>
  );
}
