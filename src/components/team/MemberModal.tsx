"use client";

import { useState, useEffect, useRef, useMemo, useDeferredValue } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Team, TeamMember } from "@/types/team";
import { addTeamMember, updateTeamMember, ApiError } from "@/app/lib/api";
import { compressImageToBlob, isAllowedJpgOrPng } from "@/lib/imageUtils";
import { uploadSignatureImage } from "@/lib/uploads";
import ImageCropModal from "@/components/common/ImageCropModal";
import { renderTeamMemberHtml } from "@/lib/team/render";
import SignaturePreviewFrame from "@/components/studio/SignaturePreviewFrame";
import Select from "@/components/ui/Select";
import {
  isTeamMemberLimitReached,
  recordTeamMemberCreated,
} from "@/lib/signatures/lifetimeTracker";

import {
  TEAM_SOCIAL_PLATFORMS,
  TeamMemberSocial,
  TeamMemberSocialPlatform,
  SOCIAL_PLATFORM_LABELS,
  SOCIAL_PLATFORM_EXAMPLES,
  validateSocialUrl,
  teamHasSocialElement,
} from "@/lib/team/socials";
import {
  sanitizePhone,
  isValidPhone,
  isValidEmail,
  MAX_LENGTH,
} from "@/lib/validation";
import { toast } from "@/lib/toast";
import { useIsPremium } from "@/lib/premium";
import { getTeamTemplateSupportedFields } from "@/lib/team/supportedFields";

