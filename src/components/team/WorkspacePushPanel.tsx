"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Team } from "@/types/team";
import { renderTeamMemberHtml } from "@/lib/team/render";
import { toast } from "@/lib/toast";
import {
  ApiError,
  claimWorkspaceDomain,
  fetchWorkspaceStatus,
  formatRetryDuration,
  getWorkspaceErrorMessage,
  pushWorkspaceSignatures,
  removeWorkspaceDomain,
  verifyWorkspaceDomain,
  type WorkspacePushResultItem,
  type WorkspaceStatus,
} from "@/app/lib/api";

const CHUNK = 25;

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
        <code className="min-w-0 flex-1 break-all text-xs text-slate-800">{value}</code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function StepBadge({ done, n }: { done: boolean; n: number }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
        done ? "bg-[#245FD4]/10 text-[#245FD4]" : "bg-slate-100 text-slate-600"
      }`}
    >
      {done ? "✓" : n}
    </span>
  );
}

export default function WorkspacePushPanel({ team }: { team: Team }) {
  const [status, setStatus] = useState<WorkspaceStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [domain, setDomain] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [busy, setBusy] = useState<null | "claim" | "verify" | "push" | "remove">(null);
  const [message, setMessage] = useState<string | null>(null);
  const [results, setResults] = useState<WorkspacePushResultItem[] | null>(null);
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);

  const [domainError, setDomainError] = useState<string | null>(null);
  const [adminEmailError, setAdminEmailError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const FREE_MAIL_DOMAINS = useMemo(
    () =>
      new Set([
        "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "outlook.com", "hotmail.com",
        "live.com", "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me",
        "protonmail.com", "pm.me", "zoho.com", "zohomail.com", "gmx.com", "mail.com", "yandex.com",
      ]),
    []
  );

  const getDomainValidation = useCallback(
    (rawDomain: string): string | null => {
      const trimmed = rawDomain.trim();
      if (!trimmed) {
        return "Enter your company domain.";
      }
      if (trimmed.includes("@")) {
        return "Enter your domain name only, without an @ symbol (for example: company.com).";
      }
      const clean = trimmed.toLowerCase().replace(/\.$/, "");
      if (
        clean.length < 4 ||
        clean.length > 253 ||
        !/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(clean)
      ) {
        return "Please enter a valid company domain, such as company.com";
      }
      if (FREE_MAIL_DOMAINS.has(clean)) {
        return "Free mail providers such as gmail.com are not supported. Enter your company domain.";
      }
      return null;
    },
    [FREE_MAIL_DOMAINS]
  );

  const getAdminEmailValidation = useCallback(
    (rawAdminEmail: string, rawDomain: string): string | null => {
      const trimmedAdmin = rawAdminEmail.trim().toLowerCase();
      const trimmedDomain = rawDomain.trim().toLowerCase().replace(/\.$/, "");

      if (!trimmedAdmin) {
        return "Enter your Workspace admin email.";
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedAdmin)) {
        return "Enter a valid admin email address, such as admin@company.com";
      }

      if (trimmedDomain && !trimmedDomain.includes("@")) {
        const adminAt = trimmedAdmin.lastIndexOf("@");
        const adminDomain = adminAt === -1 ? "" : trimmedAdmin.slice(adminAt + 1);
        if (adminDomain !== trimmedDomain) {
          return "Admin email must be an address on the specified company domain.";
        }
      }
      return null;
    },
    []
  );

  const isFormValid = useMemo(() => {
    return !getDomainValidation(domain) && !getAdminEmailValidation(adminEmail, domain);
  }, [domain, adminEmail, getDomainValidation, getAdminEmailValidation]);

  // Live countdown timer for rate limit lockout
  useEffect(() => {
    if (!rateLimitUntil) {
      setSecondsRemaining(0);
      return;
    }

    const updateRemaining = () => {
      const diff = Math.max(0, Math.ceil((rateLimitUntil - Date.now()) / 1000));
      setSecondsRemaining(diff);
      if (diff <= 0) {
        setRateLimitUntil(null);
      }
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [rateLimitUntil]);

  const load = useCallback(async () => {
    try {
      const s = await fetchWorkspaceStatus();
      setStatus(s);
      setLoadError(null);
      if (s.claim) {
        setDomain(s.claim.domain);
        setAdminEmail(s.claim.adminEmail);
      }
    } catch (err) {
      setLoadError(getWorkspaceErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchWorkspaceStatus()
      .then((s) => {
        if (cancelled) return;
        setStatus(s);
        if (s.claim) {
          setDomain(s.claim.domain);
          setAdminEmail(s.claim.adminEmail);
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getWorkspaceErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hide the panel entirely when the server has no service account configured.
  if (loadError || !status || !status.configured) return null;

  const claim = status.claim;
  const memberNameById = new Map(team.members.map((m) => [m.id, m.name || m.email]));
  const onDomain = claim
    ? team.members.filter((m) => m.email.toLowerCase().endsWith(`@${claim.domain}`))
    : [];
  const skipped = claim ? team.members.length - onDomain.length : 0;

  async function handleClaim() {
    setHasAttemptedSubmit(true);
    const dErr = getDomainValidation(domain);
    const aErr = getAdminEmailValidation(adminEmail, domain);

    setDomainError(dErr);
    setAdminEmailError(aErr);

    const firstError = dErr || aErr;
    if (firstError) {
      toast.error(firstError);
      return;
    }

    const cleanDomain = domain.trim().toLowerCase().replace(/\.$/, "");
    await run("claim", () => claimWorkspaceDomain(cleanDomain, adminEmail.trim()));
  }

  async function run(kind: "claim" | "verify" | "remove", fn: () => Promise<unknown>) {
    setBusy(kind);
    setMessage(null);
    try {
      await fn();
      await load();
      if (kind === "claim") {
        toast.success("Domain configured successfully.");
      } else if (kind === "remove") {
        toast.success("Google Workspace setup removed.");
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "WORKSPACE_RATE_LIMITED") {
        const secs = err.retryAfterSeconds || 60;
        setRateLimitUntil(Date.now() + secs * 1000);
      }
      const errMessage = getWorkspaceErrorMessage(err);
      if (kind === "claim" || kind === "remove") {
        toast.error(errMessage);
      } else {
        setMessage(errMessage);
      }
    } finally {
      setBusy(null);
    }
  }

  async function handleVerify() {
    setBusy("verify");
    setMessage(null);
    try {
      const c = await verifyWorkspaceDomain();
      await load();
      if (c.status === "pending_dns") setMessage("We could not find the DNS record yet. DNS changes can take a few minutes.");
      else if (c.status === "pending_delegation") setMessage("DNS is verified. Now authorize the Client ID in the Google Admin console, then verify again.");
      else setMessage("Everything is connected. You can push signatures now.");
    } catch (err) {
      setMessage(getWorkspaceErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handlePush() {
    if (!claim) return;
    setBusy("push");
    setMessage(null);
    setResults(null);
    const collected: WorkspacePushResultItem[] = [];
    try {
      for (let i = 0; i < onDomain.length; i += CHUNK) {
        const items = onDomain.slice(i, i + CHUNK).map((m) => ({
          memberId: m.id,
          html: renderTeamMemberHtml(team, m),
        }));
        const out = await pushWorkspaceSignatures(items);
        collected.push(...out.results);
        setResults([...collected]);
      }
      await load();
    } catch (err) {
      setMessage(getWorkspaceErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const ok = results ? results.filter((r) => r.ok).length : 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Google Workspace</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Push each member&apos;s signature straight into their Gmail. Members do not need to connect anything.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {claim?.status === "active" && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">Connected</span>
          )}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
              open
                ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] text-white shadow-xs hover:opacity-95"
            }`}
          >
            {open ? "Hide" : claim ? "Manage" : "Set up"}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-6 flex flex-col gap-6">
          {/* Step 1 */}
          <div className="flex gap-3">
            <StepBadge done={!!claim} n={1} />
            <div className="flex-1">
              <div className="flex flex-col gap-4">
              <p className="text-sm font-medium text-slate-900">Your company domain</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <input
                    value={domain}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDomain(val);
                      if (hasAttemptedSubmit) {
                        setDomainError(getDomainValidation(val));
                      }
                    }}
                    placeholder="company.com"
                    aria-label="Company domain"
                    className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-all duration-150 focus:outline-none ${
                      domainError
                        ? "border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/15"
                        : "border-slate-200 focus:border-[#245FD4] focus:ring-4 focus:ring-[#245FD4]/15"
                    }`}
                  />
                  {domainError && (
                    <p className="mt-1 text-xs text-rose-500">{domainError}</p>
                  )}
                </div>
                <div>
                  <input
                    value={adminEmail}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAdminEmail(val);
                      if (hasAttemptedSubmit) {
                        setAdminEmailError(getAdminEmailValidation(val, domain));
                      }
                    }}
                    placeholder="admin@company.com"
                    aria-label="Workspace admin email"
                    className={`w-full rounded-lg border px-3 py-2 text-sm outline-none transition-all duration-150 focus:outline-none ${
                      adminEmailError
                        ? "border-rose-300 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/15"
                        : "border-slate-200 focus:border-[#245FD4] focus:ring-4 focus:ring-[#245FD4]/15"
                    }`}
                  />
                  {adminEmailError && (
                    <p className="mt-1 text-xs text-rose-500">{adminEmailError}</p>
                  )}
                </div>
              </div>
              {secondsRemaining > 0 && (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-800">
                  <svg className="h-4 w-4 shrink-0 text-amber-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span>
                    Rate limit active: Please wait{" "}
                    <strong className="font-semibold text-amber-900">
                      {Math.floor(secondsRemaining / 60)}:
                      {(secondsRemaining % 60).toString().padStart(2, "0")}
                    </strong>{" "}
                    before making further domain updates.
                  </span>
                </div>
              )}
              <button
                type="button"
                disabled={busy !== null || !isFormValid || secondsRemaining > 0}
                onClick={handleClaim}
                className="w-fit rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy === "claim"
                  ? "Saving..."
                  : secondsRemaining > 0
                  ? `Wait ${Math.ceil(secondsRemaining / 60)}m`
                  : claim
                  ? "Update"
                  : "Continue"}
              </button>
              </div>
            </div>
          </div>

          {claim && (
            <>
              {/* Step 2 */}
              <div className="flex gap-3">
                <StepBadge done={claim.dnsVerified} n={2} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">Prove you own the domain</p>
                  <p className="mt-0.5 text-sm text-slate-500">Add this TXT record in your DNS provider.</p>
                  <div className="mt-2 grid gap-2">
                    <CopyField label="Host" value={claim.txtHost} />
                    <CopyField label="Value" value={claim.txtValue} />
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-3">
                <StepBadge done={claim.delegationVerified} n={3} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">Authorize Sig Signature in Google Admin</p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    In admin.google.com open Security, then Access and data control, then API controls, then Manage
                    domain wide delegation, and add new with:
                  </p>
                  {status.delegation && (
                    <div className="mt-2 grid gap-2">
                      <CopyField label="Client ID" value={status.delegation.clientId} />
                      <CopyField label="OAuth scope" value={status.delegation.scope} />
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={handleVerify}
                    className="mt-3 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                  >
                    {busy === "verify" ? "Checking..." : "Verify"}
                  </button>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-3">
                <StepBadge done={!!claim.lastPushedAt} n={4} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">Push to all members</p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {onDomain.length} of {team.members.length} members use @{claim.domain}.
                    {skipped > 0 ? ` ${skipped} will be skipped because their email is on another domain.` : ""} Their
                    current Gmail signature will be replaced.
                  </p>
                  <button
                    type="button"
                    disabled={busy !== null || claim.status !== "active" || onDomain.length === 0}
                    onClick={handlePush}
                    className="mt-3 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                  >
                    {busy === "push" ? "Pushing..." : `Push to ${onDomain.length} members`}
                  </button>
                </div>
              </div>
            </>
          )}

          {message && (
            <p role="status" className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
              {message}
            </p>
          )}

          {results && (
            <div>
              <p className="text-sm font-medium text-slate-900">
                {ok} of {results.length} updated
              </p>
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {results.map((r) => (
                  <li key={r.memberId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0 truncate text-slate-700">
                      {memberNameById.get(r.memberId) || r.email}
                      <span className="ml-2 text-xs text-slate-400">{r.email}</span>
                    </span>
                    <span className={r.ok ? "text-emerald-600" : "text-rose-600"}>
                      {r.ok ? "Updated" : getWorkspaceErrorMessage(r.code || r.message)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {claim && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run("remove", async () => { await removeWorkspaceDomain(); setResults(null); })}
              className="self-start text-sm text-rose-600 hover:underline"
            >
              Remove Google Workspace setup
            </button>
          )}
        </div>
      )}
    </section>
  );
}
