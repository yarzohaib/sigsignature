"use client";

/**
 * Template catalog = built-in templates (templatesData.ts) + overrides and variants managed
 * in Admin Panel → Templates.
 *
 *  - An admin entry whose slug equals a built-in template id overrides it (name, category,
 *    description, badges, default colours, visibility, order).
 *  - An entry with a new slug and `config.baseTemplateId` is a variant: it renders with the
 *    base design (defaultData.templateId stays the base id) but has its own defaults.
 *
 * Use `visible` for galleries and `all` for look-ups (so signatures created from a template
 * that was later unpublished can still be opened and edited).
 */
import { useEffect, useState } from "react";
import { AVAILABLE_TEMPLATES } from "@/lib/templatesData";
import { API_BASE_URL } from "@/app/lib/api";
import type { TemplateItem } from "@/types/template";
import type { CmsTemplateEntry } from "@/lib/cms";

export const DEFAULT_TEMPLATE_CATEGORIES = ["Minimal", "Corporate", "Creative", "Bold"];

export interface TemplateCatalog {
  /** Published templates in display order. */
  visible: TemplateItem[];
  /** Every known template (built-in + variants), published or not, for id look-ups. */
  all: TemplateItem[];
  /** Category tabs in configured order (without "All"). */
  categories: string[];
  ready: boolean;
}

function applyDefaults(base: TemplateItem, entry: CmsTemplateEntry, id: string): TemplateItem {
  const d = entry.config?.defaults || {};
  return {
    ...base,
    id,
    name: entry.name || base.name,
    category: entry.category || base.category,
    tag: entry.config?.tag || entry.category || base.tag,
    description: entry.description || base.description,
    isPopular: entry.config?.isPopular ?? base.isPopular,
    isFeatured: entry.config?.isFeatured ?? base.isFeatured,
    defaultData: {
      ...base.defaultData,
      ...(d.themeColor ? { themeColor: d.themeColor } : {}),
      ...(d.fontFamily ? { fontFamily: d.fontFamily } : {}),
      ...(d.socialIconsStyle ? { socialIconsStyle: d.socialIconsStyle } : {}),
      ...(d.fullName ? { fullName: d.fullName } : {}),
      ...(d.jobTitle ? { jobTitle: d.jobTitle } : {}),
      ...(d.companyName ? { companyName: d.companyName } : {}),
      optional: { ...base.defaultData.optional, ...(d.tagline ? { tagline: d.tagline } : {}) },
      // Rendering is keyed on the design id, which stays the built-in one for variants.
      templateId: base.defaultData.templateId || base.id,
    },
  };
}

export function buildCatalog(
  entries: CmsTemplateEntry[],
  configuredCategories: string[] = DEFAULT_TEMPLATE_CATEGORIES,
  builtins: TemplateItem[] = AVAILABLE_TEMPLATES
): Omit<TemplateCatalog, "ready"> {
  const bySlug = new Map(entries.map((e) => [e.slug, e]));
  const builtinIds = new Set(builtins.map((b) => b.id));
  const rows: { item: TemplateItem; published: boolean; order: number }[] = [];

  builtins.forEach((base, index) => {
    const entry = bySlug.get(base.id);
    rows.push({
      item: entry ? applyDefaults(base, entry, base.id) : base,
      published: entry ? entry.isPublished : true,
      order: entry ? entry.sortOrder : 10000 + index,
    });
  });

  entries.forEach((entry, index) => {
    if (builtinIds.has(entry.slug)) return;
    const base = builtins.find((b) => b.id === entry.config?.baseTemplateId);
    if (!base) return;
    rows.push({ item: applyDefaults(base, entry, entry.slug), published: entry.isPublished, order: entry.sortOrder ?? 20000 + index });
  });

  rows.sort((a, b) => a.order - b.order);
  const all = rows.map((r) => r.item);
  const visible = rows.filter((r) => r.published).map((r) => r.item);
  const used = new Set(visible.map((t) => t.category));
  const categories = Array.from(new Set([...configuredCategories, ...used])).filter((c) => used.has(c));
  return { all, visible, categories };
}

/** Look a template up by id, falling back to the design id saved in the signature data. */
export function findTemplate(all: TemplateItem[], id?: string | null, designId?: string | null): TemplateItem | undefined {
  if (!id && !designId) return undefined;
  return all.find((t) => t.id === id) || (designId ? all.find((t) => t.id === designId) : undefined);
}

let cache: { entries: CmsTemplateEntry[]; categories: string[] } | null = null;
let inflight: Promise<{ entries: CmsTemplateEntry[]; categories: string[] }> | null = null;

async function loadCatalogData() {
  if (cache) return cache;
  if (!inflight) {
    const base = `${API_BASE_URL}/api/v1/public/content`;
    inflight = Promise.all([
      fetch(`${base}/templates`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch(`${base}/site-config`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([t, s]) => {
      cache = {
        entries: Array.isArray(t?.data) ? t.data : [],
        categories: Array.isArray(s?.data?.["template.categories"]) ? s.data["template.categories"] : DEFAULT_TEMPLATE_CATEGORIES,
      };
      inflight = null;
      return cache;
    });
  }
  return inflight;
}

const STATIC_CATALOG = buildCatalog([]);

export function useTemplateCatalog(): TemplateCatalog {
  const [state, setState] = useState<TemplateCatalog>(() =>
    cache ? { ...buildCatalog(cache.entries, cache.categories), ready: true } : { ...STATIC_CATALOG, ready: false }
  );

  useEffect(() => {
    if (state.ready) return;
    let cancelled = false;
    loadCatalogData().then((data) => {
      if (!cancelled) setState({ ...buildCatalog(data.entries, data.categories), ready: true });
    });
    return () => {
      cancelled = true;
    };
  }, [state.ready]);

  return state;
}
