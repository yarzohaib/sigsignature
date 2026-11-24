/**
 * Utility to instantaneously halt browser inertial scroll momentum across
 * WebKit and Chromium (macOS trackpad flick, mouse wheel, iOS/Android touch inertia).
 */

let releaseTimer: ReturnType<typeof setTimeout> | null = null;
let cleanupBlockers: (() => void) | null = null;

export function haltScrollMomentum(durationMs = 800): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const doc = document.documentElement;
  const body = document.body;

  // 1. Temporarily lock overflow and scrollBehavior on html and body to stop compositor physics
  doc.style.setProperty("scroll-behavior", "auto", "important");
  doc.style.setProperty("overflow", "hidden", "important");
  body.style.setProperty("overflow", "hidden", "important");

  // 2. Instant scroll reset to top
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  doc.scrollTop = 0;
  body.scrollTop = 0;

  // 3. Actively intercept and discard incoming momentum wheel and touchmove events
  if (!cleanupBlockers) {
    const preventMomentum = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
      }
      e.stopImmediatePropagation();
    };

    window.addEventListener("wheel", preventMomentum, { passive: false, capture: true });
    window.addEventListener("touchmove", preventMomentum, { passive: false, capture: true });

    cleanupBlockers = () => {
      window.removeEventListener("wheel", preventMomentum, { capture: true });
      window.removeEventListener("touchmove", preventMomentum, { capture: true });
    };
  }

  if (releaseTimer) {
    clearTimeout(releaseTimer);
  }

  releaseTimer = setTimeout(() => {
    releaseScrollMomentum(true);
  }, durationMs);
}

export function releaseScrollMomentum(force = false): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  // If not forced and protection timer is still running, let momentum protection finish
  if (!force && releaseTimer) {
    return;
  }

  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }

  if (cleanupBlockers) {
    cleanupBlockers();
    cleanupBlockers = null;
  }

  const doc = document.documentElement;
  const body = document.body;

  doc.style.removeProperty("overflow");
  body.style.removeProperty("overflow");
  doc.style.removeProperty("scroll-behavior");

  // Final instant reset to ensure position remains 0
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  doc.scrollTop = 0;
  body.scrollTop = 0;
}
