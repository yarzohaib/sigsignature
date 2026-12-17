import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isAdminHost, normalizeHost } from "@/lib/admin/paths";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let host = "";
  try {
    host = normalizeHost((await headers()).get("host"));
  } catch {
    // Fallback if called outside request scope
  }

  const isPreLaunch =
    process.env.NEXT_PUBLIC_PRE_LAUNCH === "true" ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.APP_ENV === "staging";

  if (isAdminHost(host) || host.includes("staging.sigsignature.com") || isPreLaunch) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const privateDisallows = [
    "/dashboard",
    "/dashboard/",
    "/signatures",
    "/signatures/",
    "/team-signatures",
    "/team-signatures/",
    "/settings",
    "/settings/",
    "/admin",
    "/admin/",
    "/s/",
    "/api/",
    "/auth/",
    "/reset",
    "/reset-password",
    "/verify",
    "/404",
  ];

  const publicAllows = [
    "/",
    "/about",
    "/team",
    "/contact",
    "/updates",
    "/terms",
    "/privacy",
    "/templates",
    "/pricing",
    "/pricing/",
    "/gmail-signature-generator",
    "/outlook-signature-generator",
    "/apple-mail-signature-generator",
    "/help",
    "/help/",
    "/help/guides",
    "/help/guides/",
    "/llms.txt",
    "/ads.txt",
    "/BingSiteAuth.xml",
    "/design-studio",
    "/login",
    "/signup",
    "/forgot-password",
    "/_next/static/",
    "/_next/image",
    "/favicon.ico",
    "/icon.svg",
    "/icon-*.png",
    "/apple-touch-icon.png",
    "/logo.svg",
    "/logo-white.svg",
    "/*.svg$",
    "/*.png$",
    "/*.jpg$",
    "/*.webp$",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: publicAllows,
        disallow: privateDisallows,
      },
      {
        userAgent: ["GPTBot", "PerplexityBot", "ClaudeBot"],
        allow: [
          "/",
          "/about",
          "/team",
          "/contact",
          "/updates",
          "/terms",
          "/privacy",
          "/templates",
          "/gmail-signature-generator",
          "/outlook-signature-generator",
          "/apple-mail-signature-generator",
          "/help",
    "/help/",
    "/help/guides",
    "/help/guides/",
          "/llms.txt",
          "/ads.txt",
    "/BingSiteAuth.xml",
        ],
        disallow: privateDisallows,
      },
    ],
    sitemap: "https://www.sigsignature.com/sitemap.xml",
  };
}
