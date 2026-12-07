/**
 * Display-only optimizations for signature HTML shown in on-screen previews.
 *
 * Saved signatures and exported/copied email HTML must keep their canonical URLs:
 * - sample avatar .png files (desktop Outlook cannot display WebP), and
 * - social icon PNGs on S3 / /api/icons (email clients cannot render SVG data URIs).
 *
 * Browser previews can safely use lighter equivalents, which is all this module does.
 */
import { buildIconSvg, type IconStyle } from "@/lib/email-core/iconSvg";
import { SOCIAL_NETWORKS, type SocialNetwork } from "@/lib/email-core/iconGlyphs";

/* ------------------------------------------------------------------ */
/* Sample avatars: .png -> .webp                                       */
/* ------------------------------------------------------------------ */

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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

let avatarRegex: RegExp | null = null;

function getSampleAvatarRegex(): RegExp {
  if (avatarRegex) return avatarRegex;
  // Only rewrite site-relative paths ("/x.png") or this site's own origin
  // ("https://www.sigsignature.com/x.png"), never third-party hosts such as S3.
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? `(?:${escapeRegExp(window.location.origin)})?`
      : "";
  avatarRegex = new RegExp(
    `(["'(\\s=]${origin})/(${SAMPLE_AVATARS.join("|")})\\.png(?=["')\\s?#])`,
    "g"
  );
  return avatarRegex;
}

/** Swap built-in sample avatar PNGs for their WebP copies. */
export function withWebpSampleImages(html: string): string {
  if (!html || !html.includes(".png")) return html;
  const regex = getSampleAvatarRegex();
  regex.lastIndex = 0;
  return html.replace(regex, "$1/$2.webp");
}

/* ------------------------------------------------------------------ */
/* Social icons: S3 / /api/icons PNG -> inline SVG                     */
/* ------------------------------------------------------------------ */

// The PNG icons are rendered from exactly this SVG (see /api/icons route and
// the S3 generation script), so the inline version looks identical but needs
// no network request.

const ICON_STYLES = new Set<IconStyle>(["filled", "outline", "circle", "minimal"]);
const NETWORKS = new Set<string>(SOCIAL_NETWORKS);
const STYLE_GROUP = "(filled|outline|circle|minimal)";
const NETWORK_GROUP = "([a-z0-9-]+)";
// Must match ICON_S3_PREFIX in email-core/iconPalette.ts (not imported here because
// that module pulls in the full template catalogue).
const ICON_S3_PREFIX = "static";

let iconRegexes: RegExp[] | null = null;

function getIconRegexes(): RegExp[] {
  if (iconRegexes) return iconRegexes;
  const regexes: RegExp[] = [
    // Dynamic route: https://www.sigsignature.com/api/icons/{style}/{color}/{network}.png
    new RegExp(
      `(?:https?://[^"'\\s/]+)?/api/icons/${STYLE_GROUP}/([0-9a-fA-F]{3}|[0-9a-fA-F]{6})/${NETWORK_GROUP}\\.png(?=["')\\s])`,
      "g"
    ),
  ];
  const assetBase = process.env.NEXT_PUBLIC_ASSET_BASE_URL?.trim().replace(/\/$/, "");
  if (assetBase) {
    // S3: {ASSET_BASE_URL}/static/{style}-{color}-{network}.png
    regexes.push(
      new RegExp(
        `${escapeRegExp(assetBase)}/${escapeRegExp(ICON_S3_PREFIX)}/${STYLE_GROUP}-([0-9a-fA-F]{6})-${NETWORK_GROUP}\\.png(?=["')\\s])`,
        "g"
      )
    );
  }
  iconRegexes = regexes;
  return regexes;
}

const iconCache = new Map<string, string>();

function iconDataUrl(style: string, color: string, network: string): string | null {
  if (!ICON_STYLES.has(style as IconStyle) || !NETWORKS.has(network)) return null;
  const key = `${style}-${color}-${network}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  try {
    const svg = buildIconSvg(style as IconStyle, color, network as SocialNetwork);
    const url = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    iconCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

/** Swap social icon PNG URLs for identical inline SVGs. */
export function withInlineSocialIcons(html: string): string {
  if (!html || !html.includes(".png")) return html;
  let out = html;
  for (const regex of getIconRegexes()) {
    regex.lastIndex = 0;
    out = out.replace(regex, (match, style: string, color: string, network: string) => {
      return iconDataUrl(style, color, network) ?? match;
    });
  }
  return out;
}

/** All display-only optimizations for on-screen signature previews. */
export function optimizePreviewHtml(html: string): string {
  return withInlineSocialIcons(withWebpSampleImages(html));
}
