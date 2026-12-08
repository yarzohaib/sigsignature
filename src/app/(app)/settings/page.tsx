"use client";

import { useEffect, useState, useMemo, useCallback, Suspense } from "react";
import { useRouter } from "next/navigation";
import SettingsSkeleton from "@/components/skeletons/SettingsSkeleton";
import { getCachedRouteData, setCachedRouteData } from "@/lib/cache/routeCache";
import ProfileCard from "@/components/settings/ProfileCard";
import SignatureDefaultsCard from "@/components/settings/SignatureDefaultsCard";
import NotificationsCard from "@/components/settings/NotificationsCard";
import PlanUsageCard from "@/components/settings/PlanUsageCard";
import SecurityCard from "@/components/settings/SecurityCard";
import StartingPointCard from "@/components/settings/StartingPointCard";
import GmailIntegrationCard from "@/components/settings/GmailIntegrationCard";
import ZohoIntegrationCard from "@/components/settings/ZohoIntegrationCard";
import DataPrivacyCard from "@/components/settings/DataPrivacyCard";
import { getLifetimeSignatureCount } from "@/lib/signatures/lifetimeTracker";
import {
  fetchAccount,
  updateAccountProfile,
  updateAccountSettings,
  joinWaitlist,
  AccountData,
  UpdateProfilePayload,
  UpdateSettingsPayload,
  UserProfile,
  ApiError,
} from "@/app/lib/api";
import {
  getStoredUser,
  setStoredUser,
  getStoredSettings,
  setStoredSettings,
  clearAuthSession,
  getStoredAvatarUrl,
  setStoredAvatarUrl,
} from "@/app/lib/auth";
import { compressImageToBlob, isAllowedJpgOrPng } from "@/lib/imageUtils";
import { uploadSignatureImage } from "@/lib/uploads";
import { getSignatureRepository } from "@/lib/signatures/repository";
import type { SavedSignature } from "@/types/signature";

interface FormState {
  firstName: string;
  lastName: string;
  companyName: string;
  avatarUrl: string | null;
  defaultTemplateId: string | null;
  defaultExportFormat: "html" | "plain";
  signatureFont: string;
  brandColor: string;
  includePhoto: boolean;
}

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const DEFAULT_SIGNATURE_TEMPLATE_ID = "photo-pop";

function resolveDefaultSignatureId(
  id: string | null | undefined,
  signatures: SavedSignature[]
) {
  return signatures.some((signature) => signature.id === id)
    ? id!
    : DEFAULT_SIGNATURE_TEMPLATE_ID;
}

