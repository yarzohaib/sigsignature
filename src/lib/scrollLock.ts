/**
 * Shared page scroll lock for modals, menus, drawers and dropdowns.
 *
 * While at least one lock is active:
 * - The page (html) cannot scroll; the scrollbar gutter is kept so nothing shifts.
 * - Mouse-wheel and touch scrolling is blocked everywhere except inside the
 *   registered overlay elements ("allowed roots"). This also covers inner scroll
 *   panels (e.g. the Design Studio side panels), not just the page itself.
 * - Inside an overlay, scrolling works normally, but it stops at the ends
 *   instead of chaining to whatever is behind the overlay.
 *
 * Locks are reference counted, so nested overlays (a dropdown inside a modal)
 * work and the page is only unlocked when the last one closes.
 */

const roots = new Set<HTMLElement>();
let lockCount = 0;
let touchStart: { x: number; y: number } | null = null;
let savedHtmlStyle: { overflow: string; gutter: string; overscroll: string } | null = null;

function canScroll(el: HTMLElement, dx: number, dy: number): boolean {
  const style = window.getComputedStyle(el);
  if (dy !== 0 && /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight) {
    if (dy < 0 && el.scrollTop > 0) return true;
    if (dy > 0 && Math.ceil(el.scrollTop + el.clientHeight) < el.scrollHeight) return true;
  }
  if (dx !== 0 && /(auto|scroll|overlay)/.test(style.overflowX) && el.scrollWidth > el.clientWidth) {
    if (dx < 0 && el.scrollLeft > 0) return true;
    if (dx > 0 && Math.ceil(el.scrollLeft + el.clientWidth) < el.scrollWidth) return true;
  }
  return false;
}

/** True when the gesture should be allowed: it starts inside an overlay and some element there can still scroll that way. */
function isAllowed(target: EventTarget | null, dx: number, dy: number): boolean {
  if (!(target instanceof Node)) return false;
  let root: HTMLElement | null = null;
  for (const r of roots) {
    if (r.contains(target)) {
      root = r;
      break;
    }
  }
  if (!root) return false;
  let el: Node | null = target;
  while (el) {
    if (el instanceof HTMLElement) {
      // Range sliders and similar controls handle their own drag gestures.
      if (el instanceof HTMLInputElement && el.type === "range") return true;
      if (canScroll(el, dx, dy)) return true;
    }
    if (el === root) break;
    el = el.parentNode;
  }
  return false;
}

function onWheel(event: WheelEvent) {
  if (event.ctrlKey) return; // pinch-zoom on trackpads
  if (!isAllowed(event.target, event.deltaX, event.deltaY)) event.preventDefault();
}

function onTouchStart(event: TouchEvent) {
  const t = event.touches[0];
  touchStart = event.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
}

function onTouchMove(event: TouchEvent) {
  if (event.touches.length > 1 || !touchStart) return; // allow pinch-zoom
  const t = event.touches[0];
  if (!t) return;
  // Finger moving up scrolls content down, so the delta is inverted.
  const dx = touchStart.x - t.clientX;
  const dy = touchStart.y - t.clientY;
  if (!event.cancelable) return;
  if (!isAllowed(event.target, dx, dy)) event.preventDefault();
}

function enable() {
  const html = document.documentElement;
  const hasScrollbar = window.innerWidth > html.clientWidth;
  savedHtmlStyle = {
    overflow: html.style.overflow,
    gutter: html.style.getPropertyValue("scrollbar-gutter"),
    overscroll: html.style.getPropertyValue("overscroll-behavior"),
  };
  html.style.overflow = "hidden";
  html.style.setProperty("overscroll-behavior", "none");
  // Lets CSS react to an open overlay (e.g. hide the floating "back to top" button).
  html.setAttribute("data-scroll-locked", "");
  if (hasScrollbar) html.style.setProperty("scrollbar-gutter", "stable");
  document.addEventListener("wheel", onWheel, { passive: false, capture: true });
  document.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
  document.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });
}

function disable() {
  const html = document.documentElement;
  html.removeAttribute("data-scroll-locked");
  if (savedHtmlStyle) {
    html.style.overflow = savedHtmlStyle.overflow;
    html.style.setProperty("scrollbar-gutter", savedHtmlStyle.gutter);
    html.style.setProperty("overscroll-behavior", savedHtmlStyle.overscroll);
    savedHtmlStyle = null;
  }
  document.removeEventListener("wheel", onWheel, { capture: true });
  document.removeEventListener("touchstart", onTouchStart, { capture: true });
  document.removeEventListener("touchmove", onTouchMove, { capture: true });
  touchStart = null;
}

/**
 * Lock page scrolling, allowing scroll only inside `root` (and any other open overlay).
 * Returns a function that releases this lock.
 */
export function lockScroll(root?: HTMLElement | null): () => void {
  if (typeof document === "undefined") return () => {};
  if (root) roots.add(root);
  lockCount += 1;
  if (lockCount === 1) enable();

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (root) roots.delete(root);
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) disable();
  };
}
