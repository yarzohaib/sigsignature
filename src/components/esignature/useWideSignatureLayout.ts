import { useSyncExternalStore } from "react";

// Matches the breakpoint where the signature method cards stop stacking.
const WIDE_SIGNATURE_LAYOUT = "(min-width: 48rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE_SIGNATURE_LAYOUT);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export default function useWideSignatureLayout() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_SIGNATURE_LAYOUT).matches,
    () => false,
  );
}
