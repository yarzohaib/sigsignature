"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import TypeSignatureWorkspace from "./TypeSignatureWorkspace";
import DrawSignatureWorkspace from "./DrawSignatureWorkspace";
import PdfSignerWorkspace from "./PdfSignerWorkspace";

export type ESignatureMode = "draw" | "type" | "upload";

export default function ESignatureClientInteractive() {
  const [activeMode, setActiveMode] = useState<ESignatureMode>("type");
  const [currentSignatureUrl, setCurrentSignatureUrl] = useState<string | undefined>(undefined);
  const [currentSignatureName, setCurrentSignatureName] = useState<string>("Alex Morgan");
  const workspaceSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleModeChange = (mode: ESignatureMode) => {
      setActiveMode(mode);
      setTimeout(() => {
        workspaceSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    };

    const handleCustomEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ mode: ESignatureMode }>;
      if (customEvent.detail?.mode) {
        handleModeChange(customEvent.detail.mode);
      }
    };

    const handleHash = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash.toLowerCase().replace("#", "");
      if (hash === "upload" || hash === "pdf") {
        handleModeChange("upload");
      } else if (hash === "type") {
        handleModeChange("type");
      } else if (hash === "draw") {
        handleModeChange("draw");
      }
    };

    handleHash();
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("set-esignature-mode", handleCustomEvent);

    return () => {
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("set-esignature-mode", handleCustomEvent);
    };
  }, []);

  const handleCardClick = (mode: ESignatureMode) => {
    setActiveMode(mode);
    if (workspaceSectionRef.current) {
      workspaceSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSignatureGenerated = (dataUrl: string, name?: string) => {
    setCurrentSignatureUrl(dataUrl);
    if (name) setCurrentSignatureName(name);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 3 HERO SELECTION CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 w-full max-w-6xl mx-auto">
        {/* Card 1: Type Signature */}
        <div
          onClick={() => handleCardClick("type")}
          className={`group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg transition-colors ${
            activeMode === "type"
              ? "bg-gradient-to-r from-[#245FD4] to-[#022977] ring-4 ring-[#245FD4]/20"
              : "bg-gradient-to-r from-[#245FD4]/90 to-[#022977]/90 hover:from-[#245FD4] hover:to-[#022977]"
          }`}
        >
          <div className="rounded-[10px] sm:rounded-[12px] bg-white px-5 sm:px-6 py-6 text-center h-full flex flex-col items-center justify-center">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center mb-3">
              <Image
                src="/keyboard-vector.svg"
                alt="Type Signature"
                width={44}
                height={47}
                className="h-10 w-10 object-contain"
              />
            </div>

            <h3
              className="font-heading text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Type Signature
            </h3>

            <p
              className="mt-2 font-body text-xs text-slate-500 leading-relaxed"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Type your name and explore elegant handwriting styles. Customize your signature with your favorite font and ink color.
            </p>
          </div>
        </div>

        {/* Card 2: Draw Signature */}
        <div
          onClick={() => handleCardClick("draw")}
          className={`group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg transition-colors ${
            activeMode === "draw"
              ? "bg-gradient-to-r from-[#245FD4] to-[#022977] ring-4 ring-[#245FD4]/20"
              : "bg-gradient-to-r from-[#245FD4]/90 to-[#022977]/90 hover:from-[#245FD4] hover:to-[#022977]"
          }`}
        >
          <div className="rounded-[10px] sm:rounded-[12px] bg-white px-5 sm:px-6 py-6 text-center h-full flex flex-col items-center justify-center">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center mb-3">
              <Image
                src="/draw-sparkle.svg"
                alt="Draw Signature"
                width={47}
                height={47}
                className="h-10 w-10 object-contain"
              />
            </div>

            <h3
              className="font-heading text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Draw Signature
            </h3>

            <p
              className="mt-2 font-body text-xs text-slate-500 leading-relaxed"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Draw your signature using any device. Customize your ink color and stroke smoothness, then download it instantly.
            </p>
          </div>
        </div>

        {/* Card 3: Upload PDF */}
        <div
          onClick={() => handleCardClick("upload")}
          className={`group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg transition-colors ${
            activeMode === "upload"
              ? "bg-gradient-to-r from-[#245FD4] to-[#022977] ring-4 ring-[#245FD4]/20"
              : "bg-gradient-to-r from-[#245FD4]/90 to-[#022977]/90 hover:from-[#245FD4] hover:to-[#022977]"
          }`}
        >
          <div className="rounded-[10px] sm:rounded-[12px] bg-white px-5 sm:px-6 py-6 text-center h-full flex flex-col items-center justify-center">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center mb-3">
              <Image
                src="/pdf-upload-vector.svg"
                alt="Upload PDF"
                width={47}
                height={47}
                className="h-10 w-10 object-contain"
              />
            </div>

            <h3
              className="font-heading text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Upload PDF
            </h3>

            <p
              className="mt-2 font-body text-xs text-slate-500 leading-relaxed"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Upload contracts or agreements. Place signatures, dates, initials, and text fields directly onto your document online.
            </p>
          </div>
        </div>
      </div>

      {/* WORKSPACE SECTION APPENDED BELOW */}
      <div id="esignature-workspace" ref={workspaceSectionRef} className="w-full mt-14 sm:mt-18 pt-6 scroll-mt-20">
        {/* Mode Pill Toggle Bar */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex rounded-xl bg-slate-100 p-1.5 shadow-2xs">
            {(
              [
                { id: "type", label: "Type" },
                { id: "draw", label: "Draw" },
                { id: "upload", label: "Upload" },
              ] as const
            ).map((tab) => {
              const isSelected = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMode(tab.id)}
                  className={`px-6 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? "bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Functional Views */}
        <div className="w-full">
          {activeMode === "type" && (
            <TypeSignatureWorkspace onSignatureGenerated={handleSignatureGenerated} />
          )}

          {activeMode === "draw" && (
            <DrawSignatureWorkspace onSignatureGenerated={(url) => handleSignatureGenerated(url)} />
          )}

          {activeMode === "upload" && (
            <PdfSignerWorkspace
              initialSignatureUrl={currentSignatureUrl}
              initialSignatureName={currentSignatureName}
            />
          )}
        </div>
      </div>
    </div>
  );
}
