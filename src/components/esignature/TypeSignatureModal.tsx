"use client";

import { useState, useEffect } from "react";
import { getStoredUser } from "@/app/lib/auth";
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

import ScrollLock from "@/components/common/ScrollLock";
const TYPE_STYLES = [
  { id: "great-vibes", name: "Cursive Script", fontClass: fontGreatVibes.className },
  { id: "alex-brush", name: "Executive Signature", fontClass: fontAlexBrush.className },
  { id: "dancing-script", name: "Modern Casual", fontClass: fontDancingScript.className },
  { id: "sacramento", name: "Elegant Handwriting", fontClass: fontSacramento.className },
  { id: "allura", name: "Fluid Cursive", fontClass: fontAllura.className },
  { id: "parisienne", name: "Classic French", fontClass: fontParisienne.className },
  { id: "caveat", name: "Natural Flow", fontClass: fontCaveat.className },
  { id: "homemade-apple", name: "Pen & Ink", fontClass: fontHomemadeApple.className },
];

const FALLBACK_NAME = "Alex Morgan";

function getLoggedInFullName(): string {
  const user = getStoredUser();
  if (!user) return FALLBACK_NAME;
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || FALLBACK_NAME;
}

export default function TypeSignatureModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [typedName, setTypedName] = useState(FALLBACK_NAME);
  const [selectedStyle, setSelectedStyle] = useState(TYPE_STYLES[0].id);
  const [color, setColor] = useState("#022977");

  // Hydrate with the logged-in user's full name after mount
  useEffect(() => {
    const name = getLoggedInFullName();
    if (name !== FALLBACK_NAME) {
      setTypedName(name);
    }
  }, []);

  const downloadTypedAsPng = () => {
    // Render text to canvas to export transparent PNG
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Set font based on selected style
    let fontName = "cursive";
    if (selectedStyle === "great-vibes") fontName = "var(--font-great-vibes), cursive";
    else if (selectedStyle === "alex-brush") fontName = "var(--font-alex-brush), cursive";
    else if (selectedStyle === "dancing-script") fontName = "var(--font-dancing-script), cursive";
    else if (selectedStyle === "sacramento") fontName = "var(--font-sacramento), cursive";
    else if (selectedStyle === "allura") fontName = "var(--font-allura), cursive";
    else if (selectedStyle === "parisienne") fontName = "var(--font-parisienne), cursive";
    else if (selectedStyle === "caveat") fontName = "var(--font-caveat), cursive";
    else if (selectedStyle === "homemade-apple") fontName = "var(--font-homemade-apple), cursive";

    ctx.font = `64px ${fontName}`;
    ctx.fillText(typedName || "Signature", 300, 100);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `${(typedName || "signature").toLowerCase().replace(/\s+/g, "-")}-signature.png`;
    a.click();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <ScrollLock />
      <div className="modal-panel-scroll relative w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-heading text-xl font-bold text-slate-900">
              Type Your Signature
            </h3>
            <p className="font-body text-xs text-slate-500 mt-0.5">
              Enter your name and pick from elegant, natural handwriting fonts.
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

        {/* Input box */}
        <div className="mt-5">
          <label className="block font-heading text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
            Enter your name
          </label>
          <input
            type="text"
            value={typedName}
            onChange={(e) => setTypedName(e.target.value)}
            placeholder="Type your name..."
            className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-[#F8FAFC] text-slate-900 font-medium focus:border-brand focus:bg-white focus:outline-none transition shadow-2xs"
          />
        </div>

        {/* Font Color Picker */}
        <div className="mt-4 flex items-center gap-2">
          <span className="font-body text-xs text-slate-500 font-medium">Ink color:</span>
          {["#022977", "#245FD4", "#0F172A", "#10B981", "#DC2626"].map((c) => (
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

        {/* Font Style Cards Grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
          {TYPE_STYLES.map((style) => {
            const isSelected = selectedStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setSelectedStyle(style.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#245FD4] bg-[#F0F6FF] shadow-xs"
                    : "border-slate-200 bg-[#F8FAFC] hover:border-slate-300 hover:bg-white"
                }`}
              >
                <span className="block text-[11px] font-heading font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  {style.name}
                </span>
                <span
                  className={`block ${style.id === "homemade-apple" ? "text-lg sm:text-xl" : "text-2xl"} truncate py-1.5 leading-relaxed ${style.fontClass}`}
                  style={{ color }}
                >
                  {typedName || "Signature"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Modal Actions */}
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
            disabled={!typedName.trim()}
            onClick={downloadTypedAsPng}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#245FD4] to-[#022977] text-xs font-semibold text-white shadow-xs hover:opacity-95 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Download Transparent PNG
          </button>
        </div>
      </div>
    </div>
  );
}
