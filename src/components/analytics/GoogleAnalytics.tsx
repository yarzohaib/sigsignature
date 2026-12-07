import Script from "next/script";
import DeferredGoogleTags from "./DeferredGoogleTags";

interface GoogleTrackingProps {
  gtmId?: string;
  gaId?: string;
}

export function GoogleTracking({
  gtmId = process.env.NEXT_PUBLIC_GTM_ID,
  gaId = process.env.NEXT_PUBLIC_GA_ID || "G-MZM2JLRVWY",
}: GoogleTrackingProps) {
  // If neither GTM nor GA ID is configured in the environment, render nothing
  if (!gtmId && !gaId) {
    return null;
  }

  return (
    <>
      {/* 1. Google Consent Mode v2: Must initialize before any tracking tags fire */}
      <Script
        id="google-consent-mode-v2"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            try {
              var consent = localStorage.getItem('sig_cookie_consent_v1');
              if (consent === 'all') {
                gtag('consent', 'default', {
                  'ad_storage': 'granted',
                  'ad_user_data': 'granted',
                  'ad_personalization': 'granted',
                  'analytics_storage': 'granted'
                });
              } else {
                gtag('consent', 'default', {
                  'ad_storage': 'denied',
                  'ad_user_data': 'denied',
                  'ad_personalization': 'denied',
                  'analytics_storage': 'denied',
                  'region': ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'],
                  'wait_for_update': 500
                });
              }
            } catch (e) {
              gtag('consent', 'default', {
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'analytics_storage': 'denied',
                'wait_for_update': 500
              });
            }
          `,
        }}
      />

      {/* 2 + 3. GA4 (gtag.js) and the GTM container load on first user interaction
          (see DeferredGoogleTags) so they stay out of the initial page load. */}
      <DeferredGoogleTags gtmId={gtmId} gaId={gaId} />

      {/* 4. Google AdSense Code Snippet:
          AdSense script is restricted to editorial/blog routes via AdSenseScript component
          so it does not impact core SaaS landing pages and conversion funnels. */}
    </>
  );
}

/**
 * Fallback noscript iframe for GTM when JavaScript is disabled
 */
export function GtmNoScript({
  gtmId = process.env.NEXT_PUBLIC_GTM_ID,
}: {
  gtmId?: string;
}) {
  if (!gtmId) return null;

  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}
