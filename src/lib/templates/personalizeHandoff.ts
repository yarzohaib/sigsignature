import type { TemplateSignatureData } from "@/types/template";

/** sessionStorage key used to carry landing-page personalization into the /templates editor. */
export const PERSONALIZE_HANDOFF_KEY = "sig-personalize-handoff";

let clearTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Returns the handoff data if it was made for `templateId`. The /templates load effect can run
 * several times (StrictMode, catalog refresh), so the entry is cleared shortly after the first
 * read rather than immediately.
 */
export function takePersonalizeHandoff(templateId: string): TemplateSignatureData | undefined {
  try {
    const raw = sessionStorage.getItem(PERSONALIZE_HANDOFF_KEY);
    if (!raw) return undefined;
    if (!clearTimer) {
      clearTimer = setTimeout(() => {
        clearTimer = null;
        try {
          sessionStorage.removeItem(PERSONALIZE_HANDOFF_KEY);
        } catch {}
      }, 5000);
    }
    const parsed = JSON.parse(raw) as { templateId?: string; data?: TemplateSignatureData };
    return parsed.templateId === templateId ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}
