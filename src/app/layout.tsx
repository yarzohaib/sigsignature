import type { Viewport } from "next";
import { Montserrat, Commissioner } from "next/font/google";
import { fontInter, fontRoboto, fontDmSans } from "./design-studio/fonts";
import { siteMetadata } from "@/lib/seo";
import { Analytics } from "@vercel/analytics/next";
import { GoogleTracking, GtmNoScript } from "@/components/analytics/GoogleAnalytics";
import CookieConsent from "@/components/common/CookieConsent";
import ScrollToTop from "@/components/common/ScrollToTop";
import FlashToast from "@/components/common/FlashToast";
import PageTransitionLoader from "@/components/common/PageTransitionLoader";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const commissioner = Commissioner({
  subsets: ["latin"],
  variable: "--font-commissioner",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata = siteMetadata;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      // The landing intro script sets data-intro on <html> before hydration.
      suppressHydrationWarning
      className={`${montserrat.variable} ${commissioner.variable} ${fontInter.variable} ${fontRoboto.variable} ${fontDmSans.variable}`}
    >
      <body className="font-body antialiased">
        <GtmNoScript />
        {children}
        <CookieConsent />
        <ScrollToTop />
        <GoogleTracking />
        <Analytics />
        <FlashToast />
        <PageTransitionLoader />
      </body>
    </html>
  );
}
