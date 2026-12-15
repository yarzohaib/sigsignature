"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { getTrackingConsent } from "@/lib/analytics/consent";
import { updateConsentMode } from "@/lib/analytics/events";

const INTERACTION_EVENTS = ["scroll", "pointerdown", "keydown", "touchstart", "mousemove"] as const;
const FALLBACK_DELAY_MS = 15000;

export default function DeferredGoogleTags({ gtmId, gaId }: { gtmId?: string; gaId?: string }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;

    function trigger() {
      if (getTrackingConsent() !== "analytics") return;

      window.dataLayer ??= [];
      const firstLoad = !window.gtag;
      window.gtag ??= function gtag() {
        // Google tags expect the arguments object in the data layer.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
      };

      if (firstLoad) {
        window.gtag("consent", "default", {
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
          analytics_storage: "denied",
        });
      }
      updateConsentMode(true);

      if (firstLoad && gaId) {
        window.gtag("js", new Date());
        window.gtag("config", gaId, {
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
      }
      if (firstLoad && gtmId) window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      cleanup();
      setReady(true);
    }

    function cleanup() {
      INTERACTION_EVENTS.forEach((event) => window.removeEventListener(event, trigger));
      window.clearTimeout(timer);
    }

    INTERACTION_EVENTS.forEach((event) => window.addEventListener(event, trigger, { passive: true }));
    const timer = window.setTimeout(trigger, FALLBACK_DELAY_MS);
    return cleanup;
  }, [ready, gaId, gtmId]);

  if (!ready) return null;

  return (
    <>
      {gaId && <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />}
      {gtmId && <Script src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`} />}
    </>
  );
}