function SettingsContent() {
  const router = useRouter();

  // Loading & data states
  const cachedAccount = getCachedRouteData<AccountData>("/settings");
  const cachedSignatures = getCachedRouteData<SavedSignature[]>("/signatures") || [];
  const [savedSignatures, setSavedSignatures] = useState<SavedSignature[]>(cachedSignatures);
  const [accountData, setAccountData] = useState<AccountData | null>(() => cachedAccount || null);
  const [isLoading, setIsLoading] = useState(!cachedAccount);

  // Active user & pro trial detection
  const currentUser = accountData?.user || (typeof window !== "undefined" ? getStoredUser() : null);
  const isProTrial = Boolean(
    currentUser?.isProTrialActive ||
    (currentUser?.proTrialUntil && new Date(currentUser.proTrialUntil).getTime() > Date.now())
  );
  const trialDaysRemaining = (() => {
    if (!currentUser?.proTrialUntil) return null;
    const diffMs = new Date(currentUser.proTrialUntil).getTime() - Date.now();
    return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  })();

  // Form initial state for dirty checking & reset
  const [initialFormState, setInitialFormState] = useState<FormState>(() => {
    const cachedUser = typeof window !== "undefined" ? getStoredUser() : null;
    const cachedSettings = typeof window !== "undefined" ? getStoredSettings() : null;
    const cachedAvatar = typeof window !== "undefined" ? getStoredAvatarUrl() : null;
    return {
      firstName: cachedUser?.firstName || "",
      lastName: cachedUser?.lastName || "",
      companyName: cachedUser?.companyName || "",
      avatarUrl: cachedUser?.avatarUrl || cachedAvatar || null,
      defaultTemplateId: resolveDefaultSignatureId(cachedSettings?.defaultTemplateId, cachedSignatures),
      defaultExportFormat: cachedSettings?.defaultExportFormat || "html",
      signatureFont: cachedSettings?.signatureFont || "Arimo",
      brandColor: cachedSettings?.brandColor || "#245FD4",
      includePhoto: cachedSettings?.includePhoto ?? true,
    };
  });

  // Active editable form state
  const [formState, setFormState] = useState<FormState>(() => {
    const cachedUser = typeof window !== "undefined" ? getStoredUser() : null;
    const cachedSettings = typeof window !== "undefined" ? getStoredSettings() : null;
    const cachedAvatar = typeof window !== "undefined" ? getStoredAvatarUrl() : null;
    return {
      firstName: cachedUser?.firstName || "",
      lastName: cachedUser?.lastName || "",
      companyName: cachedUser?.companyName || "",
      avatarUrl: cachedUser?.avatarUrl || cachedAvatar || null,
      defaultTemplateId: resolveDefaultSignatureId(cachedSettings?.defaultTemplateId, cachedSignatures),
      defaultExportFormat: cachedSettings?.defaultExportFormat || "html",
      signatureFont: cachedSettings?.signatureFont || "Arimo",
      brandColor: cachedSettings?.brandColor || "#245FD4",
      includePhoto: cachedSettings?.includePhoto ?? true,
    };
  });

  // Avatar preview url derived directly from active form state
  const avatarPreviewUrl = formState.avatarUrl;
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Notifications toggles state (separate from main save changes button as they save optimistically)
  const [notifyProductUpdates, setNotifyProductUpdates] = useState(() => {
    const cachedSettings = typeof window !== "undefined" ? getStoredSettings() : null;
    return cachedSettings?.notifyProductUpdates ?? true;
  });
  const [notifyTips, setNotifyTips] = useState(() => {
    const cachedSettings = typeof window !== "undefined" ? getStoredSettings() : null;
    return cachedSettings?.notifyTips ?? false;
  });

  // Waitlist state
  const [isJoiningWaitlist, setIsJoiningWaitlist] = useState(false);

  // Saving state
  const [isSaving, setIsSaving] = useState(false);

  // Toast feedback state
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Initialize and load account details from backend with cached fallbacks
  useEffect(() => {
    let isMounted = true;
    const cachedUser = getStoredUser();

    async function loadAccount() {
      try {
        const signaturesPromise = getSignatureRepository()
          .list()
          .then((signatures) => {
            if (isMounted) {
              setSavedSignatures(signatures);
              setCachedRouteData("/signatures", signatures);
            }
            return signatures;
          })
          .catch((err) => {
            console.error("Failed to load signatures for settings:", err);
            return [];
          });

        const data = await fetchAccount();
        if (!isMounted) return;
        const signatures = await signaturesPromise;

        setAccountData(data);
        setCachedRouteData("/settings", data);
        const serverAvatar = data.user.avatarUrl || null;
        const serverForm: FormState = {
          firstName: data.user.firstName || "",
          lastName: data.user.lastName || "",
          companyName: data.user.companyName || "",
          avatarUrl: serverAvatar,
          defaultTemplateId: resolveDefaultSignatureId(data.settings.defaultTemplateId, signatures),
          defaultExportFormat: data.settings.defaultExportFormat || "html",
          signatureFont: data.settings.signatureFont || "Arimo",
          brandColor: data.settings.brandColor || "#245FD4",
          includePhoto: data.settings.includePhoto ?? true,
        };

        setFormState(serverForm);
        setInitialFormState(serverForm);
        setNotifyProductUpdates(data.settings.notifyProductUpdates);
        setNotifyTips(data.settings.notifyTips);

        // Synchronize local caches
        setStoredUser(data.user);
        setStoredSettings({
          ...data.settings,
          defaultTemplateId: serverForm.defaultTemplateId,
        });
        setStoredAvatarUrl(serverAvatar);
      } catch (err: unknown) {
        console.error("Failed to load account:", err);
        // If unauthenticated (401 / Authentication required), clear stale session and redirect to login
        if (
          (err instanceof ApiError && err.statusCode === 401) ||
          (err instanceof Error && /auth/i.test(err.message)) ||
          !cachedUser
        ) {
          clearAuthSession();
          router.replace("/login?redirect=/settings");
          return;
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadAccount();

    return () => {
      isMounted = false;
    };
  }, [router]);

  // Track field validation errors
  const errors = useMemo(() => {
    const errs: {
      firstName?: string;
      lastName?: string;
      companyName?: string;
      brandColor?: string;
    } = {};

    const trimmedFirst = formState.firstName.trim();
    if (!trimmedFirst) {
      errs.firstName = "First name is required.";
    } else if (trimmedFirst.length < 2) {
      errs.firstName = "First name must be at least 2 characters.";
    } else if (trimmedFirst.length > 20) {
      errs.firstName = "First name cannot exceed 20 characters.";
    } else if (/[<>]/.test(trimmedFirst) || /[\x00-\x1F\x7F-\x9F]/.test(trimmedFirst)) {
      errs.firstName = "First name contains invalid characters.";
    }

    const trimmedLast = (formState.lastName || "").trim();
    if (trimmedLast.length > 20) {
      errs.lastName = "Last name cannot exceed 20 characters.";
    } else if (trimmedLast && (/[<>]/.test(trimmedLast) || /[\x00-\x1F\x7F-\x9F]/.test(trimmedLast))) {
      errs.lastName = "Last name contains invalid characters.";
    }

    if (formState.companyName && formState.companyName.length > 100) {
      errs.companyName = "Company name cannot exceed 100 characters.";
    }

    if (!HEX_COLOR_REGEX.test(formState.brandColor)) {
      errs.brandColor = "Please enter a valid 6-character hex color (e.g. #245FD4).";
    }

    return errs;
  }, [formState]);

  const isValid = Object.keys(errors).length === 0;

  // Track whether any fields have changed compared to initialFormState
  const isDirty = useMemo(() => {
    return (
      formState.firstName.trim() !== initialFormState.firstName.trim() ||
      (formState.lastName || "").trim() !== (initialFormState.lastName || "").trim() ||
      (formState.companyName || "").trim() !== (initialFormState.companyName || "").trim() ||
      (formState.avatarUrl || null) !== (initialFormState.avatarUrl || null) ||
      formState.defaultTemplateId !== initialFormState.defaultTemplateId ||
      formState.defaultExportFormat !== initialFormState.defaultExportFormat ||
      formState.signatureFont !== initialFormState.signatureFont ||
      formState.brandColor.toUpperCase() !== initialFormState.brandColor.toUpperCase() ||
      formState.includePhoto !== initialFormState.includePhoto
    );
  }, [formState, initialFormState]);

  // Warn user on leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // Handle Cancel: resets form to initial state
  const handleCancel = () => {
    setFormState(initialFormState);
    setStoredAvatarUrl(initialFormState.avatarUrl);
  };

  // Handle Save Changes: sends PATCH account and PATCH settings only for changed fields
  const handleSaveChanges = async () => {
    if (!isDirty || !isValid || isSaving) return;

    setIsSaving(true);
    try {
      const profilePayload: UpdateProfilePayload = {};
      let hasProfileChange = false;

      const cleanFirst = formState.firstName.trim();
      const cleanLast = (formState.lastName || "").trim();
      const cleanCompany = (formState.companyName || "").trim();

      if (cleanFirst !== initialFormState.firstName.trim()) {
        profilePayload.firstName = cleanFirst;
        hasProfileChange = true;
      }
      if (cleanLast !== (initialFormState.lastName || "").trim()) {
        profilePayload.lastName = cleanLast || null;
        hasProfileChange = true;
      }
      if (cleanCompany !== (initialFormState.companyName || "").trim()) {
        profilePayload.companyName = cleanCompany || null;
        hasProfileChange = true;
      }
      if ((formState.avatarUrl || null) !== (initialFormState.avatarUrl || null)) {
        profilePayload.avatarUrl = formState.avatarUrl || null;
        hasProfileChange = true;
      }

      const settingsPayload: UpdateSettingsPayload = {};
      let hasSettingsChange = false;

      if (formState.defaultTemplateId !== initialFormState.defaultTemplateId) {
        settingsPayload.defaultTemplateId = formState.defaultTemplateId;
        hasSettingsChange = true;
      }
      if (formState.defaultExportFormat !== initialFormState.defaultExportFormat) {
        settingsPayload.defaultExportFormat = formState.defaultExportFormat;
        hasSettingsChange = true;
      }
      if (formState.signatureFont !== initialFormState.signatureFont) {
        settingsPayload.signatureFont = formState.signatureFont;
        hasSettingsChange = true;
      }
      if (formState.brandColor.toUpperCase() !== initialFormState.brandColor.toUpperCase()) {
        settingsPayload.brandColor = formState.brandColor.toUpperCase();
        hasSettingsChange = true;
      }
      if (formState.includePhoto !== initialFormState.includePhoto) {
        settingsPayload.includePhoto = formState.includePhoto;
        hasSettingsChange = true;
      }

      let updatedUser: UserProfile | null = null;

      // 1. Send profile updates if any changed
      if (hasProfileChange) {
        updatedUser = await updateAccountProfile(profilePayload);
        const resolvedUpdatedAvatar =
          updatedUser.avatarUrl !== undefined ? updatedUser.avatarUrl : (formState.avatarUrl || null);
        setStoredUser({ ...updatedUser, avatarUrl: resolvedUpdatedAvatar });
        setStoredAvatarUrl(resolvedUpdatedAvatar);
      }

      // 2. Send settings updates if any changed
      if (hasSettingsChange) {
        const updatedSettings = await updateAccountSettings(settingsPayload);
        setStoredSettings({
          ...updatedSettings,
          defaultTemplateId: resolveDefaultSignatureId(
            updatedSettings.defaultTemplateId,
            savedSignatures
          ),
        });
      }

      // Update local state to reflect fresh saved values
      const newSavedState: FormState = {
        ...formState,
        firstName: cleanFirst,
        lastName: cleanLast,
        companyName: cleanCompany,
        brandColor: formState.brandColor.toUpperCase(),
      };
      setInitialFormState(newSavedState);
      setFormState(newSavedState);

      if (accountData) {
        setAccountData({
          ...accountData,
          user: updatedUser || accountData.user,
        });
      }

      showToast("Settings saved");
    } catch (err: unknown) {
      console.error("Failed to save settings:", err);
      const msg = err instanceof Error ? err.message : "Failed to save settings.";
      showToast(msg, true);
    } finally {
      setIsSaving(false);
    }
  };

  // Avatar upload handler
  const handleAvatarUpload = async (file: File) => {
    if (!isAllowedJpgOrPng(file)) {
      showToast("Please select a JPG or PNG image file.", true);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Image size must be less than 10 MB.", true);
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const compressedBlob = await compressImageToBlob(file, 400, 0.85, "avatar");

      const publicUrl = await uploadSignatureImage(compressedBlob, "avatar");
      setFormState((prev) => ({ ...prev, avatarUrl: publicUrl }));
      setStoredAvatarUrl(publicUrl);
      showToast("Photo uploaded. Click Save Changes to save your profile picture.");
    } catch (err: unknown) {
      console.error("Avatar upload failed:", err);
      const msg = err instanceof Error ? err.message : "Failed to upload avatar.";
      showToast(msg, true);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Avatar remove handler
  const handleAvatarRemove = () => {
    setFormState((prev) => ({ ...prev, avatarUrl: null }));
    setStoredAvatarUrl(null);
    showToast("Photo removed. Click Save Changes to save your changes.");
  };

  // Optimistic Toggle: Product Updates
  const handleToggleProductUpdates = async () => {
    const nextVal = !notifyProductUpdates;
    setNotifyProductUpdates(nextVal);

    try {
      const updated = await updateAccountSettings({ notifyProductUpdates: nextVal });
      setStoredSettings({
        ...updated,
        defaultTemplateId: resolveDefaultSignatureId(updated.defaultTemplateId, savedSignatures),
      });
    } catch (err: unknown) {
      // Rollback on error
      setNotifyProductUpdates(!nextVal);
      const msg = err instanceof Error ? err.message : "Failed to update notification setting.";
      showToast(msg, true);
    }
  };

  // Optimistic Toggle: Tips & Inspiration
  const handleToggleTips = async () => {
    const nextVal = !notifyTips;
    setNotifyTips(nextVal);

    try {
      const updated = await updateAccountSettings({ notifyTips: nextVal });
      setStoredSettings({
        ...updated,
        defaultTemplateId: resolveDefaultSignatureId(updated.defaultTemplateId, savedSignatures),
      });
    } catch (err: unknown) {
      // Rollback on error
      setNotifyTips(!nextVal);
      const msg = err instanceof Error ? err.message : "Failed to update notification setting.";
      showToast(msg, true);
    }
  };

  // Join Premium Waitlist
  const handleJoinWaitlist = async () => {
    setIsJoiningWaitlist(true);
    try {
      const updated = await joinWaitlist();
      setStoredSettings({
        ...updated,
        defaultTemplateId: resolveDefaultSignatureId(updated.defaultTemplateId, savedSignatures),
      });
      if (accountData) {
        setAccountData({
          ...accountData,
          settings: updated,
        });
      }
      showToast("You've been added to the premium waitlist!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to join waitlist.";
      showToast(msg, true);
    } finally {
      setIsJoiningWaitlist(false);
    }
  };

  const displayEmail = accountData?.user?.email || "";
  const isWaitlisted = Boolean(accountData?.settings?.premiumWaitlistAt);

  return (
    <div className="px-4 py-6 max-sm:pb-16 sm:px-6 sm:py-7 lg:px-8 lg:py-8 xl:px-10 2xl:px-12 w-full">
      {isLoading && !accountData ? (
        <SettingsSkeleton />
      ) : (
        <main className="flex flex-col gap-6 sm:gap-7 w-full">
          {/* Header with Title, Subtitle, and Action Buttons matching Figma */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1
                  className="page-heading text-[#161E2E]"
                >
                  Settings
                </h1>
                <p
                  className="mt-1 text-[13px] sm:text-[14px] text-[#6B7280]"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Manage your account profile, security credentials, plan and billing preferences.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 pt-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={!isDirty || isSaving}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 cursor-pointer"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveChanges()}
                  disabled={!isDirty || !isValid || isSaving}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 cursor-pointer"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  {isSaving ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save changes</span>
                  )}
                </button>
              </div>
            </div>

            {/* Desktop Two-Column Layout (Left fluid, Right 340-380px) */}
            <div className="flex flex-col lg:flex-row items-start gap-5 2xl:gap-6 w-full">
              {/* Left Column (flex-1, expands dynamically on wide monitors & projectors) */}
              <div className="flex-1 min-w-0 w-full flex flex-col gap-5">
                {/* 1. Your profile card */}
                <ProfileCard
                  firstName={formState.firstName}
                  lastName={formState.lastName}
                  email={displayEmail}
                  companyName={formState.companyName}
                  avatarUrl={avatarPreviewUrl}
                  errors={errors}
                  isUploadingAvatar={isUploadingAvatar}
                  onFirstNameChange={(val) =>
                    setFormState((prev) => ({ ...prev, firstName: val }))
                  }
                  onLastNameChange={(val) =>
                    setFormState((prev) => ({ ...prev, lastName: val }))
                  }
                  onCompanyNameChange={(val) =>
                    setFormState((prev) => ({ ...prev, companyName: val }))
                  }
                  onAvatarUpload={handleAvatarUpload}
                  onAvatarRemove={handleAvatarRemove}
                />

                {/* 2. Signature defaults card */}
                <SignatureDefaultsCard
                  defaultTemplateId={formState.defaultTemplateId}
                  defaultExportFormat={formState.defaultExportFormat}
                  signatureFont={formState.signatureFont}
                  brandColor={formState.brandColor}
                  includePhoto={formState.includePhoto}
                  savedSignatures={savedSignatures}
                  brandColorError={errors.brandColor}
                  onTemplateChange={(val) =>
                    setFormState((prev) => ({ ...prev, defaultTemplateId: val }))
                  }
                  onExportFormatChange={(val) =>
                    setFormState((prev) => ({ ...prev, defaultExportFormat: val }))
                  }
                  onFontChange={(val) =>
                    setFormState((prev) => ({ ...prev, signatureFont: val }))
                  }
                  onBrandColorChange={(val) =>
                    setFormState((prev) => ({ ...prev, brandColor: val }))
                  }
                  onIncludePhotoChange={(val) =>
                    setFormState((prev) => ({ ...prev, includePhoto: val }))
                  }
                />

                {/* 3. Notifications card */}
                <NotificationsCard
                  notifyProductUpdates={notifyProductUpdates}
                  notifyTips={notifyTips}
                  onToggleProductUpdates={handleToggleProductUpdates}
                  onToggleTips={handleToggleTips}
                />

                {/* 4. Security card */}
                <SecurityCard
                  hasPassword={accountData?.hasPassword ?? true}
                  providers={accountData?.providers ?? []}
                  onShowToast={showToast}
                />

                {/* Workspace footer label */}
                <p
                  className="text-[12px] text-[#94A3B8] px-1"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  Changes apply to your personal workspace.
                </p>
              </div>

              {/* Right Column (fixed/comfortable width, shrink-0) */}
              <div className="w-full lg:w-[320px] xl:w-[350px] 2xl:w-[380px] shrink-0 flex flex-col gap-5">
                {/* 5. Plan & usage card */}
                <PlanUsageCard
                  signatures={
                    isProTrial
                      ? savedSignatures.length
                      : Math.min(
                          accountData?.usage?.signatureLimit ?? 3,
                          Math.max(accountData?.usage?.signatures ?? 0, getLifetimeSignatureCount())
                        )
                  }
                  signatureLimit={isProTrial ? 0 : (accountData?.usage?.signatureLimit ?? 3)}
                  isWaitlisted={isWaitlisted}
                  isJoiningWaitlist={isJoiningWaitlist}
                  onJoinWaitlist={handleJoinWaitlist}
                  isProTrial={isProTrial}
                  trialDaysRemaining={trialDaysRemaining}
                />

                {/* Gmail integration */}
                <GmailIntegrationCard onShowToast={showToast} />
                <ZohoIntegrationCard onShowToast={showToast} />

                {/* 6. Your starting point live mini-signature preview */}
                <StartingPointCard
                  firstName={formState.firstName}
                  lastName={formState.lastName}
                  email={displayEmail}
                  companyName={formState.companyName}
                  avatarUrl={avatarPreviewUrl}
                  defaultTemplateId={formState.defaultTemplateId}
                  defaultExportFormat={formState.defaultExportFormat}
                  signatureFont={formState.signatureFont}
                  brandColor={formState.brandColor}
                  includePhoto={formState.includePhoto}
                  savedSignatures={savedSignatures}
                />

                {/* 7. Data & privacy card */}
                <DataPrivacyCard
                  hasPassword={accountData?.hasPassword ?? true}
                  onShowToast={showToast}
                />
              </div>
            </div>
          </main>
        )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="toast-mobile-bottom fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-xl animate-in slide-in-from-bottom-3 duration-200"
          style={{
            borderColor: toast.isError ? "#FECACA" : "#BFDBFE",
          }}
        >
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
              toast.isError ? "bg-red-50 text-red-600" : "bg-blue-50 text-[#245FD4]"
            }`}
          >
            {toast.isError ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </div>
          <span
            className="text-xs font-semibold text-[#1E293B]"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {toast.message}
          </span>
        </div>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 py-6 max-sm:pb-16 sm:px-6 sm:py-7 lg:px-8 lg:py-8 xl:px-10 2xl:px-12 w-full">
          <SettingsSkeleton />
        </div>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
