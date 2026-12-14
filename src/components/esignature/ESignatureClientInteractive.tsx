"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import TypeSignatureWorkspace from "./TypeSignatureWorkspace";
import DrawSignatureWorkspace from "./DrawSignatureWorkspace";
import PdfSignerWorkspace from "./PdfSignerWorkspace";
import { motion, AnimatePresence } from "motion/react";
import useWideSignatureLayout from "./useWideSignatureLayout";

export type ESignatureMode = "draw" | "type" | "upload";

export default function ESignatureClientInteractive() {
  // Settle the stacked mobile layout before fading in the editor.
  const animateWorkspaceLayout = useWideSignatureLayout();
  const [activeMode, setActiveMode] = useState<ESignatureMode>("type");
  const [currentSignatureUrl, setCurrentSignatureUrl] = useState<string | undefined>(undefined);
  const [currentSignatureName, setCurrentSignatureName] = useState<string>("");
  const workspaceSectionRef = useRef<HTMLDivElement | null>(null);
  const [flowStarted, setFlowStarted] = useState(false);
  const [isFlowRevealing, setIsFlowRevealing] = useState(false);
  const initialHashHandledRef = useRef(false);

  const selectMode = useCallback((mode: ESignatureMode) => {
    const isEnteringFlow = !flowStarted;
    const scrollWorkspaceIntoView = () => {
      workspaceSectionRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
    };

    if (isEnteringFlow) {
      window.scrollTo({ top: 0, behavior: "instant" });
      setIsFlowRevealing(true);
      window.setTimeout(() => setIsFlowRevealing(false), 700);
    }

    setActiveMode(mode);
    setFlowStarted(true);
    window.dispatchEvent(new Event("esignature-flow-started"));

    if (!isEnteringFlow) {
      // Wait for React commit and disable scroll anchoring to prevent final-second jump
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(scrollWorkspaceIntoView);
      });
    }
  }, [flowStarted]);

  useEffect(() => {
    const handleReset = () => {
      setActiveMode("type");
      setFlowStarted(false);
      setIsFlowRevealing(false);
      setCurrentSignatureUrl(undefined);
      setCurrentSignatureName("");
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
      // Let the page sections finish expanding before scrolling. Scrolling at the
      // same time as their height animation lets scroll anchoring stop mid-page.
      window.setTimeout(() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 650);
    };

    const handleModeChange = (mode: ESignatureMode) => {
      selectMode(mode);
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

    // Apply a #type/#draw/#upload hash only on first load. This effect re-runs
    // whenever selectMode changes (after the flow starts), and re-reading the hash
    // the nav buttons just wrote selected the mode a second time, starting a smooth
    // scroll mid-transition that made the page jump at the end.
    if (!initialHashHandledRef.current) {
      initialHashHandledRef.current = true;
      handleHash();
    }
    window.addEventListener("hashchange", handleHash);
    window.addEventListener("set-esignature-mode", handleCustomEvent);
    window.addEventListener("reset-esignature-flow", handleReset);

    return () => {
      window.removeEventListener("hashchange", handleHash);
      window.removeEventListener("set-esignature-mode", handleCustomEvent);
      window.removeEventListener("reset-esignature-flow", handleReset);
    };
  }, [selectMode]);

  const handleCardClick = (mode: ESignatureMode) => {
    selectMode(mode);
  };

  const handleSignatureGenerated = (dataUrl: string, name?: string) => {
    setCurrentSignatureUrl(dataUrl);
    if (name !== undefined) setCurrentSignatureName(name);
  };

  return (
    <div
      style={{ overflowAnchor: "none" }}
      className={`w-full flex flex-col items-center md:transition-[margin] md:duration-300 ${flowStarted ? "mt-0" : "mt-12 sm:mt-16"}`}
    >
      {/* 3 HERO SELECTION CARDS */}
      <AnimatePresence initial={false}>
      {!flowStarted && <motion.div
        key="method-cards"
        initial={{ opacity: 1, height: "auto" }}
        // paddingTop collapses with the height; otherwise its 8px vanishes in one frame
        // when the cards unmount and the workspace jumps at the end of the transition.
        exit={animateWorkspaceLayout
          ? { opacity: 0, height: 0, paddingTop: 0, y: -20, scale: 0.985, filter: "blur(5px)" }
          : undefined}
        transition={{
          opacity: { duration: 0.32 },
          height: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
          default: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
        }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 w-full max-w-6xl mx-auto overflow-hidden pt-2"
      >
        {/* Card 1: Type Signature */}
        <div
          onClick={() => handleCardClick("type")}
          className="group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg bg-gradient-to-r from-[#245FD4] to-[#022977] transition-all duration-200 opacity-95 hover:opacity-100 hover:-translate-y-0.5 hover:shadow-xl"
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
              Type your name and pick a handwritten style to make a online signature instantly.
            </p>
          </div>
        </div>

        {/* Card 2: Draw Signature */}
        <div
          onClick={() => handleCardClick("draw")}
          className="group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg bg-gradient-to-r from-[#245FD4] to-[#022977] transition-all duration-200 opacity-95 hover:opacity-100 hover:-translate-y-0.5 hover:shadow-xl"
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
              Draw my signature online using your mouse or touchpad — smooth canvas, free to use.
            </p>
          </div>
        </div>

        {/* Card 3: Upload PDF */}
        <div
          onClick={() => handleCardClick("upload")}
          className="group relative cursor-pointer select-none rounded-[18px] p-3.5 sm:p-4.5 shadow-lg bg-gradient-to-r from-[#245FD4] to-[#022977] transition-all duration-200 opacity-95 hover:opacity-100 hover:-translate-y-0.5 hover:shadow-xl"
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
              Upload any PDF, sign it with your e-signature, and download — no account required.
            </p>
          </div>
        </div>
      </motion.div>}
      </AnimatePresence>

      {/* WORKSPACE SECTION APPENDED BELOW */}
      <motion.div
        id="esignature-workspace"
        ref={workspaceSectionRef}
        layout={animateWorkspaceLayout}
        transition={{ layout: { duration: 0.58, ease: [0.22, 1, 0.36, 1] } }}
        className={`w-full scroll-mt-[calc(4.75rem+env(safe-area-inset-top,0px))] lg:scroll-mt-20 md:transition-[margin,padding] md:duration-300 ${flowStarted ? "esignature-flow-active mt-0 pt-0" : "mt-14 sm:mt-18 pt-6"}`}
      >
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
                <motion.button
                  key={tab.id}
                  type="button"
                  onClick={() => selectMode(tab.id)}
                  aria-pressed={isSelected}
                  className={`relative rounded-lg px-6 py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245FD4] ${
                    isSelected
                      ? "text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="esignature-mode-highlight"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] shadow-sm"
                      transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.8 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Keep each editor mounted so switching modes preserves its work. */}
        {([
          { id: "type", label: "Type" },
          { id: "draw", label: "Draw" },
          { id: "upload", label: "Upload" },
        ] as const).map(({ id }) => {
          const isActive = activeMode === id;

          return (
            <motion.div
              key={id}
              hidden={!isActive}
              aria-hidden={!isActive}
              initial={false}
              animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={`w-full origin-top ${isActive && isFlowRevealing ? "esignature-reveal-down" : ""}`}
            >
              {id === "type" && (
                <TypeSignatureWorkspace onSignatureGenerated={handleSignatureGenerated} />
              )}
              {id === "draw" && (
                <DrawSignatureWorkspace onSignatureGenerated={handleSignatureGenerated} />
              )}
              {id === "upload" && (
                <PdfSignerWorkspace
                  initialSignatureUrl={currentSignatureUrl}
                  initialSignatureName={currentSignatureName}
                />
              )}
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
