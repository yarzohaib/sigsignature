"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import SignaturePreviewFrame from "./SignaturePreviewFrame";
import { StudioSignatureData } from "@/types/studio";
import { THEME_PRESETS, getShapeBorderRadius } from "@/lib/studio/shared";
import FreeElementView from "./FreeElementView";

interface PreviewSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  html: string;
  data?: StudioSignatureData;
  showCanvasTab?: boolean;
}

export default function PreviewSignatureModal({
  isOpen,
  onClose,
  html,
  data,
  showCanvasTab = true,
}: PreviewSignatureModalProps) {
  const [activeTab, setActiveTab] = useState<"email" | "canvas">("email");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [desktopSignatureHeight, setDesktopSignatureHeight] = useState(200);
  const [viewportHeight, setViewportHeight] = useState(0);

  // Persist the natural desktop dialog height so toggling between desktop and mobile never causes jumps or height changes
  const [lockedModalHeight, setLockedModalHeight] = useState<number | null>(null);
  const modalDialogRef = useRef<HTMLDivElement | null>(null);

  // When signature html or modal opens, reset the locked height
  useEffect(() => {
    setLockedModalHeight(null);
  }, [html, isOpen]);

  // When in desktop mode, dynamically adjust the dialog height to fit bigger signatures naturally
  const handleSignatureSizeChange = useCallback(
    (size: { width: number; height: number }) => {
      setDesktopSignatureHeight((current) =>
        current === size.height ? current : size.height
      );
      // Measure and lock the full natural dialog height so both desktop and mobile stay identical
      requestAnimationFrame(() => {
        if (modalDialogRef.current) {
          const h = Math.round(
            modalDialogRef.current.offsetHeight ||
            modalDialogRef.current.getBoundingClientRect().height
          );
          if (h > 0) {
            setLockedModalHeight((prev) => (prev ? Math.max(prev, h) : h));
          }
        }
      });
    },
    []
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const updateViewportHeight = () => setViewportHeight(window.innerHeight);
    updateViewportHeight();
    window.addEventListener("resize", updateViewportHeight);
    return () => window.removeEventListener("resize", updateViewportHeight);
  }, [isOpen]);

  useEffect(() => {
    setDesktopSignatureHeight(200);
  }, [html]);

  const modalChromeHeight = viewportHeight > 0 && viewportHeight < 700 ? 320 : 280;
  const maxSignatureHeight = viewportHeight > 0
    ? Math.max(120, Math.floor(viewportHeight * 0.9 - modalChromeHeight))
    : 500;
  const previewSignatureHeight = Math.max(
    80,
    Math.min(desktopSignatureHeight + 4, maxSignatureHeight)
  );
  const modalHeight = viewportHeight > 0
    ? Math.min(previewSignatureHeight + modalChromeHeight, Math.floor(viewportHeight * 0.9))
    : 480;

  const canvasWidth = data?.canvas?.width || 600;
  const canvasHeight = data?.canvas?.height || 200;
  const themeKey = data?.design?.theme || "corporate";
  const theme = THEME_PRESETS[themeKey] || THEME_PRESETS.corporate;
  const shape = data?.design?.shape || "rounded";
  const cardRadius = getShapeBorderRadius(shape, "card", canvasHeight);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="preview-signature-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            key="preview-signature-dialog"
            ref={modalDialogRef}
            className="flex max-h-[90vh] w-full max-w-[850px] flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            style={{
              height: lockedModalHeight ? `${lockedModalHeight}px` : undefined,
            }}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
        {/* Header with Title, Tabs, Device Switcher, and Close */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 sm:px-6 py-3 sm:py-4 bg-slate-50/70 relative">
          <div className="flex min-w-0 items-center gap-2 pr-10 sm:pr-0">
            <h3
              id="preview-modal-title"
              className="whitespace-nowrap text-base font-bold text-[#1E293B]"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Preview Signature
            </h3>
            {/* View Mode Tabs */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("email")}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  activeTab === "email"
                    ? "bg-[#245FD4] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                }`}
              >
                As sent in email
              </button>
              {showCanvasTab && (
                <button
                  type="button"
                  onClick={() => setActiveTab("canvas")}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    activeTab === "canvas"
                      ? "bg-[#245FD4] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                >
                  Canvas
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
            {/* Device Switcher (only for As sent in email) */}
            {activeTab === "email" && (
              <div className="flex items-center rounded-xl bg-slate-200/70 p-1 flex-1 sm:flex-none justify-center">
                <button
                  type="button"
                  onClick={() => setDevice("desktop")}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                    device === "desktop"
                      ? "bg-white text-[#245FD4] shadow-xs"
                      : "text-[#64748B] hover:text-[#1E293B]"
                  }`}
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                  <span className="whitespace-nowrap">Desktop (600px)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDevice("mobile")}
                  className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                    device === "mobile"
                      ? "bg-white text-[#245FD4] shadow-xs"
                      : "text-[#64748B] hover:text-[#1E293B]"
                  }`}
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                    <line x1="12" y1="18" x2="12.01" y2="18" />
                  </svg>
                  <span className="whitespace-nowrap">Mobile (360px)</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="absolute right-3 top-3 flex h-9 w-9 shrink-0 items-center justify-center self-center rounded-lg text-slate-400 transition hover:bg-slate-200/50 hover:text-slate-600 sm:static"
              aria-label="Close preview"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m18 6-12 12M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div
          className={`min-h-0 flex-1 overflow-auto bg-[#F8FAFC] flex justify-center items-center select-none transition-all duration-200 ${
            device === "mobile" ? "p-4 sm:p-6" : "p-4 sm:p-6"
          }`}
        >
          {activeTab === "email" ? (
            <div
              className="flex w-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 select-none cursor-default"
              style={{
                maxWidth: device === "desktop" ? "600px" : "360px",
                userSelect: "none",
              }}
            >
              {/* Mock Email Message Header */}
              <div
                className={`border-b border-[#F1F5F9] bg-white select-none cursor-default pointer-events-none transition-all duration-200 ${
                  device === "mobile" ? "px-3.5 py-2" : "px-4 py-3"
                }`}
              >
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <span className="font-semibold text-[#1E293B]">To:</span>
                  <span>client@example.com</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#64748B] mt-1">
                  <span className="font-semibold text-[#1E293B]">Subject:</span>
                  <span>Project Proposal & Next Steps</span>
                </div>
              </div>

              {/* Email Sample Text */}
              <div
                className={`text-xs leading-relaxed text-[#475569] select-none cursor-default transition-all duration-200 ${
                  device === "mobile" ? "px-4 pt-3.5 pb-4" : "px-5 pt-5 pb-6"
                }`}
              >
                <div className="pointer-events-none select-none">
                  <p>Hi there,</p>
                  <p className={device === "mobile" ? "mt-1.5" : "mt-2"}>
                    Thank you for your time earlier today. Please find the attached details regarding our project timeline.
                  </p>
                  <p className={device === "mobile" ? "mt-1.5" : "mt-2"}>Let me know if you have any questions!</p>
                  <p className={device === "mobile" ? "mt-2" : "mt-3"}>Best regards,</p>
                </div>

                {/* Rendered Signature HTML in iframe */}
                <div
                  className={`border-t border-slate-100 select-none cursor-default flex items-center justify-center transition-all duration-200 ${
                    device === "mobile" ? "mt-3 pt-3" : "mt-4 pt-4"
                  }`}
                >
                  <SignaturePreviewFrame
                    html={html}
                    aspectRatio={false}
                    minHeight={0}
                    targetWidth={device === "mobile" ? 320 : undefined}
                    onContentSizeChange={handleSignatureSizeChange}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Canvas View Tab */
            <div className="h-full min-h-0 w-full flex items-center justify-center py-4 overflow-auto select-none">
              {data && data.elements && data.elements.length > 0 ? (
                <div
                  className="pointer-events-none select-none"
                  style={{
                    width: `${canvasWidth}px`,
                    height: `${canvasHeight}px`,
                    backgroundColor: theme.bg,
                    border: `1px solid ${theme.border}`,
                    borderRadius: cardRadius,
                    position: "relative",
                    overflow: "hidden",
                    boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
                    userSelect: "none",
                  }}
                >
                  {data.elements.map((el) => (
                    <FreeElementView
                      key={el.id}
                      element={el}
                      data={data}
                      isSelected={false}
                      isColliding={false}
                      isDragging={false}
                      isResizing={false}
                      showEditorOverlays={false}
                      isReadOnly={true}
                      onSelect={() => {}}
                      onStartDrag={() => {}}
                      onStartResize={() => {}}
                      onTextChange={() => {}}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No elements on the canvas
                </div>
              )}
            </div>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
