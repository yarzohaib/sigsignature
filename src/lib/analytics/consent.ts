import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sig_cookie_consent_v1";
const CHANGE_EVENT = "sig_cookie_consent_change";

type Consent = "analytics" | "essential" | null;
let temporaryConsent: Consent = null;

export function parseTrackingConsent(value: string | null): Consent {
  if (value === "analytics" || value === "all") return "analytics";
  if (value === "essential" || value === null) return value;

  try {
    const saved = JSON.parse(value);
    if (saved?.essential === true && typeof saved.analytics === "boolean") {
      return saved.analytics ? "analytics" : "essential";
    }
  } catch {
    // Invalid or obsolete values require a new choice.
  }
  return null;
}

export function getTrackingConsent(): Consent {
  try {
    return temporaryConsent ?? parseTrackingConsent(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return temporaryConsent;
  }
}

function subscribe(callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      temporaryConsent = null;
      callback();
    }
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

export function useTrackingConsent() {
  return useSyncExternalStore(subscribe, getTrackingConsent, () => null);
}

export function saveTrackingConsent(value: NonNullable<Consent>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
    temporaryConsent = null;
  } catch {
    temporaryConsent = value;
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return true;
}
