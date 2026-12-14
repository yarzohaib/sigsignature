import { useSyncExternalStore } from "react";

const QUERY = "(hover: none) and (pointer: coarse)";

function subscribe(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/** True on touch-first devices (phones/tablets) where keyboard shortcuts and double-click hints don't apply. */
export function isTouchDevice(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(QUERY).matches;
}

/** React hook version of isTouchDevice(); false during SSR so hydration stays consistent. */
export function useIsTouchDevice(): boolean {
  return useSyncExternalStore(subscribe, isTouchDevice, () => false);
}
