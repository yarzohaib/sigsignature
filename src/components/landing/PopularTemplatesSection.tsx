"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SectionBadge from "./SectionBadge";
import { Reveal } from "@/components/motion";
import { useTemplateCatalog } from "@/lib/templates/catalog";
import { TemplateItem } from "@/types/template";
import TemplateGalleryCard from "@/components/templates/TemplateGalleryCard";
import PreviewSignatureModal from "@/components/studio/PreviewSignatureModal";
import { generateTemplateHtml } from "@/lib/templates/renderTemplateHtml";
import TemplatePersonalizeBar from "@/components/templates/TemplatePersonalizeBar";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import {
  applyPersonalization,
  EMPTY_PERSONALIZATION,
  isPersonalized,
  type TemplatePersonalization,
} from "@/lib/templates/personalize";
import { PERSONALIZE_HANDOFF_KEY } from "@/lib/templates/personalizeHandoff";

export default function PopularTemplatesSection() {
  const router = useRouter();
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  // Published templates in the order configured in the Admin Panel.
  const catalog = useTemplateCatalog();
  const [previewingTemplate, setPreviewingTemplate] = useState<TemplateItem | null>(null);
  const [personalization, setPersonalization] = useState<TemplatePersonalization>(EMPTY_PERSONALIZATION);
  const [color, setColor] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const previewPersonalization = useDebouncedValue(personalization, 120);
  const previewColor = useDebouncedValue(color, 120);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px), (hover: none) and (pointer: coarse)");
    const updateMobileState = () => {
      const isMobile = mobileQuery.matches;
      setIsMobileDevice(isMobile);
      if (isMobile) setPreviewingTemplate(null);
    };
    updateMobileState();
    mobileQuery.addEventListener("change", updateMobileState);
    return () => mobileQuery.removeEventListener("change", updateMobileState);
  }, []);

  const displayedTemplates = useMemo(() => {
    const list = catalog.visible;
    // Sort to prioritize popular/featured, then take top 3
    const sorted = [...list].sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    return sorted.slice(0, 3);
  }, [catalog.visible]);

  const personalize = (template: TemplateItem) => ({
    ...applyPersonalization(template.defaultData, personalization, color),
    ...(photo ? { avatarUrl: photo } : {}),
  });

  const handleUseTemplate = (template: TemplateItem) => {
    // Hand the visitor's details to the editor on /templates (read once, then cleared).
    if (isPersonalized(personalization, color) || photo) {
      const data = { ...personalize(template), templateId: template.id };
      try {
        sessionStorage.setItem(PERSONALIZE_HANDOFF_KEY, JSON.stringify({ templateId: template.id, data }));
      } catch {
        // A large photo can exceed the storage quota: keep the text details at least.
        try {
          const { avatarUrl: _omit, ...rest } = data;
          void _omit;
          sessionStorage.setItem(PERSONALIZE_HANDOFF_KEY, JSON.stringify({ templateId: template.id, data: rest }));
        } catch {}
      }
    }
    router.push(`/templates?template=${encodeURIComponent(template.id)}`);
  };

  return (
    <section
      id="templates"
      className="scroll-mt-28 sm:scroll-mt-32 lg:scroll-mt-36 overflow-x-clip bg-[#FCFCFC] py-10 sm:py-12 lg:py-12 3xl:py-12"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        {/* Section Header */}
        <div className="text-center">
          <Reveal y={16} blur={6} className="mb-2.5 sm:mb-3 inline-block">
            <SectionBadge
              label="TEMPLATES"
              className="border-[#CBD5E1] shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
            />
          </Reveal>
          <Reveal y={24} blur={8} delay={0.1}>
            <h2 className="mx-auto w-full max-w-[1400px] font-heading text-[clamp(1.8rem,1.125rem+2.25vw,2.7rem)] lg:text-[43px] xl:text-[49px] 2xl:text-[56px] 3xl:text-[61px] font-semibold tracking-tight text-slate-900 leading-tight lg:leading-[1.12] [text-wrap:balance]">
              <span>Stand Out in Every Inbox with</span>{" "}
              <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">Signature Templates</span>
            </h2>
          </Reveal>
          <Reveal y={24} blur={8} delay={0.15}>
            <p className="mx-auto mt-4 max-w-2xl font-body text-base text-slate-600 sm:text-lg">
              Deliverability-tested across Gmail, Outlook, Apple Mail, and mobile screens. Pick any style, customize in seconds, and make every email a branded opportunity.
            </p>
          </Reveal>
        </div>

        {/* Personalize bar: details typed here update the three templates below */}
        <div className="mt-8 sm:mt-10 text-left">
          <TemplatePersonalizeBar
            value={personalization}
            onChange={setPersonalization}
            color={color}
            onColorChange={setColor}
            photo={photo}
            onPhotoChange={setPhoto}
          />
        </div>


        {/* Templates Grid: 3 cards (1 col mobile, 3 col desktop) */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {displayedTemplates.map((template) => (
            <TemplateGalleryCard
              key={template.id}
              template={template}
              personalization={previewPersonalization}
              color={previewColor}
              photo={photo}
              onUseTemplate={handleUseTemplate}
              onPreview={isMobileDevice ? undefined : setPreviewingTemplate}
              openEditorOnCardClick={isMobileDevice}
            />
          ))}
        </div>

        {/* Bottom CTA Action Bar */}
        <div className="mt-12 sm:mt-14 flex flex-col items-center justify-center text-center">
          <Link
            href="/templates"
            className="group inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-full bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3.5 font-body text-sm sm:text-base font-semibold text-white shadow-sm transition-[opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 [@media(hover:hover)]:hover:opacity-95 active:scale-95"
          >
            <span>View All Templates</span>
            <svg
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>

          <p
            className="mt-3 text-xs sm:text-sm text-slate-500 font-medium"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            Free to customize · 100% deliverable HTML · No credit card required
          </p>
        </div>
      </div>

      {/* Signature Preview Modal */}
      {previewingTemplate && (
        <PreviewSignatureModal
          isOpen={Boolean(previewingTemplate)}
          onClose={() => setPreviewingTemplate(null)}
          html={generateTemplateHtml(personalize(previewingTemplate), { preview: true })}
          showCanvasTab={false}
        />
      )}
    </section>
  );
}
