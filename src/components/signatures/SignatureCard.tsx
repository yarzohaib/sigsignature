"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { SavedSignature } from "@/types/signature";
import SavedSignatureThumbnail from "./SavedSignatureThumbnail";

import ScrollLock from "@/components/common/ScrollLock";
interface SignatureCardProps {
  signature: SavedSignature;
  onEdit: (id: string) => void;
  onDuplicate: (id: string) => void;
  onExport: (id: string) => void;
  onDelete: (signature: SavedSignature) => void;
  onCopyToTeam?: (signature: SavedSignature) => void;
  onPreview?: (signature: SavedSignature) => void;
  onPushToGmail?: (signature: SavedSignature) => void;
  onPushToZoho?: (signature: SavedSignature) => void;
  onRemoveFromGmail?: (signature: SavedSignature) => void;
  onRemoveFromZoho?: (signature: SavedSignature) => void;
  isPublishedToGmail?: boolean;
  isPublishedToZoho?: boolean;
  isGmailConnected?: boolean;
  isZohoConnected?: boolean;
}

export default function SignatureCard({
  signature,
  onEdit,
  onDuplicate,
  onExport,
  onDelete,
  onCopyToTeam,
  onPreview,
  onPushToGmail,
  onPushToZoho,
  onRemoveFromGmail,
  onRemoveFromZoho,
  isPublishedToGmail = false,
  isPublishedToZoho = false,
  isGmailConnected,
  isZohoConnected,
}: SignatureCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function handleToggleMenu() {
    if (!menuOpen && menuBtnRef.current) {
      const rect = menuBtnRef.current.getBoundingClientRect();
      const menuWidth = 256; // matches w-64 (16rem / 256px)
      const menuHeight = 150; // estimated max height of dropdown menu
      const viewportLeft = window.scrollX + 12;
      const viewportRight = window.scrollX + window.innerWidth - menuWidth - 12;
      
      // If menu extends past bottom of viewport and there is room above, flip upwards
      const roomBelow = window.innerHeight - rect.bottom;
      const roomAbove = rect.top;
      const showAbove = roomBelow < menuHeight && roomAbove > roomBelow;

      setMenuPos({
        top: showAbove
          ? rect.top + window.scrollY - menuHeight - 6
          : rect.bottom + window.scrollY + 6,
        left: Math.max(viewportLeft, Math.min(rect.right + window.scrollX - menuWidth, viewportRight)),
      });
      setMenuOpen(true);
    } else {
      setMenuOpen(false);
    }
  }

  return (
    <div className="group [container-name:signature-card] [container-type:inline-size] flex flex-col justify-between rounded-[14px] border border-[#EEF0F4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      style={{ boxShadow: "0px 1px 3px rgba(16, 24, 40, 0.04)" }}
    >
      {/* Top Preview Section — Standard 350×174 aspect ratio */}
      <div className="relative aspect-[350/174] min-h-[174px] max-h-[220px] w-full overflow-hidden rounded-t-[14px] bg-[#F8FAFC]">
        <SavedSignatureThumbnail signature={signature} />

        {/* Hover Action Overlay */}
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-2.5 bg-slate-900/40 p-4 opacity-0 backdrop-blur-2xs transition-opacity duration-150 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(signature.id)}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-95 cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            <span>Edit</span>
          </button>
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(signature)}
              className="flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95 cursor-pointer"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Preview
            </button>
          )}
        </div>
      </div>

      {/* Middle Info Row */}
      <div className="flex items-center justify-between border-t border-[#EEF0F4] px-4 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h4
            className="max-w-full truncate text-[13px] font-bold text-[#1E293B]"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            {signature.name}
          </h4>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                signature.kind === "studio"
                  ? "bg-[#EFF6FF] text-[#245FD4] border border-[#BFDBFE]"
                  : "bg-slate-100 text-[#475569] border border-slate-200"
              }`}
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              {signature.kind === "studio" ? "Studio" : "Template"}
            </span>
            {isPublishedToGmail && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCE7F5] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]"
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                title="Currently published and active in your connected Gmail account"
                aria-label="Gmail signature active"
              >
                <svg className="h-3 w-3 text-[#245FD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
                <span>Gmail</span>
                <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              </span>
            )}
            {isPublishedToZoho && (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#DCE7F5] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]"
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                title="Currently published and active in your connected Zoho Mail account"
                aria-label="Zoho Mail signature active"
              >
                <svg className="h-3 w-3 text-[#245FD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
                <span>Zoho</span>
                <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>

        {/* More options 3-dot button with portaled dropdown */}
        <div className="relative shrink-0 ml-2">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={handleToggleMenu}
            className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-slate-100 hover:text-[#64748B] cursor-pointer"
            aria-label="More options"
            aria-expanded={menuOpen}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="19" r="1.5" />
            </svg>
          </button>

          {menuOpen &&
            menuPos &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={dropdownRef}
                style={{
                  position: "absolute",
                  top: `${menuPos.top}px`,
                  left: `${menuPos.left}px`,
                  zIndex: 9999,
                }}
                className="w-64 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_10px_25px_-5px_rgba(15,23,42,0.12),0_8px_10px_-6px_rgba(15,23,42,0.06)] animate-fade-in"
                role="menu"
              >
                <ScrollLock />
                {(onPushToGmail || (isPublishedToGmail && onRemoveFromGmail)) && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      if (isPublishedToGmail && onRemoveFromGmail) {
                        onRemoveFromGmail(signature);
                      } else if (!isPublishedToGmail && onPushToGmail) {
                        onPushToGmail(signature);
                      }
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      isPublishedToGmail
                        ? "text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        : "text-[#1E293B] hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <svg className={`h-4 w-4 shrink-0 ${isPublishedToGmail ? "text-rose-500" : "text-[#64748B]"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                      <span className="whitespace-nowrap">{isPublishedToGmail ? "Remove from Gmail" : "Push to Gmail"}</span>
                    </div>
                    {isPublishedToGmail ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        Active
                      </span>
                    ) : isGmailConnected === false ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        Disconnected
                      </span>
                    ) : isGmailConnected === true ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        Connected
                      </span>
                    ) : null}
                  </button>
                )}
                {(onPushToZoho || (isPublishedToZoho && onRemoveFromZoho)) && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      if (isPublishedToZoho && onRemoveFromZoho) {
                        onRemoveFromZoho(signature);
                      } else if (!isPublishedToZoho && onPushToZoho) {
                        onPushToZoho(signature);
                      }
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      isPublishedToZoho
                        ? "text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        : "text-[#1E293B] hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <svg className={`h-4 w-4 shrink-0 ${isPublishedToZoho ? "text-rose-500" : "text-[#64748B]"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-10 6L2 7" />
                      </svg>
                      <span className="whitespace-nowrap">{isPublishedToZoho ? "Remove from Zoho Mail" : "Push to Zoho Mail"}</span>
                    </div>
                    {isPublishedToZoho ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        Active
                      </span>
                    ) : isZohoConnected === false ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                        Disconnected
                      </span>
                    ) : isZohoConnected === true ? (
                      <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        Connected
                      </span>
                    ) : null}
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(signature);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  <svg className="h-4 w-4 text-rose-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                  <span>Delete</span>
                </button>
              </div>,
              document.body
            )}
        </div>
      </div>

      {/* Bottom Action Buttons Row */}
      <div className="signature-card-actions flex flex-nowrap items-center justify-between gap-x-2 border-t border-[#EEF0F4] px-4 py-2.5 text-[12px]">
        {/* Edit */}
        <button
          type="button"
          onClick={() => onEdit(signature.id)}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#2563EB] transition hover:text-[#1D4ED8] cursor-pointer"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <span>Edit</span>
        </button>

        {/* Duplicate */}
        <button
          type="button"
          onClick={() => onDuplicate(signature.id)}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#64748B] transition hover:text-[#1E293B] cursor-pointer"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <span>Duplicate</span>
        </button>

        {/* Copy (Export HTML) */}
        <button
          type="button"
          onClick={() => onExport(signature.id)}
          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#64748B] transition hover:text-[#1E293B] cursor-pointer"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
          </svg>
          <span>Copy</span>
        </button>

        {/* Team — copies to team */}
        {onCopyToTeam ? (
          <button
            type="button"
            onClick={() => onCopyToTeam(signature)}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#245FD4] transition hover:text-[#1D4ED8] cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Team</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onDelete(signature)}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#DC2626] transition hover:text-[#B91C1C] cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            <span>Delete</span>
          </button>
        )}
      </div>
    </div>
  );
}
