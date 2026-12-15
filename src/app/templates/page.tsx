"use client";

import { useEffect, useState, useMemo, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import TemplateGalleryCard from "@/components/templates/TemplateGalleryCard";
import TemplatePersonalizeBar from "@/components/templates/TemplatePersonalizeBar";
import TemplateEditor from "@/components/templates/TemplateEditor";
import { useTemplateCatalog, findTemplate } from "@/lib/templates/catalog";
import { TemplateItem, TemplateSignatureData } from "@/types/template";
import { getSignatureRepository } from "@/lib/signatures/repository";
import { getEditHref } from "@/lib/signatures/kind";
import { getStoredSettings, getStoredUser, getStoredToken } from "@/app/lib/auth";
import { getCurrentUser } from "@/app/lib/api";
import TemplatesGallerySkeleton from "@/components/skeletons/TemplatesGallerySkeleton";
import InfinityLoader from "@/components/common/InfinityLoader";
import PreviewSignatureModal from "@/components/studio/PreviewSignatureModal";
import PremiumLockedModal from "@/components/studio/PremiumLockedModal";
import LimitOverwriteModal from "@/components/signatures/LimitOverwriteModal";
import { generateTemplateHtml } from "@/lib/templates/renderTemplateHtml";
import { isSignatureLimitReached } from "@/lib/signatures/lifetimeTracker";
import { TemplatesPageJsonLd, BreadcrumbJsonLd } from "@/components/seo/StructuredData";
import type { SavedSignature } from "@/types/signature";
import Select from "@/components/ui/Select";
import {
  applyPersonalization,
  EMPTY_PERSONALIZATION,
  isPersonalized,
  type TemplatePersonalization,
} from "@/lib/templates/personalize";
import { takePersonalizeHandoff } from "@/lib/templates/personalizeHandoff";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useStoredAccessToken } from "@/hooks/useStoredAuth";

type CategoryTab = string;

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "popular", label: "Most Popular" },
  { value: "newest", label: "Newest First" },
  { value: "alphabetical", label: "Alphabetical (A-Z)" },
  { value: "alphabetical-za", label: "Alphabetical (Z-A)" },
];

type SortValue = "popular" | "newest" | "alphabetical" | "alphabetical-za";

function TemplatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const isNew = searchParams.get("new") === "true";
  const templateParam = searchParams.get("template");
  const modeParam = searchParams.get("mode");
  const isTeamMode = modeParam === "team";
  const fromSidebar = searchParams.get("from") === "sidebar";
  const token = useStoredAccessToken();
  const [verifiedPlan, setVerifiedPlan] = useState<{ token: string; isPro: boolean } | null>(null);
  const isCheckingPlan = Boolean(token && verifiedPlan?.token !== token);
  const canUseProTemplates = Boolean(token && verifiedPlan?.token === token && verifiedPlan.isPro);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    getCurrentUser(token)
      .then((user) => {
        const isPro = Boolean(user.isProPlanActive || (user.proTrialUntil
          ? new Date(user.proTrialUntil).getTime() > Date.now()
          : user.isProTrialActive));
        if (!cancelled) setVerifiedPlan({ token, isPro });
      })
      .catch(() => {
        if (!cancelled) setVerifiedPlan({ token, isPro: false });
      });
    return () => { cancelled = true; };
  }, [token]);

  // Category filtering & sorting state
  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>("All");
  // Built-in templates merged with Admin Panel overrides/variants (published ones are listed).
  const catalog = useTemplateCatalog();
  const AVAILABLE_TEMPLATES = catalog.all;
  const CATEGORIES = useMemo(() => ["All", ...catalog.categories], [catalog.categories]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentSort, setCurrentSort] = useState<SortValue>("popular");
  const [personalization, setPersonalization] = useState<TemplatePersonalization>(EMPTY_PERSONALIZATION);
  const [personalizationColor, setPersonalizationColor] = useState<string | null>(null);
  const [personalizationPhoto, setPersonalizationPhoto] = useState<string | null>(null);
  const previewPersonalization = useDebouncedValue(personalization, 120);
  const previewColor = useDebouncedValue(personalizationColor, 120);
  const pendingPersonalizationRef = useRef<{
    templateId: string;
    data: TemplateSignatureData;
  } | null>(null);

  // Active template being customized (null = gallery view)
  const [editingTemplate, setEditingTemplate] = useState<TemplateItem | null>(null);
  const [editingSignatureData, setEditingSignatureData] = useState<TemplateSignatureData | undefined>(undefined);
  const [editingSignatureId, setEditingSignatureId] = useState<string | undefined>(undefined);
  const [templateNotFound, setTemplateNotFound] = useState(false);
  // A template query means this route should open directly in the editor. Keep
  // the gallery hidden until the query has been resolved so it never flashes
  // before the selected editor mounts.
  const [isLoadingEdit, setIsLoadingEdit] = useState(Boolean(editId || isNew || templateParam));

  // Preview modal state
  const [previewingTemplate, setPreviewingTemplate] = useState<TemplateItem | null>(null);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);

  // Reactive edit query param handler
  useEffect(() => {
    let isCancelled = false;

    async function loadSignatureForEditing() {
      // Wait for the admin-managed catalog so template links to variants resolve.
      if (!catalog.ready) return;
      if (!editId) {
        setTemplateNotFound(false);
        setIsLoadingEdit(Boolean(isNew));
        if (isNew && !isCancelled) {
          const user = getStoredUser();
          if (user && !isTeamMode && isSignatureLimitReached()) {
            setIsLimitModalOpen(true);
            setIsLoadingEdit(false);
            return;
          }
          const settings = getStoredSettings();
          const targetId = settings?.defaultTemplateId || "photo-pop";
          let savedDefault: SavedSignature | null = null;
          if (user && !AVAILABLE_TEMPLATES.some((template) => template.id === targetId)) {
            try {
              savedDefault = await getSignatureRepository().get(targetId);
            } catch {
              // Fall back to Photo Pop if the saved default is unavailable.
            }
          }
          if (isCancelled) return;

          if (savedDefault?.kind === "template") {
            const sourceTemplate = AVAILABLE_TEMPLATES.find(
              (template) => template.id === savedDefault.templateId
            );
            const fallbackTemplate = AVAILABLE_TEMPLATES.find(
              (template) => template.id === "photo-pop"
            ) || AVAILABLE_TEMPLATES[0];
            setEditingSignatureId(undefined);
            setEditingSignatureData(savedDefault.data as TemplateSignatureData);
            setEditingTemplate(sourceTemplate || fallbackTemplate);
            setIsLoadingEdit(false);
            return;
          }

          if (savedDefault?.kind === "studio") {
            router.replace(`/design-studio?duplicate=${encodeURIComponent(savedDefault.id)}`);
            return;
          }

          const tpl = AVAILABLE_TEMPLATES.find((t) => t.id === targetId) ||
            AVAILABLE_TEMPLATES.find((t) => t.id === "photo-pop") ||
            AVAILABLE_TEMPLATES[0];
          setEditingSignatureId(undefined);
          setEditingSignatureData(undefined);
          setEditingTemplate(tpl);
          setIsLoadingEdit(false);
          return;
        }

        const storedSelected = typeof window !== "undefined" ? localStorage.getItem("sig_selected_template") : null;
        const targetTemplateParam = templateParam || storedSelected;

        if (targetTemplateParam && !isCancelled) {
          const user = getStoredUser();
          if (user && !isTeamMode && isSignatureLimitReached()) {
            setIsLimitModalOpen(true);
            setIsLoadingEdit(false);
            return;
          }

          const raw = targetTemplateParam.trim().toLowerCase();
          const normalized = raw.replace(/^0*[0-9]+_/, "").replace(/[_\s]+/g, "-");
          const matched =
            AVAILABLE_TEMPLATES.find((t) => t.id.toLowerCase() === raw) ||
            AVAILABLE_TEMPLATES.find((t) => t.id.toLowerCase() === normalized) ||
            AVAILABLE_TEMPLATES.find((t) => t.name.toLowerCase() === raw);

          if (matched) {
            try {
              localStorage.removeItem("sig_selected_template");
            } catch {}
            const pendingPersonalization = pendingPersonalizationRef.current;
            const initialData = pendingPersonalization?.templateId === matched.id
              ? pendingPersonalization.data
              : takePersonalizeHandoff(matched.id);
            if (initialData) pendingPersonalizationRef.current = null;
            setEditingSignatureId(undefined);
            setEditingSignatureData(initialData);
            setEditingTemplate(matched);
            setIsLoadingEdit(false);
            return;
          }
        }

        // Clean unauthenticated gallery view
        if (!isCancelled) {
          setEditingTemplate(null);
          setIsLoadingEdit(false);
        }
        return;
      }

      const user = getStoredUser();
      const token = getStoredToken();
      if (!user && !token) {
        if (!isCancelled) {
          router.replace(`/login?redirect=${encodeURIComponent(`/templates?edit=${editId}`)}`);
          setIsLoadingEdit(false);
        }
        return;
      }

      try {
        setIsLoadingEdit(true);
        const repo = getSignatureRepository();
        const stored = await repo.get(editId);
        if (!stored) {
          if (!isCancelled) setTemplateNotFound(true);
          return;
        }

        if (stored.kind !== "template") {
          router.replace(getEditHref(stored));
          return;
        }

        if (!isCancelled) {
          const tpl = findTemplate(
            AVAILABLE_TEMPLATES,
            stored.templateId,
            (stored.data as Partial<TemplateSignatureData> | undefined)?.templateId
          );
          if (!tpl) {
            setTemplateNotFound(true);
            return;
          }
          setEditingSignatureId(stored.id);
          setEditingSignatureData(stored.data as TemplateSignatureData);
          setEditingTemplate(tpl);
        }
      } catch (err) {
        console.error("Failed to load signature for edit:", err);
        if (!isCancelled) setTemplateNotFound(true);
      } finally {
        if (!isCancelled) setIsLoadingEdit(false);
      }
    }

    loadSignatureForEditing();

    return () => {
      isCancelled = true;
    };
    // AVAILABLE_TEMPLATES is derived from catalog and only changes when catalog.ready flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, isNew, templateParam, router, isTeamMode, catalog.ready]);

  // Filter templates by category and name, then sort
  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = catalog.visible.filter((tpl) => {
      const matchesCategory = selectedCategory === "All" || tpl.category === selectedCategory;
      const matchesName = !query || tpl.name.toLowerCase().includes(query);
      return matchesCategory && matchesName;
    });

    if (currentSort === "alphabetical") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (currentSort === "alphabetical-za") {
      list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    } else if (currentSort === "newest") {
      list = [...list].reverse();
    } else {
      // "popular": popular first, then natural order
      list = [...list].sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }

    return list;
  }, [catalog.visible, selectedCategory, searchQuery, currentSort]);

  const handleSelectTemplate = (template: TemplateItem) => {
    if (template.requiresPro && !canUseProTemplates) {
      if (!isCheckingPlan) setIsPremiumModalOpen(true);
      return;
    }
    const user = getStoredUser();
    if (user && !isTeamMode && isSignatureLimitReached()) {
      setIsLimitModalOpen(true);
      return;
    }
    const initialData = isPersonalized(personalization, personalizationColor) || personalizationPhoto
      ? {
          ...applyPersonalization(template.defaultData, personalization, personalizationColor),
          ...(personalizationPhoto ? { avatarUrl: personalizationPhoto } : {}),
          templateId: template.id,
        }
      : undefined;
    pendingPersonalizationRef.current = initialData
      ? { templateId: template.id, data: initialData }
      : null;
    setEditingSignatureId(undefined);
    setEditingSignatureData(initialData);
    setEditingTemplate(template);
    const params = new URLSearchParams();
    params.set("template", template.id);
    if (fromSidebar) {
      params.set("from", "sidebar");
    }
    if (isTeamMode) {
      params.set("mode", "team");
    }
    const targetUrl = `/templates?${params.toString()}`;
    router.push(targetUrl);
  };

  function returnToGallery() {
    setEditingTemplate(null);
    setEditingSignatureData(undefined);
    setEditingSignatureId(undefined);
    const backParams = new URLSearchParams();
    if (fromSidebar) backParams.set("from", "sidebar");
    if (isTeamMode) backParams.set("mode", "team");
    router.replace(backParams.size ? `/templates?${backParams.toString()}` : "/templates");
  }

  // Apply the same lock to gallery selections, direct links, and saved/default
  // signatures, including CMS variants that inherit a premium base design.
  const lockedEditor = !canUseProTemplates && Boolean(editingTemplate && (
    editingTemplate.requiresPro ||
    AVAILABLE_TEMPLATES.some((item) => item.requiresPro && item.id === editingSignatureData?.templateId)
  ));

  const containerClasses = fromSidebar
    ? "px-4 py-6 max-sm:pb-16 sm:px-6 sm:py-7 lg:px-8 lg:py-8 xl:px-10 2xl:px-12 w-full"
    : "mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]";

  if (isLoadingEdit || (lockedEditor && isCheckingPlan)) {
    return <InfinityLoader fullScreen />;
  }

  return (
    <div className={containerClasses}>
      <TemplatesPageJsonLd templates={catalog.visible} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://www.sigsignature.com" },
          { name: "Templates", url: "https://www.sigsignature.com/templates" },
        ]}
      />
      <main className="flex flex-col gap-6 sm:gap-7 w-full">
        {/* If template not found, show friendly message */}
        {templateNotFound ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-xs">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500 mb-4">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h2
              className="text-lg font-bold text-[#1E293B] mb-1"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Template not found
            </h2>
            <p
              className="text-sm text-[#64748B] max-w-md mb-6"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              The template associated with this signature could not be found or may have been updated.
            </p>
            <button
              type="button"
              onClick={() => {
                setTemplateNotFound(false);
                setEditingTemplate(null);
                router.replace(fromSidebar ? "/templates?from=sidebar" : "/templates");
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#022977] to-[#245FD4] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:opacity-95 transition cursor-pointer"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Back to Templates
            </button>
          </div>
        ) : editingTemplate && !lockedEditor ? (
          <motion.div
            key={editingSignatureId || editingTemplate.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <TemplateEditor
              key={editingSignatureId || editingTemplate.id}
              template={editingTemplate}
              initialData={editingSignatureData}
              editingSignatureId={editingSignatureId}
              isTeamMode={isTeamMode}
              onBack={returnToGallery}
            />
          </motion.div>
        ) : (
          <div>
            {/* Gallery Header Row matching Figma: vertically center 'Build From Scratch' relative to Title & Subtitle block */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
              <div>
                <h1 className="page-heading text-[#1E293B]">
                  Choose a Template.
                </h1>
                <p
                  className="mt-1 text-[14px] sm:text-[15px] text-[#64748B]"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Pick a template to get started. You can customize everything.
                </p>
              </div>

              {/* Build From Scratch Link matching Figma */}
              <Link
                href="/design-studio"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs max-sm:min-h-[42px] max-sm:w-full max-sm:px-5 max-sm:text-sm sm:text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition shrink-0"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                <svg className="h-4 w-4 text-[#245FD4] shrink-0 translate-y-[-0.5px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                </svg>
                <span className="leading-none inline-block">Build From Scratch</span>
              </Link>
            </div>

            <div className="mb-8">
              <TemplatePersonalizeBar
                value={personalization}
                onChange={setPersonalization}
                color={personalizationColor}
                onColorChange={setPersonalizationColor}
                photo={personalizationPhoto}
                onPhotoChange={setPersonalizationPhoto}
              />
            </div>

            {/* Category Filter & Sorting Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 pb-4 mb-8">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-gradient-to-r from-[#245FD4] to-[#022977] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Right: Search Bar and Sorting Dropdown */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:flex-1 lg:w-[clamp(16rem,22vw,28rem)]">
                  <svg
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search templates by name"
                    aria-label="Search templates by name"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-10 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs outline-none transition focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/15"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Clear search query"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  )}
                </div>

                <Select
                  value={currentSort}
                  options={SORT_OPTIONS}
                  onValueChange={(val: string) => setCurrentSort(val as SortValue)}
                  chevronVariant="figma"
                  className="w-full sm:w-48 shrink-0"
                />
              </div>
            </div>

            {/* Template Cards Grid */}
            {filteredTemplates.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-3">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3
                  className="text-base font-semibold text-slate-800"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  No templates found
                </h3>
                <p
                  className="mt-1 text-xs text-slate-500"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Try adjusting your search query or switching categories.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setSearchQuery("");
                  }}
                  className="mt-4 text-xs font-semibold text-[#245FD4] hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 ${
                  fromSidebar ? "col4:grid-cols-4" : "xl:grid-cols-3"
                }`}
              >
                {filteredTemplates.map((template) => (
                  <TemplateGalleryCard
                    key={template.id}
                    template={template}
                    isLocked={Boolean(template.requiresPro && !canUseProTemplates)}
                    personalization={previewPersonalization}
                    color={previewColor}
                    photo={personalizationPhoto}
                    onUseTemplate={handleSelectTemplate}
                    onPreview={(tpl) => setPreviewingTemplate(tpl)}
                  />
                ))}
              </div>
            )}

            {/* Bottom "Can't find what you're looking for?" Banner matching Figma */}
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#245FD4]">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9zm3.75 11.625a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                </div>
                <div>
                  <h3
                    className="text-base sm:text-lg font-bold text-[#1E293B]"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Can&apos;t find what you&apos;re looking for?
                  </h3>
                  <p
                    className="mt-0.5 text-xs sm:text-sm text-[#64748B]"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Build your own unique signature exactly the way you want.
                  </p>
                </div>
              </div>

              <Link
                href="/design-studio"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-6 py-3 text-xs sm:text-sm font-semibold text-white shadow-xs hover:opacity-95 transition shrink-0"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                <span>Build From Scratch</span>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </Link>
            </div>

            {/* Signature Preview Modal */}
            {previewingTemplate && (!previewingTemplate.requiresPro || canUseProTemplates) && (
              <PreviewSignatureModal
                isOpen={Boolean(previewingTemplate)}
                onClose={() => setPreviewingTemplate(null)}
                html={generateTemplateHtml(
                  {
                    ...applyPersonalization(
                      previewingTemplate.defaultData,
                      personalization,
                      personalizationColor
                    ),
                    ...(personalizationPhoto ? { avatarUrl: personalizationPhoto } : {}),
                  },
                  { preview: true }
                )}
                showCanvasTab={false}
              />
            )}

            {/* Signature Limit Modal */}
            <LimitOverwriteModal
              isOpen={isLimitModalOpen}
              onClose={() => setIsLimitModalOpen(false)}
            />
          </div>
        )}
      </main>
      <PremiumLockedModal
        isOpen={isPremiumModalOpen || lockedEditor}
        onClose={() => {
          setIsPremiumModalOpen(false);
          if (lockedEditor) returnToGallery();
        }}
        description="This template is available on the Pro plan. Upgrade to customize and use it."
      />
    </div>
  );
}

export default function TemplatesPage() {
  return (
    <Suspense fallback={null}>
      <TemplatesContent />
    </Suspense>
  );
}
