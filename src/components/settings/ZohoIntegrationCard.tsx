"use client";

import { useCallback, useEffect, useState } from "react";
import {
  disconnectZoho,
  fetchZohoStatus,
  getZohoErrorMessage,
  startZohoConnect,
  type GmailStatus,
} from "@/app/lib/api";

interface ZohoIntegrationCardProps {
  onShowToast: (message: string, isError?: boolean) => void;
}

const FONT = { fontFamily: "var(--font-commissioner), Commissioner, sans-serif" };

const REASON_MESSAGES: Record<string, string> = {
  denied: "Zoho Mail connection was cancelled.",
  no_refresh_token: "Zoho did not return long term access. Please try connecting again.",
  no_mailbox: "No Zoho Mail mailbox was found on that account.",
  invalid_state: "That connection link expired. Please try again.",
  not_configured: "Zoho Mail integration is not available yet.",
  zoho_error: "Zoho could not complete the connection. Please try again.",
};

function formatDate(value: string | null): string {
  if (!value) return "Not pushed yet";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "Not pushed yet";
  return `Last updated ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}

export default function ZohoIntegrationCard({ onShowToast }: ZohoIntegrationCardProps) {
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const load = useCallback(async () => {
    try {
      setStatus(await fetchZohoStatus());
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchZohoStatus()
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
    if (params.get("integration") !== "zoho") return;

    const result = params.get("status");
    const reason = params.get("reason") || "";
    if (result === "connected") onShowToast("Zoho Mail connected.");
    else if (result === "cancelled") onShowToast("Zoho Mail connection was cancelled.", true);
    else onShowToast(REASON_MESSAGES[reason] || "Could not connect Zoho Mail. Please try again.", true);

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
      const url = await startZohoConnect();
      window.location.assign(url);
    } catch (err) {
      onShowToast(getZohoErrorMessage(err), true);
      setIsBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setIsBusy(true);
    try {
      await disconnectZoho();
      setConfirmDisconnect(false);
      onShowToast("Zoho Mail disconnected.");
      await load();
    } catch (err) {
      onShowToast(getZohoErrorMessage(err), true);
    } finally {
      setIsBusy(false);
    }
  };

  const connected = Boolean(status?.connected && status.connection);
  const unavailable = !isLoading && status !== null && !status.configured;

  return (
    <div id="zoho" className="scroll-mt-24 rounded-2xl border border-[#E1E6EF] bg-white p-6 shadow-xs">
      <div className="flex items-start gap-3 pb-4 border-b border-[#F1F5F9]">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200/90 shadow-2xs p-1.5">
          <svg className="h-5 w-5" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Zoho Mail logo">
            {/* Zoho Mail Official Envelope Icon */}
            <path
              d="M406.1 345.4c-8.3 0-15-6.7-15-15v-81.6c0-8.5-6.9-15.4-15.4-15.4H136.3c-8.5 0-15.4 6.9-15.4 15.4V266c0 8.3-6.7 15-15 15s-15-6.7-15-15v-17.1c0-24.9 20.3-45.4 45.4-45.4h239.4c24.9 0 45.4 20.3 45.4 45.4v81.6c0 8.2-6.7 14.9-15 14.9z"
              fill="#F9B21D"
            />
            <path
              d="M466.6 511.9H45.4C20.5 511.9 0 491.6 0 466.5V346.8c0-8.3 6.7-15 15-15s15 6.7 15 15v119.7c0 8.5 6.9 15.4 15.4 15.4h421.3c8.5 0 15.4-6.9 15.4-15.4V212.7c0-4.8-2.1-9-5.8-12L265.5 33.5c-5.6-4.4-13.4-4.4-19.1 0L35.8 200.7c-3.7 2.8-5.8 7.2-5.8 12V264c0 5.6 3.2 10.8 8.1 13.6l210.6 112.1c4.6 2.5 9.9 2.5 14.5 0L399 317.4c7.2-3.9 16.4-1.1 20.3 6.2 3.9 7.2 1.1 16.4-6.2 20.3l-135.8 72.4c-13.4 7.1-29.3 7.1-42.5 0L24 303.9c-14.8-7.9-24-23.3-24-40v-51.4c0-13.9 6.4-26.8 17.1-35.5L227.8 10c7.9-6.4 18-9.9 28.2-9.9s20.1 3.5 28.2 9.9l210.6 167.2c10.9 8.7 17.1 21.5 17.1 35.5v254.1c.1 24.8-20.2 45.1-45.3 45.1z"
              fill="#226DB4"
            />
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#1E293B]" style={FONT}>Zoho Mail</h3>
          <p className="mt-0.5 text-xs text-[#64748B]" style={FONT}>
            Update your Zoho Mail signature straight from Sig Signature.
          </p>
        </div>
      </div>

      <div className="pt-4">
        {isLoading ? (
          <div className="h-9 w-full animate-pulse rounded-xl bg-slate-100" />
        ) : unavailable ? (
          <p className="text-xs text-[#64748B]" style={FONT}>Zoho Mail integration is not available yet.</p>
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
              Open My Signatures and choose Push to Zoho Mail from the menu on any signature.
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
                Disconnect Zoho Mail
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[11px] text-[#64748B]" style={FONT}>
              We only ask to read your account address and manage your signatures. We never read your emails.
            </p>
            <button
              type="button"
              onClick={handleConnect}
              disabled={isBusy}
              className="self-start rounded-xl bg-[#245FD4] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E4FB0] disabled:opacity-60 cursor-pointer"
              style={FONT}
            >
              {isBusy ? "Opening Zoho..." : "Connect Zoho Mail"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
