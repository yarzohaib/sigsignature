import {
  emailIconUrl as coreEmailIconUrl,
  SOCIAL_NETWORKS as coreSocialNetworks,
  CONTACT_ICONS as coreContactIcons,
  type SocialNetwork as CoreSocialNetwork,
  type ContactIcon as CoreContactIcon,
} from "./email-core";

export const BRAND_SWATCHES = [
  { label: "Royal blue", value: "#245FD4" },
  { label: "Navy", value: "#022977" },
  { label: "Violet", value: "#8B5CF6" },
  { label: "Emerald", value: "#059669" },
  { label: "Pink", value: "#EC4899" },
  { label: "Amber", value: "#F59E0B" },
  { label: "Red", value: "#DC2626" },
  { label: "Slate", value: "#0F172A" },
  { label: "Sand", value: "#DCBB9A" },
] as const;

export const SIGNATURE_COLOR_SWATCHES = BRAND_SWATCHES.map((swatch) => swatch.value);

export const CONTACT_ICONS = coreContactIcons;
export const SOCIAL_NETWORKS = coreSocialNetworks;

export const ICON_STYLES = ["filled", "outline", "circle", "minimal"] as const;

export type SignatureColorSwatch = (typeof SIGNATURE_COLOR_SWATCHES)[number];
export type ContactIcon = CoreContactIcon;
export type SocialNetwork = CoreSocialNetwork;
export type IconStyle = (typeof ICON_STYLES)[number];

export const emailIconUrl = coreEmailIconUrl;
