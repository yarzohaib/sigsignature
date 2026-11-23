"use client";

import { useState, useRef } from "react";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import { toPng } from "html-to-image";
import {
  fontGreatVibes,
  fontDancingScript,
  fontAlexBrush,
  fontSacramento,
  fontAllura,
  fontParisienne,
  fontCaveat,
  fontHomemadeApple,
} from "@/lib/fonts/signatureFonts";

export const SIGNATURE_FONTS = [
  { id: "great-vibes", name: "Cursive Script", fontClass: fontGreatVibes.className, fontVar: "var(--font-great-vibes), cursive" },
  { id: "alex-brush", name: "Executive Signature", fontClass: fontAlexBrush.className, fontVar: "var(--font-alex-brush), cursive" },
  { id: "dancing-script", name: "Modern Casual", fontClass: fontDancingScript.className, fontVar: "var(--font-dancing-script), cursive" },
  { id: "sacramento", name: "Elegant Handwriting", fontClass: fontSacramento.className, fontVar: "var(--font-sacramento), cursive" },
  { id: "allura", name: "Fluid Cursive", fontClass: fontAllura.className, fontVar: "var(--font-allura), cursive" },
  { id: "parisienne", name: "Classic French", fontClass: fontParisienne.className, fontVar: "var(--font-parisienne), cursive" },
  { id: "caveat", name: "Natural Flow", fontClass: fontCaveat.className, fontVar: "var(--font-caveat), cursive" },
  { id: "homemade-apple", name: "Pen & Ink", fontClass: fontHomemadeApple.className, fontVar: "var(--font-homemade-apple), cursive" },
];

export const INK_COLORS = [
  { label: "Midnight blue", value: "#002B77" },
  { label: "Black", value: "#000000" },
  { label: "Royal blue", value: "#245FD4" },
  { label: "Forest green", value: "#2D6A4F" },
  { label: "Burgundy", value: "#782828" },
];

interface TypeSignatureWorkspaceProps {
  onSignatureGenerated?: (dataUrl: string, name: string) => void;
}

