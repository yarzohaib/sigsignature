"use client";

import { useState, useRef, useEffect } from "react";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import Select from "@/components/ui/Select";
import { toPng } from "html-to-image";
import { getStoredUser } from "@/app/lib/auth";
import {
  SIGNATURE_BACKGROUND_PRESETS,
  type BackgroundColorOption,
} from "./esignatureBackgroundConstants";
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

const getSignatureFontSize = (fontId: string, len: number) => {
  if (fontId === "homemade-apple") {
    if (len <= 8) return "text-3xl sm:text-4xl md:text-5xl";
    if (len <= 14) return "text-2xl sm:text-3xl md:text-4xl";
    if (len <= 20) return "text-xl sm:text-2xl md:text-3xl";
    if (len <= 28) return "text-lg sm:text-xl md:text-2xl";
    return "text-base sm:text-lg md:text-xl";
  }
  if (len <= 8) return "text-5xl sm:text-6xl md:text-7xl";
  if (len <= 14) return "text-4xl sm:text-5xl md:text-6xl";
  if (len <= 20) return "text-3xl sm:text-4xl md:text-5xl";
  if (len <= 28) return "text-2xl sm:text-3xl md:text-4xl";
  return "text-xl sm:text-2xl md:text-3xl";
};

const getGridFontSize = (fontId: string, len: number) => {
  if (fontId === "homemade-apple") {
    if (len <= 10) return "text-lg sm:text-xl md:text-[22px]";
    if (len <= 20) return "text-base sm:text-lg";
    return "text-xs sm:text-sm";
  }
  if (len <= 12) return "text-2xl sm:text-3xl";
  if (len <= 22) return "text-xl sm:text-2xl";
  return "text-base sm:text-lg";
};

const FALLBACK_NAME = "Alex Morgan";

function getLoggedInFullName(): string {
  const user = getStoredUser();
  if (!user) return FALLBACK_NAME;
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || FALLBACK_NAME;
}

