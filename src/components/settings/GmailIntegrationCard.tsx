"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disconnectGmail,
  fetchGmailStatus,
  getGmailErrorMessage,
  startGmailConnect,
  type GmailStatus,
} from "@/app/lib/api";

interface GmailIntegrationCardProps {
  onShowToast: (message: string, isError?: boolean) => void;
}

const FONT = { fontFamily: "var(--font-commissioner), Commissioner, sans-serif" };

const REASON_MESSAGES: Record<string, string> = {
  denied: "Gmail connection was cancelled.",
  permission_missing: "Please allow Sig Signature to manage your Gmail signature on the Google screen.",
  no_refresh_token: "Google did not return long term access. Please try connecting again.",
  email_unverified: "Your Google email could not be verified.",
  invalid_state: "That connection link expired. Please try again.",
  not_configured: "Gmail integration is not available yet.",
};

function formatDate(value: string | null): string {
  if (!value) return "Not pushed yet";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "Not pushed yet";
  return `Last updated ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}

export default function GmailIntegrationCard({ onShowToast }: GmailIntegrationCardProps) {
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const load = useCallback(async () => {
    try {
      setStatus(await fetchGmailStatus());
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchGmailStatus()
      .then((result) => {
        if (!cancelled) setStatus(result);
      })
      .catch(() => {
        if (!cancelled) setStatus(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Result of the Google redirect: /settings?integration=gmail&status=...&reason=...
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("integration") !== "gmail") return;

    const result = params.get("status");
    const reason = params.get("reason") || "";
    if (result === "connected") onShowToast("Gmail connected.");
    else if (result === "cancelled") onShowToast(REASON_MESSAGES.denied, true);
    else onShowToast(REASON_MESSAGES[reason] || "Could not connect Gmail. Please try again.", true);

    params.delete("integration");
    params.delete("status");
    params.delete("reason");
    const qs = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnect = async () => {
    setIsBusy(true);
    try {
      const url = await startGmailConnect();
      window.location.assign(url);
    } catch (err) {
      onShowToast(getGmailErrorMessage(err), true);
      setIsBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setIsBusy(true);
    try {
      await disconnectGmail();
      setConfirmDisconnect(false);
      onShowToast("Gmail disconnected.");
      await load();
    } catch (err) {
      onShowToast(getGmailErrorMessage(err), true);
    } finally {
      setIsBusy(false);
    }
  };

  const connected = Boolean(status?.connected && status.connection);
  const unavailable = !isLoading && status !== null && !status.configured;

  return (
    <div id="gmail" className="scroll-mt-24 rounded-2xl border border-[#E1E6EF] bg-white p-6 shadow-xs">
      <div className="flex items-start gap-3 pb-4 border-b border-[#F1F5F9]">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200/90 shadow-2xs p-1.5">
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Google Gmail logo">
            <path d="M1.36328 17.5H4.54688V9.77344L0 6.36719V16.1406C0 16.8945 0.613281 17.5 1.36328 17.5Z" fill="#4285F4"/>
            <path d="M15.4531 17.5H18.6367C19.3906 17.5 20 16.8867 20 16.1367V6.36719L15.4531 9.77734" fill="#34A853"/>
            <path d="M15.4531 3.8671V9.77725L20 6.3671V4.55069C20 2.86319 18.0742 1.90225 16.7266 2.91397" fill="#FBBC04"/>
            <path d="M4.54688 9.77344V3.86719L10 7.95703L15.4531 3.86719V9.77734L10 13.8672" fill="#EA4335"/>
            <path d="M0 4.54678V6.3671L4.54688 9.77725V3.8671L3.27344 2.91007C1.92188 1.89835 0 2.85928 0 4.54678Z" fill="#C5221F"/>
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#1E293B]" style={FONT}>Gmail</h3>
          <p className="mt-0.5 text-xs text-[#64748B]" style={FONT}>
            Update your Gmail signature straight from Sig Signature.
          </p>
        </div>
      </div>

      <div className="pt-4">
        {isLoading ? (
          <div className="h-9 w-full animate-pulse rounded-xl bg-slate-100" />
        ) : unavailable ? (
          <p className="text-xs text-[#64748B]" style={FONT}>Gmail integration is not available yet.</p>
        ) : connected && status?.connection ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
              <p className="text-xs font-semibold text-[#1E293B] break-all" style={FONT}>
                {status.connection.accountEmail}
              </p>
              <p className="mt-0.5 text-[11px] text-[#64748B]" style={FONT}>
                {formatDate(status.connection.lastPushedAt)}
              </p>
            </div>
            <p className="text-[11px] text-[#64748B]" style={FONT}>
              Open My Signatures and choose Push to Gmail from the menu on any signature.
            </p>
            {confirmDisconnect ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={isBusy}
                  className="rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                  style={FONT}
                >
                  {isBusy ? "Disconnecting..." : "Yes, disconnect"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDisconnect(false)}
                  disabled={isBusy}
                  className="rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs font-semibold text-[#475569] transition hover:bg-slate-50 cursor-pointer"
                  style={FONT}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDisconnect(true)}
                className="self-start text-xs font-semibold text-[#DC2626] transition hover:text-[#B91C1C] cursor-pointer"
                style={FONT}
              >
                Disconnect Gmail
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[11px] text-[#64748B]" style={FONT}>
              We only ask to manage your Gmail signature. We never read your emails.
            </p>
            <button
              type="button"
              onClick={handleConnect}
              disabled={isBusy}
              className="self-start rounded-xl bg-[#245FD4] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E4FB0] disabled:opacity-60 cursor-pointer"
              style={FONT}
            >
              {isBusy ? "Opening Google..." : "Connect Gmail"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
