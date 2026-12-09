/**
 * Measures how far (and by how much) the intro logo and wordmark must move to land
 * exactly on the nav logo, and stores it as CSS variables on .hero-intro
 * (--mx/--my/--ms for the mark, --wx/--wy/--ws for the wordmark).
 *
 * Self-contained on purpose: HeroSection also inlines it as a script right after the
 * intro markup, so the landing spot is known before first paint even when hydration
 * is slow. HeroIntro re-runs it after hydration (fonts may have swapped by then).
 */
export function measureHeroIntro() {
  const root = document.querySelector<HTMLElement>(".hero-intro");
  if (!root) return;
  const visible = (selector: string) => {
    const all = Array.from(document.querySelectorAll(selector));
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
    return null;
  };
  const pairs: [string, string, string][] = [
    [".hero-intro-mark", "[data-intro-mark]", "m"],
    [".hero-intro-wordmark", "[data-intro-text]", "w"],
  ];
  for (const [fromSel, toSel, k] of pairs) {
    const from = root.querySelector(fromSel);
    const to = visible(toSel);
    if (!from || !to) continue;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    if (!a.width) continue;
    root.style.setProperty(`--${k}x`, `${b.left + b.width / 2 - (a.left + a.width / 2)}px`);
    root.style.setProperty(`--${k}y`, `${b.top + b.height / 2 - (a.top + a.height / 2)}px`);
    root.style.setProperty(`--${k}s`, String(b.width / a.width));
  }
}
