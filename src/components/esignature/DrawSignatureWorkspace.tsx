"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import {
  SIGNATURE_BACKGROUND_PRESETS,
  type BackgroundColorOption,
} from "./esignatureBackgroundConstants";

export const DRAW_INK_COLORS: { label: string; value: string; showFrom?: string }[] = [
  { label: "Midnight blue", value: "#002B77" },
  { label: "Black", value: "#000000" },
  { label: "Royal blue", value: "#245FD4" },
  { label: "Forest green", value: "#2D6A4F" },
  { label: "Burgundy", value: "#782828" },
  // Shown only when the row is wide enough (container width), so the row always
  // fills its width and Custom lines up under the selected color name.
  { label: "Charcoal", value: "#374151", showFrom: "hidden @[300px]:block" },
  { label: "Deep purple", value: "#4C1D95", showFrom: "hidden @[380px]:block" },
  { label: "Teal", value: "#0F766E", showFrom: "hidden @[380px]:block" },
  { label: "Sepia", value: "#5C3A21", showFrom: "hidden @[420px]:block" },
  { label: "Crimson", value: "#B91C1C", showFrom: "hidden @[460px]:block" },
];

interface DrawSignatureWorkspaceProps {
  onSignatureGenerated?: (dataUrl: string) => void;
}

