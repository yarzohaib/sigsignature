"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import SignaturePreviewFrame from "./SignaturePreviewFrame";
import { StudioSignatureData } from "@/types/studio";
import { THEME_PRESETS, getShapeBorderRadius } from "@/lib/studio/shared";
import FreeElementView from "./FreeElementView";

import ScrollLock from "@/components/common/ScrollLock";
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
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [lockedModalHeight, setLockedModalHeight] = useState<number | null>(null);
  const modalDialogRef = useRef<HTMLDivElement | null>(null);
  const emailBodyRef = useRef<HTMLDivElement | null>(null);
  const hasLockedRef = useRef(false);
  // Inner width of the email body, so the signature never renders wider than the card (narrow phones).
  const [emailBodyWidth, setEmailBodyWidth] = useState(0);
  // Canvas tab: available width, used to scale a 600px canvas down on phones.
  const canvasAreaRef = useRef<HTMLDivElement | null>(null);
  const [canvasAreaWidth, setCanvasAreaWidth] = useState(0);

  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!isOpen || activeTab !== "canvas" || !el || typeof ResizeObserver === "undefined") return;
    const update = () => setCanvasAreaWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, activeTab]);

  useEffect(() => {
    const el = emailBodyRef.current;
    if (!isOpen || !el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const cs = window.getComputedStyle(el);
      const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      setEmailBodyWidth(inner > 0 ? Math.floor(inner) : 0);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isOpen, activeTab]);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px), (hover: none) and (pointer: coarse)");
    const updateViewport = () => setIsMobileViewport(mobileQuery.matches);
    updateViewport();
    mobileQuery.addEventListener("change", updateViewport);
    return () => mobileQuery.removeEventListener("change", updateViewport);
  }, []);

  // Reset the locked height and device whenever the content, open state or
  // viewport changes. Done during render (not in an effect) to avoid a cascading re-render.
  const [resetDeps, setResetDeps] = useState({ html, isOpen, isMobileViewport });
  if (
    resetDeps.html !== html ||
    resetDeps.isOpen !== isOpen ||
    resetDeps.isMobileViewport !== isMobileViewport
  ) {
    setResetDeps({ html, isOpen, isMobileViewport });
    setLockedModalHeight(null);
    setDevice(isMobileViewport ? "mobile" : "desktop");
  }

  useEffect(() => {
    hasLockedRef.current = false;
  }, [html, isOpen, isMobileViewport]);

  const handleSignatureSizeChange = useCallback(
    (size: { width: number; height: number }) => {
      if (hasLockedRef.current || device !== "desktop" || size.height <= 0) return;

      const scale = size.width > 520 ? 520 / size.width : 1;
      const signatureScaledHeight = Math.ceil(size.height * scale);

      requestAnimationFrame(() => {
        if (modalDialogRef.current && !hasLockedRef.current) {
          const dialogEl = modalDialogRef.current;
          const emailBodyEl = emailBodyRef.current;
          let naturalHeight = 387 + signatureScaledHeight;

          if (emailBodyEl) {
            const chromeHeight =
              dialogEl.offsetHeight > 0 && emailBodyEl.clientHeight > 0
                ? dialogEl.offsetHeight - emailBodyEl.clientHeight
                : 182;
            const measuredNatural = emailBodyEl.scrollHeight + chromeHeight;
            if (measuredNatural > naturalHeight) {
              naturalHeight = measuredNatural;
            }
          }

          const maxAllowed = Math.floor(window.innerHeight * 0.9);
          const targetHeight = Math.min(naturalHeight, maxAllowed);
          if (targetHeight > 0) {
            setLockedModalHeight((prev) =>
              prev ? Math.max(prev, targetHeight) : targetHeight
            );
          }
        }
      });
    },
    [device]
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

  const canvasWidth = data?.canvas?.width || 600;
  const canvasHeight = data?.canvas?.height || 200;
  const themeKey = data?.design?.theme || "corporate";
  const theme = THEME_PRESETS[themeKey] || THEME_PRESETS.corporate;
  const shape = data?.design?.shape || "rounded";
  const cardRadius = getShapeBorderRadius(shape, "card", canvasHeight);
  const canvasScale =
    canvasAreaWidth > 0 && canvasAreaWidth < canvasWidth ? canvasAreaWidth / canvasWidth : 1;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="preview-signature-backdrop"
          className="fixed inset-0 modal-overlay z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <ScrollLock />
          <motion.div
            key="preview-signature-dialog"
            ref={modalDialogRef}
            className="modal-panel flex max-h-[90vh] w-full max-w-[850px] flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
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
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 pr-10 sm:flex-nowrap sm:pr-0">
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
              <div className={`flex items-center rounded-xl bg-slate-200/70 p-1 justify-center ${isMobileViewport ? "w-full" : "flex-1 sm:flex-none"}`}>
                {!isMobileViewport && (
                  <button
                    type="button"
                    onClick={() => {
                      hasLockedRef.current = true;
                      setDevice("desktop");
                    }}
                    className={`max-md:hidden [@media(hover:none)_and_(pointer:coarse)]:hidden flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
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
                )}

                <button
                  type="button"
                  onClick={() => {
                    hasLockedRef.current = true;
                    setDevice("mobile");
                  }}
                  className={`${isMobileViewport ? "flex-1" : "flex-1 sm:flex-none"} flex items-center justify-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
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
        <div className="min-h-0 flex-1 overflow-hidden bg-[#F8FAFC] flex justify-center items-stretch p-4 sm:p-6 select-none">
          {activeTab === "email" ? (
            <div
              className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs select-none cursor-default"
              style={{
                maxWidth: device === "desktop" ? "600px" : "360px",
                transition: "max-width 300ms cubic-bezier(0.16, 1, 0.3, 1)",
                willChange: "max-width",
                userSelect: "none",
              }}
            >
              {/* Mock Email Message Header */}
              <div className="shrink-0 border-b border-[#F1F5F9] bg-white px-4 py-3 select-none cursor-default pointer-events-none">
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
                ref={emailBodyRef}
                className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6 text-xs leading-relaxed text-[#475569] select-none cursor-default"
              >
                <div className="pointer-events-none select-none">
                  <p>Hi there,</p>
                  <p className="mt-2">
                    Thank you for your time earlier today.
                  </p>
                  <p className="mt-1">
                    Attached are the project timeline details.
                  </p>
                  <p className="mt-2">Let me know if you have any questions!</p>
                  <p className="mt-3">Best regards,</p>
                </div>

                {/* Rendered Signature HTML in iframe */}
                <div className="mt-4 pt-4 border-t border-slate-100 select-none cursor-default flex items-center justify-center">
                  <SignaturePreviewFrame
                    html={html}
                    aspectRatio={false}
                    minHeight={0}
                    targetWidth={Math.min(
                      device === "mobile" ? 316 : 520,
                      emailBodyWidth > 0 ? emailBodyWidth : Number.POSITIVE_INFINITY
                    )}
                    onContentSizeChange={handleSignatureSizeChange}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Canvas View Tab */
            <div
              ref={canvasAreaRef}
              className="h-full min-h-0 w-full flex items-center justify-center py-4 overflow-auto select-none"
            >
              {data && data.elements && data.elements.length > 0 ? (
                /* Scaled box keeps the layout size equal to the visual size, so nothing is cut off on phones */
                <div
                  className="shrink-0"
                  style={{
                    width: `${Math.floor(canvasWidth * canvasScale)}px`,
                    height: `${Math.floor(canvasHeight * canvasScale)}px`,
                  }}
                >
                <div
                  className="pointer-events-none select-none"
                  style={{
                    transform: canvasScale < 1 ? `scale(${canvasScale})` : undefined,
                    transformOrigin: "top left",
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
