import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | Sig Signature",
  description:
    "See which cookies and browser storage Sig Signature uses and manage your optional analytics choice.",
  alternates: {
    canonical: "https://www.sigsignature.com/cookies",
  },
  openGraph: {
    title: "Cookie Policy | Sig Signature",
    description:
      "See which cookies and browser storage Sig Signature uses and manage your optional analytics choice.",
    url: "https://www.sigsignature.com/cookies",
    siteName: "Sig Signature",
    type: "website",
    images: [
      {
        url: "https://www.sigsignature.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Sig Signature Cookie Policy",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cookie Policy | Sig Signature",
    description:
      "Understand how Sig Signature uses cookies and learn how to manage your cookie choices.",
    images: ["https://www.sigsignature.com/og-image.png"],
  },
};

export default function CookiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
