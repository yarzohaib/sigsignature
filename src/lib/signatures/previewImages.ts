/**
 * Built-in sample avatars that ship in /public as both .png and .webp.
 *
 * The .png files stay the canonical URLs: they are stored in saved signatures and
 * can end up in exported email HTML, and desktop Outlook cannot display WebP.
 * On-screen previews (browser iframes) can safely use the much smaller .webp copies.
 */
const SAMPLE_AVATARS = [
  "sophia-clark",
  "daniel-wilson",
  "sophia-reynolds",
  "julian-montgomery",
  "mateo-sanchez",
  "elena-rostova",
  "marcus-vance",
  "chloe-lin",
  "damon-sterling",
];

const SAMPLE_AVATAR_PATTERN = SAMPLE_AVATARS.join("|");

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let cachedRegex: RegExp | null = null;

function getSampleAvatarRegex(): RegExp {
  if (cachedRegex) return cachedRegex;
  // Only rewrite site-relative paths ("/x.png") or this site's own origin
  // ("https://www.sigsignature.com/x.png"), never third-party hosts such as S3.
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? `(?:${escapeRegExp(window.location.origin)})?`
      : "";
  cachedRegex = new RegExp(
    `(["'(\\s=]${origin})/(${SAMPLE_AVATAR_PATTERN})\\.png(?=["')\\s?#])`,
    "g"
  );
  return cachedRegex;
}

/** Swap built-in sample avatar PNGs for their WebP copies. For on-screen previews only. */
export function withWebpSampleImages(html: string): string {
  if (!html || !html.includes(".png")) return html;
  const regex = getSampleAvatarRegex();
  regex.lastIndex = 0;
  return html.replace(regex, "$1/$2.webp");
}