export default function TypeSignatureWorkspace({ onSignatureGenerated }: TypeSignatureWorkspaceProps) {
  const [typedName, setTypedName] = useState(FALLBACK_NAME);
  const [activeInput, setActiveInput] = useState(FALLBACK_NAME);

  // Hydrate with the logged-in user's full name after mount (localStorage is client-only)
  useEffect(() => {
    const name = getLoggedInFullName();
    if (name !== FALLBACK_NAME) {
      setTypedName(name);
      setActiveInput(name);
    }
  }, []);
  const [nameError, setNameError] = useState<string | null>(null);
  const [selectedFontId, setSelectedFontId] = useState(SIGNATURE_FONTS[1].id); // Alex Brush
  const [inkColor, setInkColor] = useState(INK_COLORS[0].value);
  const [backgroundType, setBackgroundType] = useState<string>("transparent");
  const [customBgColor, setCustomBgColor] = useState<string>("#FFFFFF");
  const previewCardRef = useRef<HTMLDivElement | null>(null);

  const selectedFont = SIGNATURE_FONTS.find((f) => f.id === selectedFontId) || SIGNATURE_FONTS[0];

  const handleApplyName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = activeInput.trim();
    if (!cleanName) {
      setNameError("Please enter your name (at least 1 character).");
      return;
    }
    setNameError(null);
    setTypedName(cleanName);
    if (onSignatureGenerated) {
      onSignatureGenerated("", cleanName);
    }
  };

  const handleInputChange = (val: string) => {
    // Enforce max 40 characters
    const clampedVal = val.slice(0, 40);
    setActiveInput(clampedVal);
    if (clampedVal.trim().length > 0) {
      setNameError(null);
    }
    const cleanName = clampedVal.trim() || "";
    setTypedName(cleanName);
    if (onSignatureGenerated && cleanName) {
      onSignatureGenerated("", cleanName);
    }
  };

  const handleDownload = async () => {
    if (!typedName.trim()) {
      setNameError("Please enter your name to download your signature.");
      return;
    }
    if (!previewCardRef.current) return;

    try {
      // Ensure fonts are ready before rasterizing
      if (document.fonts) {
        await document.fonts.ready;
      }

      const isTransparent = backgroundType === "transparent";
      const bgFill = isTransparent
        ? undefined
        : backgroundType.startsWith("#")
        ? backgroundType
        : customBgColor;

      // Generate high-resolution export matching the exact rendered preview styling
      const dataUrl = await toPng(previewCardRef.current, {
        pixelRatio: 3, // crisp high DPI
        backgroundColor: bgFill,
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
        Enter Your Electronic{" "}
        <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
          Signature Below
        </span>
      </h2>
      <p
        className="mt-2 text-sm text-slate-500 text-center"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Type your name below to generate your personalized electronic signature.
      </p>

      {/* Name Input Bar */}
      <form onSubmit={handleApplyName} className="mt-8 w-full max-w-xl">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
          <label>Full name</label>
          <span className="text-[11px] text-slate-400">{activeInput.length}/40</span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            maxLength={40}
            value={activeInput}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="e.g. Alex Morgan"
            className={`flex-1 rounded-lg border px-4 py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 outline-hidden bg-white shadow-xs transition ${
              nameError
                ? "border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-400"
                : "border-slate-300 focus:border-[#245FD4] focus:ring-1 focus:ring-[#245FD4]"
            }`}
          />
          <button
            type="submit"
            className="px-7 py-2.5 rounded-lg bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white text-sm font-semibold hover:opacity-95 active:scale-[0.98] transition shadow-xs cursor-pointer"
          >
            Enter
          </button>
        </div>
        {nameError && (
          <p className="mt-1.5 text-xs text-red-600 font-medium animate-in fade-in">
            {nameError}
          </p>
        )}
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
          className={`h-40 sm:h-48 w-full rounded-xl flex items-center justify-center p-4 sm:p-6 select-none overflow-hidden border transition-colors duration-200 ${
            backgroundType === "transparent"
              ? "bg-checkered border-slate-200/60 shadow-2xs"
              : "border-slate-200/80 shadow-2xs"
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
          <span
            className={`${getSignatureFontSize(selectedFont.id, (typedName || "Signature").length)} ${selectedFont.fontClass} leading-relaxed tracking-normal inline-block text-center max-w-full truncate px-3 py-2 antialiased`}
            style={{ color: inkColor, textShadow: "none" }}
            title={typedName || "Signature"}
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

        {/* Background Selector & Color Swatches */}
        <div className="mt-5">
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

          <div className="flex flex-wrap items-center gap-2 mb-3">
            {SIGNATURE_BACKGROUND_PRESETS.map((preset) => {
              const isSelected = backgroundType === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBackgroundType(preset.value)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer select-none ${
                    isSelected
                      ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] font-semibold ring-1 ring-[#245FD4]/30"
                      : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`h-3.5 w-3.5 rounded-full border border-slate-300 shrink-0 ${
                      preset.value === "transparent" ? "bg-checkered" : ""
                    }`}
                    style={{
                      backgroundColor: preset.value === "transparent" ? undefined : preset.value,
                    }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}

            {/* Custom Background Color Picker */}
            <ColorPickerPopover
              value={customBgColor}
              onChange={(hex) => {
                setCustomBgColor(hex);
                setBackgroundType(hex);
              }}
              triggerClassName="group flex items-center gap-1.5 focus:outline-none"
            >
              <div
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer select-none ${
                  backgroundType === customBgColor || backgroundType === "custom"
                    ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] font-semibold ring-1 ring-[#245FD4]/30"
                    : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full overflow-hidden shrink-0 border border-slate-300 block"
                  style={{
                    background: "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                  }}
                />
                <span>Custom</span>
              </div>
            </ColorPickerPopover>
          </div>

          {/* Quick Dropdown Alternative for clean accessibility */}
          <Select
            value={backgroundType}
            onValueChange={(val) => {
              if (val === "custom") {
                setBackgroundType(customBgColor);
              } else {
                setBackgroundType(val);
              }
            }}
            options={[
              ...SIGNATURE_BACKGROUND_PRESETS.map((p) => ({
                value: p.value,
                label: p.label,
              })),
              ...(SIGNATURE_BACKGROUND_PRESETS.some((p) => p.value === backgroundType)
                ? []
                : [
                    {
                      value: backgroundType,
                      label: `Custom (${customBgColor.toUpperCase()})`,
                    },
                  ]),
            ]}
            className="w-full h-10 rounded-xl text-xs sm:text-sm font-medium"
          />
        </div>

        {/* Download signature button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!typedName.trim()}
            className="w-full py-3 rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white text-sm font-semibold tracking-wide transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-95 active:scale-[0.99]"
          >
            <span>Download signature</span>
          </button>
          {!typedName.trim() && (
            <p className="mt-1.5 text-center text-xs text-slate-400">
              Enter your name above to download your signature
            </p>
          )}
        </div>
      </div>

      {/* Handwriting Styles Grid */}
      <div className="mt-12 sm:mt-14 w-full max-w-3xl">
        <h3
          className="font-heading text-xl sm:text-2xl font-bold text-slate-900 text-center tracking-tight mb-6"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          Choose Your{" "}
          <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
            Handwriting
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SIGNATURE_FONTS.map((item) => {
            const isSelected = selectedFontId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedFontId(item.id)}
                className={`relative rounded-xl border px-4 py-3 text-center transition-all bg-white flex items-center justify-center min-h-[104px] sm:h-28 cursor-pointer overflow-hidden ${
                  isSelected
                    ? "border-[#245FD4] ring-2 ring-[#245FD4]/20 shadow-sm"
                    : "border-slate-200 hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                <span
                  className={`${getGridFontSize(item.id, (typedName || "Signature").length)} ${item.fontClass} transition-colors max-w-full truncate px-2 py-2 leading-relaxed block`}
                  style={{ color: isSelected ? inkColor : "#0f172a" }}
                  title={typedName || "Signature"}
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
