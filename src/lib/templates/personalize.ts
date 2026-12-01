import type { TemplateSignatureData } from "@/types/template";
import { BRAND_SWATCHES } from "@/lib/signatureConstants";

export { BRAND_SWATCHES };

export interface TemplatePersonalization {
  fullName: string;
  jobTitle: string;
  companyName: string;
  email: string;
}

export const EMPTY_PERSONALIZATION: TemplatePersonalization = {
  fullName: "",
  jobTitle: "",
  companyName: "",
  email: "",
};

export function isPersonalized(
  p: TemplatePersonalization,
  color: string | null
): boolean {
  return Boolean(
    color ||
      p.fullName.trim() ||
      p.jobTitle.trim() ||
      p.companyName.trim() ||
      p.email.trim()
  );
}

/** Returns a copy of the template data with the visitor's details and color applied. */
export function applyPersonalization(
  data: TemplateSignatureData,
  p: TemplatePersonalization,
  color: string | null
): TemplateSignatureData {
  const next: TemplateSignatureData = { ...data };
  if (p.fullName.trim()) next.fullName = p.fullName.trim();
  if (p.jobTitle.trim()) next.jobTitle = p.jobTitle.trim();
  if (p.companyName.trim()) next.companyName = p.companyName.trim();
  if (p.email.trim()) next.email = p.email.trim();
  if (color) next.themeColor = color;
  return next;
}

/** Only non-empty keys, so it can be spread over editor defaults safely. */
export function buildSeed(
  p: TemplatePersonalization,
  color: string | null
): Partial<TemplateSignatureData> | undefined {
  const seed: Partial<TemplateSignatureData> = {};
  if (p.fullName.trim()) seed.fullName = p.fullName.trim();
  if (p.jobTitle.trim()) seed.jobTitle = p.jobTitle.trim();
  if (p.companyName.trim()) seed.companyName = p.companyName.trim();
  if (p.email.trim()) seed.email = p.email.trim();
  if (color) seed.themeColor = color;
  return Object.keys(seed).length > 0 ? seed : undefined;
}
