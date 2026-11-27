import { isValidTld } from "@/lib/tlds";

/**
 * Global input validation helpers and maximum character lengths
 */

export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}$/;

/**
 * Validates whether an email string matches standard email formatting
 * and ends in a recognized, genuine IANA top-level domain (TLD).
 * Rejects invalid extensions like .com123, .orgndjvdj, .com3t2t3t23t32t32org.
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  const trimmed = email.trim();
  if (!EMAIL_REGEX.test(trimmed)) return false;

  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex === -1) return false;

  const domain = trimmed.slice(atIndex + 1);
  const domainParts = domain.split(".");
  const tld = domainParts[domainParts.length - 1];

  return isValidTld(tld);
}

/**
 * Sanitizes phone input: ensures NO letters (a-z, A-Z) or invalid characters are accepted.
 * Only digits (0-9) and standard phone formatting (+, -, space, (, )) are retained.
 */
export function sanitizePhone(val: string): string {
  if (!val || typeof val !== "string") return "";
  return val.replace(/[^\d+\s\-()]/g, "").replace(/^\s+/, "");
}

/**
 * Validates whether a phone number has a realistic digit count (at least 6 digits, max 15 digits according to ITU-T E.164).
 */
export function isValidPhone(phone: string): boolean {
  if (!phone || typeof phone !== "string") return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 15;
}

/** Accepts a public HTTP(S) URL, adding https:// when the user omits a scheme. */
export function isValidWebUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.includes(".") &&
      !parsed.hostname.startsWith(".") &&
      !parsed.hostname.endsWith(".")
    );
  } catch {
    return false;
  }
}

/**
 * Validates website URLs for the template customizer:
 * Enforces secure HTTPS (or scheme-less input auto-resolved to https),
 * a valid host with an extension (.com, .io, etc.), and rejects insecure HTTP,
 * unsupported protocols, or invalid domain names.
 */
export function validateWebsiteUrl(value: string | null | undefined): string | null {
  const trimmed = (value || "").trim();
  if (!trimmed) {
    return "Website URL is required.";
  }
  if (/\s/.test(trimmed)) {
    return "Website URL cannot contain spaces.";
  }
  if (/^(javascript:|data:|vbscript:|file:|ftp:)/i.test(trimmed)) {
    return "Please enter a valid website URL.";
  }
  if (/^http:\/\//i.test(trimmed)) {
    return "Please enter a secure https:// website URL.";
  }
  const candidate = /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") {
      return "Please enter a valid https:// website URL.";
    }
    const host = parsed.hostname;
    if (!host.includes(".") || host.startsWith(".") || host.endsWith(".")) {
      return "Please enter a valid domain (e.g. www.company.com).";
    }
    const parts = host.split(".");
    const tld = parts[parts.length - 1];
    if (!tld || tld.length < 2 || !/^[a-zA-Z]{2,}$/.test(tld)) {
      return "Please enter a valid domain with an extension (e.g. .com, .io).";
    }
    return null;
  } catch {
    return "Please enter a valid website URL.";
  }
}

export function isValidWebsiteUrl(value: string | null | undefined): boolean {
  return validateWebsiteUrl(value) === null;
}

/** Standard field min character lengths */
export const MIN_LENGTH = {
  FIRST_NAME: 2,
} as const;

/** Standard field max character lengths */
export const MAX_LENGTH = {
  NAME: 20,
  FIRST_NAME: 20,
  LAST_NAME: 20,
  JOB_TITLE: 24,
  COMPANY: 24,
  EMAIL: 30,
  PHONE: 25,
  WEBSITE: 40,
  TAGLINE: 50,
  ADDRESS: 60,
  DISCLAIMER: 300,
  SOCIAL_URL: 50,
  URL: 40,
  PASSWORD: 128,
  SEARCH: 100,
  MESSAGE: 2000,
} as const;

/**
 * Validates a person's first or last name:
 * - Checks for invalid characters (HTML tags, angle brackets, ASCII/Unicode control characters)
 */
export function isValidPersonName(name: string): boolean {
  if (typeof name !== "string") return false;
  // Strictly reject HTML tags, angle brackets, or control characters
  if (/[<>]/.test(name) || /[\x00-\x1F\x7F-\x9F]/.test(name)) return false;
  return true;
}

/** Set of generic dummy placeholder strings commonly used in blank templates/editors */
export const GENERIC_PLACEHOLDERS = new Set([
  // Generic labels / instructions
  "your text here",
  "full name",
  "name",
  "job title",
  "company",
  "company name",
  "book a call",

  // Generic dummy URLs
  "https://example.com",
  "http://example.com",
  "example.com",
  "www.example.com",
  "https://company.com",
  "http://company.com",
  "company.com",
  "www.company.com",
  "www.acme.com",
  "https://www.company.com",
  "https://www.acme.com",

  // Generic dummy phones
  "+1 (555) 000-0000",
  "+1 (555) 123-4567",
  "+1 (555) 987-6543",
  "+1 (555) 222-3344",
  "+1 (555) 326-5432",
  "+1 (555) 345-6789",
  "+1 (555) 654-3210",
  "+1 (555) 234-5678",
  "+1 (555) 789-0123",
  "+1 (555) 890-1234",
  "+1 (555) 432-8765",
  "+1 (555) 678-2345",
  "+1 (555) 782-9014",
  "+1 (555) 619-3820",
  "+1 (555) 942-1803",
  "+1 (555) 438-9201",
  "+1 (555) 679-2234",

  // Generic & sample template emails
  "hello@example.com",
  "john@example.com",
  "test@example.com",
  "john@company.com",
  "olivia@company.com",
  "sophia@company.com",
  "michael@acme.com",
  "daniel@company.com",
  "james@company.com",
  "alexander@sterlingco.com",
  "marcus@vancetech.io",
  "sophia@studioreynolds.com",
  "j.montgomery@mcp-global.com",
  "epemberton@pembertonlaw.com",
  "elena@vividstudio.design",
  "mateo@sanchezpartners.com",
  "chloe.lin@nexoralabs.io",
  "marcus@vancedynamics.com",
  "elena@apexstudios.film",
  "damon@sterlinghorizon.vc",

  // Sample template names
  "john smith",
  "olivia rhye",
  "sophia clark",
  "michael brown",
  "daniel wilson",
  "james anderson",
  "alexander morgan",
  "marcus vance",
  "sophia reynolds",
  "julian montgomery",
  "eleanor pemberton",
  "elena rostova",
  "mateo sanchez",
  "chloe lin",
  "damon sterling",
]);

/**
 * Checks if a string value is considered a generic, unedited placeholder.
 */
export function isGenericPlaceholder(val?: string | null): boolean {
  if (!val || typeof val !== "string") return true;
  const normalized = val.trim().toLowerCase();
  if (!normalized) return true;
  return GENERIC_PLACEHOLDERS.has(normalized);
}

/**
 * Validates whether a signature has sufficient customized content to be saved.
 * Protects user quota by requiring at least a customized non-placeholder Name or Email.
 */
export function hasValidSignatureIdentity(data: {
  fullName?: string | null;
  email?: string | null;
}): boolean {
  const name = data.fullName?.trim() || "";
  const email = data.email?.trim() || "";

  const hasValidName =
    name.length >= 2 &&
    isValidPersonName(name) &&
    !isGenericPlaceholder(name);

  const hasValidCustomEmail =
    isValidEmail(email) &&
    !isGenericPlaceholder(email);

  return hasValidName || hasValidCustomEmail;
}