export default function TypeSignatureWorkspace({ onSignatureGenerated }: TypeSignatureWorkspaceProps) {
  const [typedName, setTypedName] = useState("Alex Morgan");
  const [activeInput, setActiveInput] = useState("Alex Morgan");
  const [selectedFontId, setSelectedFontId] = useState(SIGNATURE_FONTS[1].id); // Alex Brush
  const [inkColor, setInkColor] = useState(INK_COLORS[0].value);
  const [backgroundType, setBackgroundType] = useState<"transparent" | "white">("transparent");
  const previewCardRef = useRef<HTMLDivElement | null>(null);

  const selectedFont = SIGNATURE_FONTS.find((f) => f.id === selectedFontId) || SIGNATURE_FONTS[0];

  const handleApplyName = (e: React.FormEvent) => {
    e.preventDefault();
    setTypedName(activeInput.trim() || "Alex Morgan");
  };

  const handleDownload = async () => {
    if (!previewCardRef.current) return;

    try {
      // Ensure fonts are ready before rasterizing
      if (document.fonts) {
        await document.fonts.ready;
      }

      // Generate high-resolution export matching the exact rendered preview styling
      const dataUrl = await toPng(previewCardRef.current, {
        pixelRatio: 3, // crisp high DPI
        backgroundColor: backgroundType === "white" ? "#ffffff" : undefined,
      });

      if (onSignatureGenerated) {
        onSignatureGenerated(dataUrl, typedName);
      }

      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${(typedName || "signature").toLowerCase().replace(/\s+/g, "-")}-signature.png`;
      a.click();
    } catch (err) {
      console.error("Failed to export signature image:", err);
      // Fallback using direct HTML canvas if needed
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      {/* Title */}
      <h2
        className="font-heading text-3xl sm:text-4xl lg:text-[40px] font-semibold text-slate-900 text-center tracking-tight"
        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
      >
        Enter Your Electronic <span className="text-[#002B77]">Signature Below</span>
      </h2>
      <p
        className="mt-2 text-sm text-slate-500 text-center"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Type your name below to generate your personalized electronic signature.
      </p>

      {/* Name Input Bar */}
      <form onSubmit={handleApplyName} className="mt-8 w-full max-w-xl">
        <label className="block text-xs font-medium text-slate-600 mb-1.5">
          Full name
        </label>
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={activeInput}
            onChange={(e) => setActiveInput(e.target.value)}
            placeholder="Alex Morgan"
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-[#002B77] focus:ring-1 focus:ring-[#002B77] outline-hidden bg-white shadow-xs"
          />
          <button
            type="submit"
            className="px-7 py-2.5 rounded-lg bg-[#002B77] text-white text-sm font-semibold hover:bg-[#00205b] active:scale-[0.98] transition shadow-xs"
          >
            Enter
          </button>
        </div>
      </form>

      {/* Main Make it yours Preview Box */}
      <div className="mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs">
        <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider mb-2 font-medium">
          <span>Make it yours</span>
          <span>Live preview</span>
        </div>

        {/* Live Signature Canvas Card */}
        <div
          ref={previewCardRef}
          className={`h-40 sm:h-48 w-full rounded-xl flex items-center justify-center p-6 transition-colors select-none ${
            backgroundType === "white" ? "bg-white border border-slate-100" : "bg-transparent"
          }`}
        >
          <span
            className={`text-5xl sm:text-6xl md:text-7xl ${selectedFont.fontClass} transition-all duration-150 leading-tight tracking-normal inline-block text-center`}
            style={{ color: inkColor }}
          >
            {typedName || "Signature"}
          </span>
        </div>

        {/* Ink Color Selector */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium">Ink color</span>
            <div className="flex items-center gap-2">
              {INK_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setInkColor(c.value)}
                  className={`h-5 w-5 rounded-full transition-transform ${
                    inkColor === c.value ? "ring-2 ring-offset-2 ring-[#002B77] scale-110" : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                />
              ))}

              {/* Rainbow / Custom Button with custom Popover */}
              <ColorPickerPopover
                value={inkColor}
                onChange={setInkColor}
                triggerClassName="group flex items-center gap-1.5 focus:outline-none"
              >
                <span
                  className="relative h-5 w-5 rounded-full overflow-hidden transition-transform group-hover:scale-105 ring-1 ring-slate-200 block"
                  style={{
                    background: "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                  }}
                  title="Custom color"
                />
                <span className="text-[11px] text-slate-500 group-hover:text-slate-800 transition font-medium">
                  + Custom
                </span>
              </ColorPickerPopover>
            </div>
          </div>

          <span className="text-slate-400 capitalize">
            {INK_COLORS.find((c) => c.value === inkColor)?.label || "Custom"}
          </span>
        </div>

        {/* Background Selector */}
        <div className="mt-5">
          <label className="block text-xs font-medium text-slate-500 mb-1.5">
            Background
          </label>
          <div className="relative">
            <select
              value={backgroundType}
              onChange={(e) => setBackgroundType(e.target.value as "transparent" | "white")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-700 outline-hidden focus:border-[#002B77] focus:ring-1 focus:ring-[#002B77]"
            >
              <option value="transparent">Transparent</option>
              <option value="white">White</option>
            </select>
          </div>
        </div>

        {/* Download signature button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-3 rounded-xl bg-[#002B77] hover:bg-[#00205b] text-white text-sm font-semibold tracking-wide transition shadow-md active:scale-[0.99] flex items-center justify-center gap-2"
          >
            <span>Download signature</span>
          </button>
        </div>
      </div>

      {/* Handwriting Styles Grid */}
      <div className="mt-12 sm:mt-14 w-full max-w-3xl">
        <h3
          className="font-heading text-xl sm:text-2xl font-bold text-slate-900 text-center tracking-tight mb-6"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          Choose Your <span className="text-[#002B77]">Handwriting</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SIGNATURE_FONTS.map((item) => {
            const isSelected = selectedFontId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedFontId(item.id)}
                className={`relative rounded-xl border p-5 text-center transition-all bg-white flex items-center justify-center h-24 ${
                  isSelected
                    ? "border-[#002B77] ring-2 ring-[#002B77]/20 shadow-sm"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                <span
                  className={`text-2xl sm:text-3xl ${item.fontClass} transition-colors`}
                  style={{ color: isSelected ? inkColor : "#0f172a" }}
                >
                  {typedName || "Signature"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
