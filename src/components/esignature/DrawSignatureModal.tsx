"use client";

import { useState, useRef, useEffect, useCallback } from "react";

import ScrollLock from "@/components/common/ScrollLock";
export type DrawingColor = "#022977" | "#245FD4" | "#0F172A" | "#10B981" | "#DC2626";

export default function DrawSignatureModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState<DrawingColor>("#022977");
  const [lineWidth, setLineWidth] = useState(3);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Initialize canvas
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Support Retina displays
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
  }, [isOpen, color, lineWidth]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setHasDrawn(true);

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const downloadSignature = (format: "png" | "jpg") => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (format === "png") {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "signature.png";
      a.click();
    } else {
      // Create off-screen canvas with white background for JPG
      const offscreen = document.createElement("canvas");
      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, offscreen.width, offscreen.height);
      ctx.drawImage(canvas, 0, 0);
      const dataUrl = offscreen.toDataURL("image/jpeg", 0.95);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "signature.jpg";
      a.click();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <ScrollLock />
      <div className="modal-panel-scroll relative w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-heading text-xl font-bold text-slate-900">
              Draw Signature
            </h3>
            <p className="font-body text-xs text-slate-500 mt-0.5">
              Draw with your mouse, trackpad, or touch screen.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Canvas Area with smooth border and grid guide */}
        <div className="relative mt-5 rounded-2xl border-2 border-dashed border-slate-200 bg-[#F8FAFC] overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="h-[220px] w-full cursor-crosshair touch-none"
          />
          {!hasDrawn && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 font-body">
              Sign here with your finger or mouse cursor
            </div>
          )}
        </div>

        {/* Toolbar: Color picker, stroke width, Clear */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-body text-xs text-slate-500 font-medium">Color:</span>
            {(["#022977", "#245FD4", "#0F172A", "#10B981", "#DC2626"] as DrawingColor[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`h-6 w-6 rounded-full transition-transform ${
                  color === c ? "ring-2 ring-offset-2 ring-brand scale-110" : "hover:scale-105"
                }`}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={clearCanvas}
              className="text-xs font-semibold text-slate-500 hover:text-red-600 transition cursor-pointer"
            >
              Clear Canvas
            </button>
          </div>
        </div>

        {/* Actions: Download Transparent PNG or White JPG */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!hasDrawn}
            onClick={() => downloadSignature("jpg")}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-[#245FD4] text-xs font-semibold text-[#245FD4] hover:bg-blue-50 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Download JPG
          </button>
          <button
            type="button"
            disabled={!hasDrawn}
            onClick={() => downloadSignature("png")}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] text-xs font-semibold text-white shadow-xs hover:opacity-95 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Download Transparent PNG
          </button>
        </div>
      </div>
    </div>
  );
}
