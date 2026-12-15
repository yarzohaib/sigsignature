"use client";

import { useEffect } from "react";
import { Analytics } from "@vercel/analytics/next";
import { getTrackingConsent, useTrackingConsent } from "@/lib/analytics/consent";
import { updateConsentMode } from "@/lib/analytics/events";
import DeferredGoogleTags from "./DeferredGoogleTags";

export function GoogleTracking({
  gtmId = process.env.NEXT_PUBLIC_GTM_ID,
  gaId = process.env.NEXT_PUBLIC_GA_ID || "G-MZM2JLRVWY",
}: {
  gtmId?: string;
  gaId?: string;
}) {
  const analyticsEnabled = useTrackingConsent() === "analytics";

  useEffect(() => {
    if (gaId) window[`ga-disable-${gaId}`] = !analyticsEnabled;
    if (!analyticsEnabled) updateConsentMode(false);
  }, [analyticsEnabled, gaId]);

  if (!analyticsEnabled) return null;

  return (
    <>
      <DeferredGoogleTags gtmId={gtmId} gaId={gaId} />
      <Analytics beforeSend={(event) => getTrackingConsent() === "analytics" ? event : null} />
    </>
  );
}
