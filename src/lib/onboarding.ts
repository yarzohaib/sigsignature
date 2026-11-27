import { getStoredUser, setStoredUser } from "@/app/lib/auth";
import { markOnboardingSeenApi } from "@/app/lib/api";

/**
 * Client-side and backend-synchronized store for onboarding progress.
 * Account creation and signature count are derived from real data. "exported" and
 * "installed" are remembered here, and a per-user "seen" flag makes sure the
 * welcome popup only ever opens once.
 */

export type OnboardingFlag = "exported" | "installed";
export type OnboardingFlags = Record<OnboardingFlag, boolean>;

const FLAGS_KEY = "sig_onboarding";
const SEEN_PREFIX = "sig_onboarding_seen:";
const COMPLETED_PREFIX = "sig_onboarding_completed:";

export const ONBOARDING_EVENT = "sig_onboarding_update";
export const OPEN_ONBOARDING_EVENT = "sig_onboarding_open";

const EMPTY_FLAGS: OnboardingFlags = { exported: false, installed: false };

function getFlagsKey(userId?: string): string {
  if (userId) return `sig_onboarding_${userId}`;
  try {
    const user = getStoredUser();
    if (user?.id) return `sig_onboarding_${user.id}`;
  } catch {
    // Ignore storage / environment errors
  }
  return FLAGS_KEY;
}

export function getOnboardingFlags(userId?: string): OnboardingFlags {
  if (typeof window === "undefined") return EMPTY_FLAGS;
  try {
    const key = getFlagsKey(userId);
    const raw = localStorage.getItem(key);
    if (!raw) return EMPTY_FLAGS;
    const parsed = JSON.parse(raw) as Partial<OnboardingFlags>;
    return {
      exported: Boolean(parsed.exported),
      installed: Boolean(parsed.installed),
    };
  } catch {
    return EMPTY_FLAGS;
  }
}

/**
 * Call this from the places where the action really happens, for example:
 *   markOnboardingStep("exported") after "Copy HTML" or "Download image" succeeds.
 */
export function markOnboardingStep(flag: OnboardingFlag, value = true, userId?: string) {
  if (typeof window === "undefined") return;
  try {
    const key = getFlagsKey(userId);
    const current = getOnboardingFlags(userId);
    const next = { ...current, [flag]: value };
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(ONBOARDING_EVENT));
  } catch {
    // Ignore storage errors
  }
}

/** True once the popup has been closed in any way (skip, X, finish, or a step button). */
export function hasSeenOnboarding(userId: string): boolean {
  if (typeof window === "undefined" || !userId) return true; // never auto open on the server
  try {
    if (localStorage.getItem(SEEN_PREFIX + userId) === "1") {
      return true;
    }

    // Backend-backed check: if user already has onboardingSeenAt set on their account
    const user = getStoredUser();
    if (user && user.id === userId && user.onboardingSeenAt) {
      localStorage.setItem(SEEN_PREFIX + userId, "1");
      return true;
    }

    return false;
  } catch {
    return true; // if storage is blocked, prefer not nagging on every page load
  }
}

export function markOnboardingSeen(userId: string) {
  if (typeof window === "undefined" || !userId) return;
  try {
    // 1. Immediately record in localStorage so it never opens again on this browser
    localStorage.setItem(SEEN_PREFIX + userId, "1");

    // 2. Update local user profile state
    const user = getStoredUser();
    if (user && user.id === userId) {
      const nowIso = new Date().toISOString();
      setStoredUser({
        ...user,
        onboardingSeenAt: nowIso,
      });
    }

    // 3. Persist to backend database (async, resilient)
    markOnboardingSeenApi().catch((err) => {
      console.warn("[Onboarding] Failed to sync seen flag with backend:", err);
    });
  } catch {
    // Ignore storage errors
  }
}

/**
 * True once the user has completed every setup step AND acknowledged completion.
 * The Setup Guide button only vanishes from the dropdown once ALL steps are complete.
 */
export function hasAcknowledgedOnboarding(userId: string): boolean {
  if (typeof window === "undefined" || !userId) return false;
  try {
    const isExplicitlyCompleted = localStorage.getItem(COMPLETED_PREFIX + userId) === "1";

    // Creating a signature is only one step; check lifetime created count as well as cached active signature count
    const userLifetimeRaw = localStorage.getItem(`sig_lifetime_created_count_${userId}`);
    const userCachedRaw =
      localStorage.getItem(`sig_cached_signatures_count_${userId}`) ||
      localStorage.getItem("sig_cached_signatures_count");
    const lifetimeCount = userLifetimeRaw !== null ? Number.parseInt(userLifetimeRaw, 10) : 0;
    const cachedCount = userCachedRaw !== null ? Number.parseInt(userCachedRaw, 10) : 0;
    const hasCreatedSignature = (lifetimeCount > 0) || (cachedCount > 0);

    const flags = getOnboardingFlags(userId);
    const allStepsDone = hasCreatedSignature && flags.exported && flags.installed;

    // Must ONLY return true when all steps are completely done AND completion is recorded
    return isExplicitlyCompleted && allStepsDone;
  } catch {
    return false;
  }
}

/** Mark that the user has completed all onboarding steps and acknowledged completion */
export function markOnboardingCompleted(userId: string) {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.setItem(COMPLETED_PREFIX + userId, "1");
    markOnboardingSeen(userId);
    window.dispatchEvent(new Event(ONBOARDING_EVENT));
  } catch {
    // Ignore storage errors
  }
}

/** Reset onboarding state for testing / re-triggering */
export function resetOnboardingForUser(userId: string) {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.removeItem(COMPLETED_PREFIX + userId);
    localStorage.removeItem(SEEN_PREFIX + userId);
    localStorage.removeItem(`sig_onboarding_${userId}`);
    sessionStorage.removeItem("sig_onboarding_snoozed");
    window.dispatchEvent(new Event(ONBOARDING_EVENT));
  } catch {
    // Ignore storage errors
  }
}

/** Lets any button (for example a "Setup guide" link in the top bar) reopen the popup. */
export function openOnboarding() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_ONBOARDING_EVENT));
}
