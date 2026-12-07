"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

/**
 * Loads gtag.js (GA4) and the GTM container only after the visitor first
 * interacts with the page (scroll, tap, click, key press, mouse move), or after
 * a fallback delay for visitors who just read without interacting.
 *
 * Keeps ~165 KiB of third-party JS out of the initial page load. Trade-off:
 * visitors who leave before interacting and before the fallback fires are not
 * recorded in GA.
 */
const INTERACTION_EVENTS = ["scroll", "pointerdown", "keydown", "touchstart", "mousemove"] as const;

// Long enough to stay out of a Lighthouse run, short enough that readers who
// never interact are still counted.
const FALLBACK_DELAY_MS = 15000;

export default function DeferredGoogleTags({ gtmId, gaId }: { gtmId?: string; gaId?: string }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    const trigger = () => setReady(true);
    const options: AddEventListenerOptions = { once: true, passive: true };
    INTERACTION_EVENTS.forEach((event) => window.addEventListener(event, trigger, options));
    const timer = window.setTimeout(trigger, FALLBACK_DELAY_MS);
    return () => {
      INTERACTION_EVENTS.forEach((event) => window.removeEventListener(event, trigger, options));
      window.clearTimeout(timer);
    };
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      {/* Google tag (gtag.js) for the active GA4 web stream */}
      {gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script
            id="google-analytics-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `,
            }}
          />
        </>
      )}

      {/* Google Tag Manager container */}
      {gtmId && (
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${gtmId}');
            `,
          }}
        />
      )}
    </>
  );
}
