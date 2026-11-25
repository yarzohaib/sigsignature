/**
 * AdSense script specifically for editorial / blog routes.
 * Kept off marketing landing pages to maintain fast TBT and clean B2B UX.
 */
export function AdSenseScript({
  clientId = "ca-pub-2946217028626519",
}: {
  clientId?: string;
}) {
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`}
      crossOrigin="anonymous"
    />
  );
}
