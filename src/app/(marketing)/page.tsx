import type { Metadata, Viewport } from "next";
import HeroSection from "@/components/landing/HeroSection";
import LandingPromoVideo from "@/components/landing/LandingPromoVideo";
import ProblemSection from "@/components/landing/ProblemSection";
import SolutionSection from "@/components/landing/SolutionSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import PopularTemplatesSection from "@/components/landing/PopularTemplatesSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import ComparisonSection from "@/components/landing/ComparisonSection";
import PricingSection from "@/components/landing/PricingSection";
import FaqSection from "@/components/landing/FaqSection";
import CtaBanner from "@/components/landing/CtaBanner";
import LandingMotionConfig from "@/components/motion/LandingMotionConfig";
import { WebApplicationJsonLd, OrganizationJsonLd, WebSiteJsonLd } from "@/components/seo/StructuredData";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Free Email Signature Creator & Builder Online | Sig Signature",
  description:
    "Create professional email signatures online with our signature builder. Choose templates, customize fonts & logos, and export clean HTML. Free for up to 3 signatures.",
  alternates: {
    canonical: "https://www.sigsignature.com",
  },
  openGraph: {
    title: "Free Email Signature Creator & Builder Online | Sig Signature",
    description:
      "Create professional email signatures online with our signature builder. Choose templates, customize fonts & logos, and export clean HTML. Free for up to 3 signatures.",
    url: "https://www.sigsignature.com",
    siteName: "Sig Signature",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Free Email Signature Creator & Builder Online | Sig Signature",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Email Signature Creator & Builder Online | Sig Signature",
    description:
      "Create professional email signatures online with our signature builder. Choose templates, customize fonts & logos, and export clean HTML. Free for up to 3 signatures.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

export default function LandingPage() {
  return (
    <LandingMotionConfig>
      <div className="flex flex-1 flex-col font-body text-slate-900 selection:bg-brand selection:text-white">
        {/* Structured Data for Search Engines & LLM scrapers */}
        <WebSiteJsonLd />
        <WebApplicationJsonLd />
        <OrganizationJsonLd />

        {/* Main Page Flow */}
        <main className="flex-1">
          <HeroSection />
          <LandingPromoVideo />
          <ProblemSection />
          <SolutionSection />
          <FeaturesSection />
          <PopularTemplatesSection />
          <HowItWorksSection />
          <ComparisonSection />
          <PricingSection />
          <FaqSection />
          <CtaBanner />
        </main>
      </div>
    </LandingMotionConfig>
  );
}