interface MemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  team: Team;
  member: TeamMember | null; // null when adding new member
  onSuccess: () => void;
  showToast: (msg: string) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function MemberModal({
  isOpen,
  onClose,
  team,
  member,
  onSuccess,
  showToast,
}: MemberModalProps) {
  const isEditing = Boolean(member);
  const isPremium = useIsPremium();
  const isPro = isPremium || team.memberLimit <= 0;

  const [name, setName] = useState(member?.name || "");
  const [email, setEmail] = useState(member?.email || "");
  const [jobTitle, setJobTitle] = useState(member?.jobTitle || "");
  const [phone, setPhone] = useState(member?.phone || "");
  const [photoUrl, setPhotoUrl] = useState(member?.photoUrl || "");
  const [memberCropSrc, setMemberCropSrc] = useState<string | null>(null);
  const [memberCropFileName, setMemberCropFileName] = useState<string>("avatar.png");

  // Per-member social links state (Do NOT prefill with owner links)
  const [socials, setSocials] = useState<TeamMemberSocial[]>(() => {
    if (member?.socials && Array.isArray(member.socials)) {
      return member.socials.map((s) => ({ ...s }));
    }
    return [];
  });
  const [socialErrors, setSocialErrors] = useState<Record<number, string>>({});

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isLimitError, setIsLimitError] = useState(false);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const supportedFields = useMemo(() => getTeamTemplateSupportedFields(team), [team]);
  const hasSocialTemplate = supportedFields.supportsSocials;

  // Handle ESC key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting && !isUploadingPhoto) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, isUploadingPhoto, onClose]);

  // Live preview mockup
  const deferredName = useDeferredValue(name);
  const deferredEmail = useDeferredValue(email);
  const deferredJobTitle = useDeferredValue(jobTitle);
  const deferredPhone = useDeferredValue(phone);
  const deferredPhotoUrl = useDeferredValue(photoUrl);
  const deferredSocials = useDeferredValue(socials);
  const previewHtml = useMemo(() => {
    const validEmailForPreview = isValidEmail(deferredEmail.trim()) ? deferredEmail.trim() : "";
    const validPhoneForPreview = isValidPhone(deferredPhone.trim()) ? deferredPhone.trim() : "";

    const mockMember: TeamMember = {
      id: member?.id || "temp-preview",
      teamId: team.id,
      name: deferredName.trim() || "Full Name",
      email: validEmailForPreview || "email@company.com",
      jobTitle: deferredJobTitle.trim(),
      phone: validPhoneForPreview,
      photoUrl: deferredPhotoUrl.trim(),
      socials: deferredSocials.filter((s) => s.url.trim().length > 0),
      status: member?.status || "draft",
      sentAt: member?.sentAt || null,
      acceptedAt: member?.acceptedAt || null,
      tokenExpiresAt: member?.tokenExpiresAt || null,
      sendCount: member?.sendCount || 0,
      createdAt: member?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      return renderTeamMemberHtml(team, mockMember, { preview: true });
    } catch (e) {
      console.error("Preview render failed:", e);
      return `<div style="padding:16px;color:#94a3b8;font-size:12px;">Preview generating...</div>`;
    }
  }, [team, member, deferredName, deferredEmail, deferredJobTitle, deferredPhone, deferredPhotoUrl, deferredSocials]);

  if (!isOpen) return null;

  async function handlePhotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);

    if (!isAllowedJpgOrPng(file)) {
      setPhotoError("Please select a JPG or PNG image.");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPhotoError("Photo must be less than 10MB.");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setMemberCropSrc(objectUrl);
    setMemberCropFileName(file.name);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const handleCloseMemberCrop = () => {
    if (memberCropSrc) {
      URL.revokeObjectURL(memberCropSrc);
    }
    setMemberCropSrc(null);
  };

  const handleApplyMemberCrop = async (croppedFile: File) => {
    setIsUploadingPhoto(true);
    try {
      const compressedBlob = await compressImageToBlob(croppedFile, 400, 0.85, "avatar");
      const uploadedUrl = await uploadSignatureImage(compressedBlob, "avatar");
      setPhotoUrl(uploadedUrl);
      setPhotoError(null);
    } catch (err: unknown) {
      console.error("Failed to upload photo:", err);
      const msg = err instanceof Error ? err.message : "Failed to upload photo.";
      setPhotoError(msg);
    } finally {
      setIsUploadingPhoto(false);
      handleCloseMemberCrop();
    }
  };

  function handleRemovePhoto() {
    setPhotoUrl("");
    setPhotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleAddSocialLink() {
    if (socials.length >= TEAM_SOCIAL_PLATFORMS.length) return;
    const used = new Set(socials.map((s) => s.platform));
    const available = TEAM_SOCIAL_PLATFORMS.find((p) => !used.has(p));
    if (!available) return;
    setSocials((prev) => [...prev, { platform: available, url: "" }]);
  }

  function handlePlatformChange(index: number, newPlatform: TeamMemberSocialPlatform) {
    setSocials((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], platform: newPlatform };
      return copy;
    });

    // Revalidate url against new platform if already entered
    const currentUrl = socials[index]?.url;
    if (currentUrl && currentUrl.trim()) {
      const err = validateSocialUrl(newPlatform, currentUrl);
      setSocialErrors((prev) => {
        const next = { ...prev };
        if (err) {
          next[index] = err;
        } else {
          delete next[index];
        }
        return next;
      });
    }
  }

  function handleUrlChange(index: number, newUrl: string) {
    setSocials((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], url: newUrl };
      return copy;
    });

    const platform = socials[index]?.platform || "linkedin";
    const trimmed = newUrl.trim();
    if (trimmed) {
      const err = validateSocialUrl(platform, trimmed);
      setSocialErrors((prev) => {
        const next = { ...prev };
        if (err) {
          next[index] = err;
        } else {
          delete next[index];
        }
        return next;
      });
    } else {
      setSocialErrors((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }
  }

  function handleRemoveSocialLink(index: number) {
    setSocials((prev) => prev.filter((_, i) => i !== index));
    setSocialErrors((prev) => {
      const next: Record<number, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        const num = Number(k);
        if (num < index) next[num] = v;
        else if (num > index) next[num - 1] = v;
      });
      return next;
    });
  }

  function validateForm(): boolean {
    let isValid = true;
    setNameError(null);
    setEmailError(null);
    setPhoneError(null);
    setGlobalError(null);
    setIsLimitError(false);

    if (!name.trim()) {
      setNameError("Full name is required.");
      isValid = false;
    } else if (name.trim().length > 100) {
      setNameError("Name cannot exceed 100 characters.");
      isValid = false;
    }

    if (!email.trim()) {
      setEmailError("Email address is required.");
      isValid = false;
    } else if (!isValidEmail(email.trim())) {
      setEmailError("Must be a valid email address");
      isValid = false;
    } else if (email.trim().length > 254) {
      setEmailError("Email cannot exceed 254 characters.");
      isValid = false;
    }

    if (phone.trim() && !isValidPhone(phone.trim())) {
      setPhoneError("Please enter a valid phone number (at least 6 digits).");
      isValid = false;
    }

    // Validate social links: must match specific platform URL
    let hasSocialErr = false;
    const newSocialErrors: Record<number, string> = {};
    socials.forEach((item, idx) => {
      const err = validateSocialUrl(item.platform, item.url);
      if (err) {
        newSocialErrors[idx] = err;
        hasSocialErr = true;
      }
    });
    setSocialErrors(newSocialErrors);
    if (hasSocialErr) {
      isValid = false;
    }

    if (!isValid) {
      toast.error("Please correct the highlighted fields before submitting.");
    }

    return isValid;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;

    if (!isEditing && !isPro && isTeamMemberLimitReached(team.members.length, team.id, team.ownerId, team.memberLimit)) {
      setIsLimitError(true);
      setGlobalError(
        `You have reached the maximum limit of ${team.memberLimit} team members allowed on your plan. Deleting members does not grant additional creation slots. Please upgrade your plan.`
      );
      return;
    }

    setIsSubmitting(true);
    setGlobalError(null);
    setIsLimitError(false);

    // Clean socials payload
    const cleanSocials = socials.map((s) => ({
      platform: s.platform,
      url: s.url.trim(),
    }));

    try {
      if (isEditing && member) {
        // Full Name Lock: Always preserve original member.name when editing
        const lockedName = (member.name && member.name.trim()) ? member.name.trim() : name.trim();
        await updateTeamMember(member.id, {
          name: lockedName,
          email: email.trim().toLowerCase(),
          jobTitle: jobTitle.trim(),
          phone: phone.trim(),
          photoUrl: photoUrl.trim(),
          socials: cleanSocials,
        });
        showToast(`Updated "${lockedName}".`);
      } else {
        await addTeamMember({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          jobTitle: jobTitle.trim(),
          phone: phone.trim(),
          photoUrl: photoUrl.trim(),
          socials: cleanSocials,
        });
        recordTeamMemberCreated(team.id, team.ownerId);
        showToast(`Added "${name.trim()}" to team signatures.`);
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Failed to save team member:", err);
      if (err instanceof ApiError) {
        if (err.code === "TEAM_MEMBER_LIMIT_REACHED") {
          setIsLimitError(true);
          setGlobalError(
            err.message ||
              `You have reached the maximum limit of ${team.memberLimit} team members allowed on your plan.`
          );
        } else if (err.code === "TEAM_MEMBER_EXISTS") {
          setEmailError("This email is already on your team.");
        } else {
          setGlobalError(err.message || "Failed to save team member.");
        }
      } else if (err instanceof Error) {
        setGlobalError(err.message);
      } else {
        setGlobalError("Failed to save team member. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto cursor-pointer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="member-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isUploadingPhoto) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl transition max-h-[92vh] flex flex-col overflow-hidden cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9]">
          <h3
            id="member-modal-title"
            className="text-lg font-bold text-[#0B1A3D]"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            {isEditing ? "Edit Team Member" : "Add Team Member"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting || isUploadingPhoto}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
            aria-label="Close modal"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Global Error Banner */}
        {globalError && (
          <div className="mx-6 mt-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center justify-between">
            <span>{globalError}</span>
            {isLimitError && (
              <Link
                href="/pricing?from=sidebar"
                className="ml-3 font-semibold text-[#245FD4] underline hover:text-[#1D4ED8] whitespace-nowrap"
              >
                Upgrade Plan &rarr;
              </Link>
            )}
          </div>
        )}

        {/* Main Body: split screen on desktop */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Form */}
          <form
            id="member-form"
            noValidate
            onSubmit={handleSubmit}
            className="lg:col-span-7 space-y-4"
          >
            {/* Full Name */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-[#0B1A3D]">
                  Full name <span className="text-rose-500">*</span>
                </label>
                {isEditing && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                    <svg className="w-2.5 h-2.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    Locked
                  </span>
                )}
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                disabled={isEditing}
                placeholder="e.g. Sara Ahmed"
                maxLength={MAX_LENGTH.NAME}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
                  isEditing
                    ? "border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed select-none"
                    : nameError
                    ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200 text-[#0B1A3D]"
                    : "border-[#E2E8F0] focus:border-[#245FD4] focus:ring-[#245FD4]/20 text-[#0B1A3D]"
                }`}
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
              />
              {isEditing ? (
                <p className="mt-1 text-xs text-slate-400">
                  {isPro
                    ? "Full name is locked once member is created to preserve member identity."
                    : "Full name is locked to preserve member identity on the Free plan."}
                </p>
              ) : nameError ? (
                <p className="mt-1 text-xs text-rose-500">{nameError}</p>
              ) : null}
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-[#0B1A3D] mb-1">
                Email address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                placeholder="e.g. sara@company.com"
                maxLength={MAX_LENGTH.EMAIL}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0B1A3D] placeholder-[#94A3B8] transition focus:outline-none focus:ring-2 ${
                  emailError
                    ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                    : "border-[#E2E8F0] focus:border-[#245FD4] focus:ring-[#245FD4]/20"
                }`}
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
              />
              {emailError && (
                <p className="mt-1 text-xs text-rose-500">{emailError}</p>
              )}
            </div>

            {/* Job Title & Phone in grid (rendered dynamically based on template support) */}
            {(supportedFields.supportsJobTitle || supportedFields.supportsPhone) && (
              <div
                className={`grid gap-4 ${
                  supportedFields.supportsJobTitle && supportedFields.supportsPhone
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1"
                }`}
              >
                {supportedFields.supportsJobTitle && (
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1A3D] mb-1">
                      Job title
                    </label>
                    <input
                      type="text"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="e.g. Head of Operations"
                      maxLength={MAX_LENGTH.JOB_TITLE}
                      className="w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-sm text-[#0B1A3D] placeholder-[#94A3B8] transition focus:border-[#245FD4] focus:outline-none focus:ring-2 focus:ring-[#245FD4]/20"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    />
                  </div>
                )}

                {supportedFields.supportsPhone && (
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1A3D] mb-1">
                      Phone number
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => {
                        setPhone(sanitizePhone(e.target.value));
                        if (phoneError) setPhoneError(null);
                      }}
                      placeholder="e.g. +1 555 234 8890"
                      maxLength={MAX_LENGTH.PHONE}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#0B1A3D] placeholder-[#94A3B8] transition focus:outline-none focus:ring-2 ${
                        phoneError
                          ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
                          : "border-[#E2E8F0] focus:border-[#245FD4] focus:ring-[#245FD4]/20"
                      }`}
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    />
                    {phoneError && (
                      <p className="mt-1 text-xs text-rose-500">{phoneError}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Social links (optional - only shown if template supports socials) */}
            {supportedFields.supportsSocials && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#0B1A3D]">
                    Social links <span className="font-normal text-[#64748B]">(optional)</span>
                  </label>
                  {socials.length < TEAM_SOCIAL_PLATFORMS.length && (
                    <button
                      type="button"
                      onClick={handleAddSocialLink}
                      className="text-xs font-semibold text-[#245FD4] hover:text-[#1D4ED8] transition cursor-pointer"
                    >
                      + Add link
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-[#64748B] mb-2.5">
                  Leave empty to hide the social icons on this signature.
                </p>

                {socials.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-slate-50/50 p-3 text-center">
                    <p className="text-xs text-[#94A3B8]">
                      No social links added. Click &ldquo;+ Add link&rdquo; to add per-member profiles.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {socials.map((item, index) => {
                      const error = socialErrors[index];
                      return (
                        <div key={index} className="space-y-1">
                          <div className="flex items-center gap-2">
                            {/* Platform select */}
                            <Select
                              value={item.platform}
                              onValueChange={(value) =>
                                handlePlatformChange(index, value as TeamMemberSocialPlatform)
                              }
                              aria-label={`Social platform ${index + 1}`}
                              className="w-[130px] shrink-0 bg-white px-2.5 text-xs font-medium sm:w-[145px]"
                              options={TEAM_SOCIAL_PLATFORMS.map((plat) => {
                                const isSelectedElsewhere = socials.some(
                                  (s, i) => i !== index && s.platform === plat
                                );
                                return {
                                  value: plat,
                                  label: `${SOCIAL_PLATFORM_LABELS[plat]}${isSelectedElsewhere ? " (Used)" : ""}`,
                                  disabled: isSelectedElsewhere,
                                };
                              })}
                            />

                            {/* URL input */}
                            <input
                              type="url"
                              value={item.url}
                              onChange={(e) => handleUrlChange(index, e.target.value)}
                              placeholder={SOCIAL_PLATFORM_EXAMPLES[item.platform] || "https://"}
                              maxLength={MAX_LENGTH.SOCIAL_URL}
                              className={`flex-1 min-w-0 rounded-xl border px-3 py-2 text-xs text-[#0B1A3D] placeholder-[#94A3B8] transition focus:outline-none focus:ring-2 ${
                                error
                                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                                  : "border-[#E2E8F0] focus:border-[#245FD4] focus:ring-[#245FD4]/20"
                              }`}
                            />

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveSocialLink(index)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                              title="Remove link"
                              aria-label="Remove social link"
                            >
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                          {error && (
                            <p className="text-[11px] text-rose-500 pl-1">{error}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Photo Upload (only shown if template supports photo) */}
            {supportedFields.supportsPhoto && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-[#0B1A3D] mb-1.5">
                  Member photo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg, .png"
                  onChange={handlePhotoFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-4">
                  {photoUrl ? (
                    <div className="relative h-14 w-14 shrink-0 rounded-full overflow-hidden border border-[#CBD5E1] bg-slate-100">
                      <Image
                        src={photoUrl}
                        alt={name || "Photo"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-dashed border-[#CBD5E1] bg-slate-50 text-[#94A3B8]">
                      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingPhoto}
                        className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E293B] hover:bg-slate-50 transition cursor-pointer"
                      >
                        {isUploadingPhoto
                          ? "Uploading..."
                          : photoUrl
                          ? "Change photo"
                          : "Upload photo"}
                      </button>

                      {photoUrl && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] text-[#94A3B8]">
                      JPG or PNG up to 2MB
                    </span>
                  </div>
                </div>
                {photoError && (
                  <p className="mt-1.5 text-xs text-rose-500">{photoError}</p>
                )}
              </div>
            )}
          </form>

          {/* Right: Live Preview Panel */}
          <div className="lg:col-span-5 flex flex-col">
            <label className="block text-xs font-semibold text-[#0B1A3D] mb-1.5">
              Live Preview
            </label>
            <div className="flex-1 rounded-2xl border border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-[#F1F5F9] p-4 flex flex-col justify-center items-center overflow-hidden min-h-[220px]">
              <div className="w-full max-w-[480px] bg-white rounded-xl shadow-xs border border-[#EBF0F7] p-2 overflow-hidden">
                <SignaturePreviewFrame html={previewHtml} />
              </div>
              <p className="mt-3 text-[11px] text-[#94A3B8] text-center">
                Updates automatically as you type
              </p>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[#F1F5F9] bg-[#FAFAFA]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting || isUploadingPhoto}
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#475569] hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="member-form"
            disabled={isSubmitting || isUploadingPhoto}
            className="flex items-center gap-2 rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-2 text-xs sm:text-sm font-semibold text-white transition shadow-xs hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Saving...</span>
              </>
            ) : (
              <span>{isEditing ? "Save changes" : "Add member"}</span>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Team Member Photo Crop Modal */}
      <ImageCropModal
        isOpen={Boolean(memberCropSrc)}
        imageSrc={memberCropSrc}
        fileName={memberCropFileName}
        title="Crop Member Photo"
        description="Drag to reposition and zoom the member profile photo within the circle."
        onClose={handleCloseMemberCrop}
        onApply={handleApplyMemberCrop}
      />
    </div>
  );
}