export default function DrawSignatureWorkspace({ onSignatureGenerated }: DrawSignatureWorkspaceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [inkColor, setInkColor] = useState(DRAW_INK_COLORS[0].value);
  const [penType, setPenType] = useState<"natural" | "fine" | "bold">("natural");
  const [strokeWidth, setStrokeWidth] = useState(3);
  // Smooth slider: internal 1–100 continuous value mapped to Low/Medium/High label
  const [smoothValue, setSmoothValue] = useState(50); // 50 = Medium
  const [backgroundType, setBackgroundType] = useState<string>("transparent");
  const [customBgColor, setCustomBgColor] = useState<string>("#FFFFFF");
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [strokeCount, setStrokeCount] = useState(0);

  const smoothLevel = smoothValue < 34 ? "Low" : smoothValue < 67 ? "Medium" : "High";

  // Setup canvas size
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = window.devicePixelRatio || 1;

    // Save existing contents if resizing
    let existingData: ImageData | null = null;
    if (canvas.width > 0 && canvas.height > 0) {
      try {
        existingData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      } catch {
        // ignore
      }
    }

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (existingData) {
      try {
        ctx.putImageData(existingData, 0, 0);
      } catch {
        // ignore
      }
    } else {
      // Save initial blank state
      const initialSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      setHistory([initialSnapshot]);
      setHistoryIndex(0);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const observer = canvas ? new ResizeObserver(() => setupCanvas()) : null;
    if (canvas && observer) observer.observe(canvas);
    setupCanvas();
    window.addEventListener("resize", setupCanvas);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", setupCanvas);
    };
  }, [setupCanvas]);

  // Adjust pen preset
  const handlePenTypeChange = (type: "natural" | "fine" | "bold") => {
    setPenType(type);
    if (type === "fine") setStrokeWidth(2);
    else if (type === "natural") setStrokeWidth(3);
    else if (type === "bold") setStrokeWidth(5);
  };

  const saveHistorySnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(snapshot);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const newIdx = historyIndex - 1;
    ctx.putImageData(history[newIdx], 0, 0);
    setHistoryIndex(newIdx);
    setStrokeCount((c) => Math.max(0, c - 1));
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const newIdx = historyIndex + 1;
    ctx.putImageData(history[newIdx], 0, 0);
    setHistoryIndex(newIdx);
    setStrokeCount((c) => c + 1);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
    saveHistorySnapshot();
  };

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    if (!rect.width || !rect.height) return { x: 0, y: 0 };

    // getBoundingClientRect includes temporary Motion/layout transforms. Map
    // the pointer back to the canvas's untransformed CSS coordinate space.
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.clientWidth,
      y: ((clientY - rect.top) / rect.height) * canvas.clientHeight,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setStrokeCount((c) => c + 1);
    const { x, y } = getCoordinates(e);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveHistorySnapshot();

    // Auto-sync drawn signature to parent so PDF Signer gets it immediately
    const canvas = canvasRef.current;
    if (canvas && onSignatureGenerated) {
      try {
        const dataUrl = canvas.toDataURL(backgroundType === "white" ? "image/jpeg" : "image/png");
        onSignatureGenerated(dataUrl);
      } catch {
        // ignore
      }
    }
  };

  const handleDownload = () => {
    if (strokeCount === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext("2d");
    if (!expCtx) return;

    const isTransparent = backgroundType === "transparent";
    const bgFill = isTransparent ? null : (backgroundType.startsWith("#") ? backgroundType : customBgColor);

    if (bgFill) {
      expCtx.fillStyle = bgFill;
      expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    }

    expCtx.drawImage(canvas, 0, 0);
    const dataUrl = exportCanvas.toDataURL(isTransparent ? "image/png" : "image/png");

    if (onSignatureGenerated) {
      onSignatureGenerated(dataUrl);
    }

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `handwritten-signature.png`;
    a.click();
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      {/* Title */}
      <h2
        className="font-heading text-3xl sm:text-4xl lg:text-[40px] font-semibold text-slate-900 text-center tracking-tight"
        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
      >
        Draw Your{" "}
        <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
          Signature
        </span>
      </h2>
      <p
        className="mt-2 text-sm text-slate-500 text-center"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Use your mouse, trackpad, or touchscreen. We&apos;ll help keep your lines smooth.
      </p>

      {/* Drawing Canvas Container */}
      <div className="mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        {/* Canvas Toolbar header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs">
          <span className="font-semibold text-slate-700">Your canvas</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Undo"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2m-15-7l4-4m-4 4l4 4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Redo"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 00-5 5v2m15-7l-4-4m4 4l-4 4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={strokeCount === 0}
              className="text-slate-500 hover:text-red-600 disabled:opacity-30 disabled:cursor-not-allowed transition font-medium"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Interactive Canvas area */}
        <div
          className={`relative mt-3 h-52 sm:h-64 w-full rounded-xl border border-slate-200/90 overflow-hidden cursor-crosshair touch-none transition-colors duration-200 ${
            backgroundType === "transparent" ? "bg-checkered" : ""
          }`}
          style={{
            backgroundColor:
              backgroundType === "transparent"
                ? undefined
                : backgroundType.startsWith("#")
                ? backgroundType
                : customBgColor,
          }}
        >
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="w-full h-full block"
          />
        </div>
        <p className="mt-2 text-[11px] text-slate-400 text-left">
          Draw naturally. There&apos;s no need to get it perfect the first time.
        </p>
      </div>

      {/* Fine-tune your pen card */}
      <div className="mt-6 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs">
        <h3 className="font-heading text-base font-bold text-slate-900 mb-4">
          Fine-tune your pen
        </h3>

        {/* Ink Color Row */}
        <div className="mb-5 text-xs">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <span className="font-medium text-slate-500">Ink color</span>
            <span className="font-medium text-slate-400 capitalize">
              {DRAW_INK_COLORS.find((c) => c.value === inkColor)?.label || "Custom"}
            </span>
          </div>
          <div className="@container">
          <div className="flex items-center justify-between gap-2">
            {DRAW_INK_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setInkColor(c.value)}
                className={`h-5 w-5 shrink-0 rounded-full transition-transform cursor-pointer min-[360px]:h-6 min-[360px]:w-6 ${c.showFrom ?? ""} ${
                  inkColor === c.value ? "ring-2 ring-offset-2 ring-[#002B77]" : "hover:scale-105"
                }`}
                style={{ backgroundColor: c.value }}
                title={c.label}
                aria-label={`Ink color ${c.label}`}
                aria-pressed={inkColor === c.value}
              />
            ))}

            <span className="h-5 w-px shrink-0 bg-slate-200" aria-hidden="true" />

            {/* Custom ink color: separated from the presets as its own pill */}
            <ColorPickerPopover
              value={inkColor}
              onChange={setInkColor}
              triggerClassName={`group flex h-7 items-center gap-1.5 rounded-full border bg-white pl-1 pr-2.5 min-[360px]:h-8 min-[360px]:pr-3 text-[11px] font-medium transition focus:outline-none cursor-pointer ${
                DRAW_INK_COLORS.some((c) => c.value === inkColor)
                  ? "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-800"
                  : "border-[#245FD4] text-[#245FD4] ring-1 ring-[#245FD4]/30"
              }`}
            >
              <span
                className="block h-5 w-5 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200 min-[360px]:h-6 min-[360px]:w-6"
                style={{
                  background: "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                }}
                title="Custom color"
              />
              <span>Custom</span>
            </ColorPickerPopover>
          </div>
          </div>
        </div>

        {/* Pen Type Pill Selector */}
        <div className="mb-5">
          <label className="block text-xs font-medium text-slate-500 mb-2">
            Pen Type
          </label>
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(["Natural", "Fine", "Bold"] as const).map((type) => {
              const lower = type.toLowerCase() as "natural" | "fine" | "bold";
              const isSelected = penType === lower;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handlePenTypeChange(lower)}
                  className={`px-4 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stroke Width Slider */}
        <div className="mb-5">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <label className="font-medium text-slate-500">Stroke width</label>
            <span className="text-slate-600 font-semibold">{Math.round(strokeWidth)} px</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            className="w-full accent-[#002B77] h-1.5 bg-slate-100 rounded-lg cursor-pointer"
          />
        </div>

        {/* Smooth Slider */}
        <div className="mb-5">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <label className="font-medium text-slate-500">Smooth</label>
            <span className="text-slate-600 font-semibold">{smoothLevel}</span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            value={smoothValue}
            onChange={(e) => setSmoothValue(Number(e.target.value))}
            className="w-full accent-[#002B77] h-1.5 bg-slate-100 rounded-lg cursor-pointer"
          />
        </div>

        {/* Background Selector & Color Swatches */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs mb-2">
            <label className="font-medium text-slate-500">Background</label>
            <span className="text-slate-400 font-medium">
              {backgroundType === "transparent"
                ? "Transparent"
                : backgroundType === "custom"
                ? `Custom (${customBgColor.toUpperCase()})`
                : SIGNATURE_BACKGROUND_PRESETS.find((p) => p.value === backgroundType)?.label ||
                  backgroundType.toUpperCase()}
            </span>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SIGNATURE_BACKGROUND_PRESETS.map((preset) => {
              const isSelected = backgroundType === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBackgroundType(preset.value)}
                  className={`flex h-9 w-full min-w-0 items-center gap-1.5 rounded-lg border px-2 text-xs min-[360px]:gap-2 min-[360px]:px-3 font-medium transition cursor-pointer select-none ${
                    isSelected
                      ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] font-semibold ring-1 ring-[#245FD4]/30"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full border border-slate-300 shrink-0 ${
                      preset.value === "transparent" ? "bg-checkered" : ""
                    }`}
                    style={{
                      backgroundColor: preset.value === "transparent" ? undefined : preset.value,
                    }}
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}

            {/* Custom Background Color Picker */}
            <ColorPickerPopover
              value={customBgColor}
              onChange={(hex) => {
                setCustomBgColor(hex);
                setBackgroundType("custom");
              }}
              className="w-full"
              triggerClassName="group flex w-full focus:outline-none"
            >
              <div
                className={`flex h-9 w-full min-w-0 items-center gap-1.5 rounded-lg border px-2 text-xs min-[360px]:gap-2 min-[360px]:px-3 font-medium transition cursor-pointer select-none ${
                  backgroundType === "custom"
                    ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] font-semibold ring-1 ring-[#245FD4]/30"
                    : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full overflow-hidden shrink-0 border border-slate-300 block"
                  style={{
                    background: "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                  }}
                />
                <span>Custom</span>
              </div>
            </ColorPickerPopover>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            type="button"
            onClick={() => handlePenTypeChange(penType === "bold" ? "natural" : "bold")}
            className="w-full sm:w-1/2 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold transition"
          >
            Advanced pen style
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={strokeCount === 0}
            className="w-full sm:w-1/2 py-2.5 rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white text-xs sm:text-sm font-semibold tracking-wide transition shadow-md active:scale-[0.99] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-95"
          >
            Download signature
          </button>
        </div>
        {strokeCount === 0 && (
          <p className="mt-2 text-center text-xs text-slate-400">
            Draw your signature on the canvas to enable download
          </p>
        )}
      </div>
    </div>
  );
}
