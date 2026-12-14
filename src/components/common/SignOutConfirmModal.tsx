"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import ScrollLock from "@/components/common/ScrollLock";
interface SignOutConfirmModalProps {
  isOpen: boolean;
  isSigningOut?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function SignOutConfirmModal({
  isOpen,
  isSigningOut = false,
  onClose,
  onConfirm,
}: SignOutConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && isOpen && !isSigningOut) {
        onClose();
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSigningOut, onClose]);

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 modal-overlay z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signout-dialog-title"
      onClick={() => {
        if (!isSigningOut) onClose();
      }}
    >
      <ScrollLock />
      <div
        className="modal-panel-scroll relative w-full max-w-[420px] rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
        style={{
          boxShadow:
            "0 20px 40px -15px rgba(2, 41, 119, 0.12), 0 0 1px 1px rgba(0, 0, 0, 0.05)",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* Transparent background icon */}
            <svg
              className="h-5 w-5 text-[#245FD4] shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <h3
              id="signout-dialog-title"
              className="text-[17px] font-bold text-[#0F172A] tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Sign Out
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSigningOut}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-slate-100 hover:text-[#475569] disabled:opacity-50 cursor-pointer"
            aria-label="Close dialog"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-3.5 text-left">
          <p
            className="text-[14px] font-medium leading-relaxed text-[#334155]"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            Are you sure you want to sign out?
          </p>
          <p
            className="mt-1 text-[12.5px] leading-relaxed text-[#64748B]"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            You will need to sign back in to edit or access your signatures.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSigningOut}
            className="rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#475569] shadow-2xs transition hover:bg-slate-50 hover:text-[#0F172A] hover:border-slate-300 disabled:opacity-50 cursor-pointer active:scale-98"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSigningOut}
            className="inline-flex min-w-[76px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-2 text-[13.5px] font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-98 disabled:opacity-60 cursor-pointer"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {isSigningOut ? (
              <>
                <svg
                  className="h-3.5 w-3.5 animate-spin text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z"
                  />
                </svg>
                <span>Signing out...</span>
              </>
            ) : (
              <span>Yes</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

