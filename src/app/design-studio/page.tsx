"use client";

import {
  Suspense,
  useEffect,
  useState,
  useReducer,
  useRef,
  useCallback,
  useDeferredValue,
  useMemo,
  ChangeEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardTopBar from "@/components/dashboard/DashboardTopBar";
import {
  UserProfile,
  getCurrentUser,
  logoutUser,
  isSignatureLimitError,
} from "@/app/lib/api";
import { isSignatureLimitReached } from "@/lib/signatures/lifetimeTracker";
import {
  clearAuthSession,
  getStoredRefreshToken,
  getStoredUser,
  getStoredSettings,
  getStoredAvatarUrl,
} from "@/app/lib/auth";
import { mapToValidTemplateFont } from "@/lib/templates/designs/shared";
import { getSignatureRepository } from "@/lib/signatures/repository";
import { getEditHref } from "@/lib/signatures/kind";
import { SavedSignature, StudioSavedSignature } from "@/types/signature";
import {
  StudioSignatureData,
  FreeElement,
  FreeTextElement,
  FreeCtaElement,
  FreeImageElement,
  FreeLogoElement,
  FreeSocialElement,
} from "@/types/studio";
import { compressImageToBlob, isAllowedJpgOrPng } from "@/lib/imageUtils";
import { uploadSignatureImage } from "@/lib/uploads";
import { generateFreeHtml } from "@/lib/studio/free/renderFreeHtml";
import { isValidEmail, isValidPhone, isValidWebUrl, hasValidSignatureIdentity, isGenericPlaceholder } from "@/lib/validation";
import { useIsPremium } from "@/lib/premium";
import { studioHistoryReducer } from "@/lib/studio/free/history";
import { expandSelection } from "@/lib/studio/free/selection";
import { migrateFlowToFree } from "@/lib/studio/free/migrate";
import {
  findFreeSpot,
  rectsOverlap,
  resolveOverlap,
  snap,
} from "@/lib/studio/free/geometry";
import {
  INITIAL_STUDIO_DATA,
  StudioShape,
  StudioSocialStyle,
  StudioTheme,
  StudioButtonStyle,
  ALLOWED_STUDIO_FONTS,
} from "@/lib/studio/types";
import { STUDIO_SOLID_COLORS } from "@/lib/studio/constants";
import { getSocialElementHeight } from "@/lib/studio/shared";
import PremiumLockedModal from "@/components/studio/PremiumLockedModal";
import DesignStudioSkeleton from "@/components/skeletons/DesignStudioSkeleton";
import PreviewSignatureModal from "@/components/studio/PreviewSignatureModal";
import ImageCropModal from "@/components/common/ImageCropModal";
import SaveSuccessModal from "@/components/signatures/SaveSuccessModal";
import LimitOverwriteModal from "@/components/signatures/LimitOverwriteModal";
import FloatingToolbar, { CanvasAlignment, TeamFieldBind } from "@/components/studio/FloatingToolbar";
import { isTouchDevice } from "@/hooks/useIsTouchDevice";
import EditDetailsModal from "@/components/studio/EditDetailsModal";
import FreeCanvas from "@/components/studio/FreeCanvas";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import GettingStartedModal from "@/components/dashboard/GettingStartedModal";
import { hasAcknowledgedOnboarding } from "@/lib/onboarding";

/** Marker for a pending browser-Back navigation in the leave-confirmation dialog. */
const STUDIO_BACK_NAVIGATION = "__studio_back__";

function generateUniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

function DesignStudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const duplicateId = searchParams.get("duplicate");
  const isPremium = useIsPremium();

  // Auth & Session
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Edit Signature tracking
  const [editingSignatureId, setEditingSignatureId] = useState<string | null>(null);
  const currentEditingIdRef = useRef<string | null>(null);

  // Responsive Segmented Control for < lg screens
  const [mobileTab, setMobileTab] = useState<"canvas" | "tools">("canvas");

  // History Store (Undo / Redo 50 steps)
  const [historyState, dispatch] = useReducer(studioHistoryReducer, {
    past: [],
    present: INITIAL_STUDIO_DATA,
    future: [],
  });
  const state = historyState.present;
  const deferredStudioState = useDeferredValue(state);

  // Canvas Zoom State
  const [zoom, setZoom] = useState(100);

  // Hide Field Labels on Canvas
  const [hideLabels, setHideLabels] = useState(true);

  // Autosave Status
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");

  // Modals & Feedback
  const [premiumModalOpen, setPremiumModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingSidebarHref, setPendingSidebarHref] = useState<string | null>(null);

  // Save Signature Flow
  const [isSaving, setIsSaving] = useState(false);
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [signatureName, setSignatureName] = useState("");
  const [savedSignatureRecord, setSavedSignatureRecord] = useState<SavedSignature | null>(null);
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  // Canvas Selection & Details Popover
  const [selection, setSelection] = useState<string[]>([]);
  const selectedIds = useMemo(() => expandSelection(state.elements || [], selection), [state.elements, selection]);
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const setSelectedId = useCallback((id: string | null) => setSelection(id ? [id] : []), []);
  const [isEditDetailsOpen, setIsEditDetailsOpen] = useState(false);
  const [editDetailsSection, setEditDetailsSection] = useState<"all" | "socials">("all");

  // File Upload Refs
  const logoUploadInputRef = useRef<HTMLInputElement>(null);
  const imageUploadInputRef = useRef<HTMLInputElement>(null);
  const bannerUploadInputRef = useRef<HTMLInputElement>(null);
  const [bannerCropSrc, setBannerCropSrc] = useState<string | null>(null);
  const [bannerCropFileName, setBannerCropFileName] = useState("banner.png");

  // Canvas container ref
  const canvasAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedIds.length) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        target.closest("[data-studio-canvas-workspace]") ||
        target.closest("[data-floating-toolbar]") ||
        target.closest("[data-edit-details-modal]") ||
        target.closest("[data-studio-tools]") ||
        target.closest("aside")
      ) {
        return;
      }
      setSelectedId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [selectedIds.length, setSelectedId]);

  // Collapsible Tool Sections (all open by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    elements: true,
    fonts: true,
    colors: true,
    shapes: true,
    socials: true,
    themes: true,
    layout: true,
    teamFields: true,
    buttons: true,
  });

  function toggleSection(key: string) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Toast Helper
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  function handleSidebarNavigationRequest(href: string) {
    if (isLoading || !state.elements?.length) return false;
    if (typeof window !== "undefined") {
      const destination = new URL(href, window.location.origin);
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search
      ) {
        return false;
      }
    }
    setPendingSidebarHref(href);
    return true;
  }

  // Mobile/tablet browser Back (or swipe-back) with unsaved work: show the same
  // "Save your design before leaving?" prompt as the hamburger menu. A guard
  // history entry absorbs the first Back; desktop navigation is unchanged.
  const hasUnsavedDesign = !isLoading && Boolean(state.elements?.length);
  const backGuardActiveRef = useRef(false);
  const hasUnsavedDesignRef = useRef(hasUnsavedDesign);
  useEffect(() => {
    hasUnsavedDesignRef.current = hasUnsavedDesign;
  }, [hasUnsavedDesign]);

  useEffect(() => {
    if (!hasUnsavedDesign || backGuardActiveRef.current) return;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    // Keep Next.js' own history state so its router treats the entry as a normal one.
    window.history.pushState({ ...(window.history.state || {}), studioBackGuard: true }, "", window.location.href);
    backGuardActiveRef.current = true;
  }, [hasUnsavedDesign]);

  useEffect(() => {
    function handlePopState() {
      if (!backGuardActiveRef.current) return;
      backGuardActiveRef.current = false;
      if (hasUnsavedDesignRef.current) {
        // Stay on the page (re-arm the guard) and ask first.
        window.history.pushState({ ...(window.history.state || {}), studioBackGuard: true }, "", window.location.href);
        backGuardActiveRef.current = true;
        setPendingSidebarHref(STUDIO_BACK_NAVIGATION);
      } else {
        window.history.back();
      }
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function resolveSidebarNavigation(keepDraft: boolean) {
    if (!pendingSidebarHref) return;

    const userId = user?.id || getStoredUser()?.id;
    if (userId) {
      const draftKey = editingSignatureId
        ? `sig_studio_draft_${userId}_${editingSignatureId}`
        : `sig_studio_draft_${userId}`;
      try {
        if (keepDraft) {
          localStorage.setItem(draftKey, JSON.stringify(state));
        } else {
          localStorage.removeItem(draftKey);
        }
      } catch {
        // Continue navigation even if browser storage is unavailable.
      }
    }

    const destination = pendingSidebarHref;
    setPendingSidebarHref(null);
    if (destination === STUDIO_BACK_NAVIGATION) {
      // Step over the guard entry and the studio entry itself.
      backGuardActiveRef.current = false;
      window.history.go(-2);
      return;
    }
    router.push(destination);
  }

  // Global Undo / Redo Shortcuts (Cmd/Ctrl + Z, Cmd/Ctrl + Shift + Z)
  useEffect(() => {
    function handleHistoryShortcuts(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === "z" || e.key === "Z")) {
        e.preventDefault();
        if (e.shiftKey) {
          dispatch({ type: "REDO" });
        } else {
          dispatch({ type: "UNDO" });
        }
      } else if ((e.metaKey || e.ctrlKey) && (e.key === "y" || e.key === "Y")) {
        e.preventDefault();
        dispatch({ type: "REDO" });
      }
    }

    window.addEventListener("keydown", handleHistoryShortcuts);
    return () => window.removeEventListener("keydown", handleHistoryShortcuts);
  }, []);

  // Load Signature for Edit or Restore Draft
  useEffect(() => {
    let isCancelled = false;

    async function initPage() {
      const cachedUser = getStoredUser();
      if (cachedUser && !isCancelled) {
        setUser(cachedUser);
      }

      let activeUser: UserProfile | null = cachedUser;
      try {
        activeUser = await getCurrentUser();
        if (!isCancelled) {
          setUser(activeUser);
        }
      } catch (err) {
        console.warn("Session expired or invalid, redirecting to login:", err);
        clearAuthSession();
        router.replace("/login?redirect=/design-studio");
        return;
      }

      const userId = activeUser.id;

      if (editId) {
        if (currentEditingIdRef.current === editId) {
          if (!isCancelled) setIsLoading(false);
          return;
        }

        try {
          const repo = getSignatureRepository();
          const stored = await repo.get(editId);
          if (isCancelled) return;

          if (!stored) {
            showToast("Signature not found");
            router.replace("/design-studio");
            return;
          }

          if (stored.kind !== "studio") {
            router.replace(getEditHref(stored));
            return;
          }

          setEditingSignatureId(stored.id);
          setSignatureName(stored.name || "My Signature");
          currentEditingIdRef.current = stored.id;

          // Check if there is an existing edit-session draft for this signature
          const editDraftKey = `sig_studio_draft_${userId}_${stored.id}`;
          let loadedData = stored.data as StudioSignatureData;
          try {
            const savedDraft = localStorage.getItem(editDraftKey);
            if (savedDraft) {
              const parsed = JSON.parse(savedDraft);
              if (parsed && typeof parsed === "object") {
                loadedData = { ...INITIAL_STUDIO_DATA, ...parsed };
              }
            }
          } catch {
            // ignore
          }

          // Migrate legacy flow designs if elements is missing
          if (!loadedData.elements) {
            loadedData = migrateFlowToFree(loadedData);
          }

          dispatch({ type: "SET_FULL_STATE", payload: loadedData });
        } catch (loadErr) {
          console.error("Failed to load signature for editing:", loadErr);
          if (!isCancelled) {
            showToast("Failed to load signature");
            router.replace("/design-studio");
          }
          return;
        }
      } else {
        // No edit ID: start with blank canvas and restore draft if present
        setEditingSignatureId(null);
        currentEditingIdRef.current = null;

        const draftKey = `sig_studio_draft_${userId}`;
        let loadedData: StudioSignatureData = INITIAL_STUDIO_DATA;
        let hasSavedDraft = false;
        if (duplicateId) {
          try {
            const sourceSignature = await getSignatureRepository().get(duplicateId);
            if (isCancelled) return;
            if (!sourceSignature || sourceSignature.kind !== "studio") {
              showToast("This saved signature is unavailable in Design Studio");
              router.replace("/design-studio");
              return;
            }
            loadedData = sourceSignature.data as StudioSignatureData;
            if (!loadedData.elements) {
              loadedData = migrateFlowToFree(loadedData);
            }
            setSignatureName(`${sourceSignature.name || "My Signature"} copy`);
            hasSavedDraft = true;
          } catch (loadErr) {
            console.error("Failed to load the signature to duplicate:", loadErr);
            showToast("Failed to load the saved signature");
            router.replace("/design-studio");
            return;
          }
        }

        if (!duplicateId) {
          try {
            const savedDraft = localStorage.getItem(draftKey);
            if (savedDraft) {
              const parsed = JSON.parse(savedDraft);
              if (parsed && typeof parsed === "object") {
                const elements = Array.isArray(parsed.elements) ? parsed.elements : [];
                const isOnlyAutoMigrated =
                  elements.length > 0 &&
                  elements.every(
                    (el: FreeElement) =>
                      typeof el.id === "string" && el.id.startsWith("el_")
                  );

                if (isOnlyAutoMigrated) {
                  try {
                    localStorage.removeItem(draftKey);
                  } catch {
                    // ignore
                  }
                } else if (elements.length > 0) {
                  loadedData = { ...INITIAL_STUDIO_DATA, ...parsed };
                  hasSavedDraft = true;
                }
              }
            }
          } catch {
            // ignore localStorage parsing errors
          }
        }

        if (!hasSavedDraft) {
          const storedSettings = getStoredSettings();
          const storedAvatar = getStoredAvatarUrl();
          const userFullName = `${activeUser.firstName || ""} ${activeUser.lastName || ""}`.trim();
          const shouldIncludePhoto = storedSettings?.includePhoto !== false;
          const userAvatar = shouldIncludePhoto && storedAvatar ? storedAvatar : "";

          loadedData = {
            ...INITIAL_STUDIO_DATA,
            fullName: userFullName || INITIAL_STUDIO_DATA.fullName,
            companyName: activeUser.companyName || INITIAL_STUDIO_DATA.companyName,
            email: activeUser.email || INITIAL_STUDIO_DATA.email,
            themeColor: storedSettings?.brandColor || INITIAL_STUDIO_DATA.themeColor,
            fontFamily: storedSettings?.signatureFont
              ? mapToValidTemplateFont(storedSettings.signatureFont)
              : INITIAL_STUDIO_DATA.fontFamily,
            avatarUrl: userAvatar,
            elements: [],
            canvas: { width: 600, height: 200 },
          };
        }

        dispatch({ type: "SET_FULL_STATE", payload: loadedData });
      }

      if (!isCancelled) {
        setIsLoading(false);
      }
    }

    initPage();

    return () => {
      isCancelled = true;
    };
  }, [editId, duplicateId, router, showToast]);

  // Debounced Autosave to localStorage (600ms)
  useEffect(() => {
    if (!user?.id || isLoading) return;
    const userId = user.id;
    const draftKey = editingSignatureId
      ? `sig_studio_draft_${userId}_${editingSignatureId}`
      : `sig_studio_draft_${userId}`;

    const isCanvasEmpty = !editingSignatureId && (!state.elements || state.elements.length === 0);

    const savingTimer = setTimeout(() => {
      setSaveStatus("saving");
    }, 0);

    const timer = setTimeout(() => {
      try {
        if (isCanvasEmpty) {
          localStorage.removeItem(draftKey);
        } else {
          localStorage.setItem(draftKey, JSON.stringify(state));
        }
        setSaveStatus("saved");
      } catch {
        setSaveStatus("saved");
      }
    }, 600);

    return () => {
      clearTimeout(savingTimer);
      clearTimeout(timer);
    };
  }, [state, user?.id, editingSignatureId, isLoading]);

  // Logout Handler
  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const refreshToken = getStoredRefreshToken();
      await logoutUser(refreshToken || undefined);
    } finally {
      clearAuthSession();
      router.replace("/login");
      router.refresh();
    }
  }

  // 1. Add Text
  function handleAddText() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }

    const elements = state.elements || [];
    const canvas = state.canvas || { width: 600, height: 200 };

    const text = "Your text here";
    const size: "sm" | "md" | "lg" = "md";
    const bold = false;
    const w = 200;
    const h = 24;
    const toastMsg = "Text added";

    const shape = state.design?.shape || "rounded";
    const spot = findFreeSpot({ w, h }, elements, canvas, shape);
    const id = generateUniqueId("txt");
    const newEl: FreeElement = {
      id,
      type: "text",
      text,
      size,
      bold,
      align: "left",
      x: spot.x,
      y: spot.y,
      w,
      h,
      color: state.themeColor || "#000000",
    };
    dispatch({ type: "ADD_ELEMENT", payload: newEl });
    setSelectedId(id);
    showToast(toastMsg);
  }

  // 2. Add Image
  function handleAddImageClick() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }

    imageUploadInputRef.current?.click();
  }

  // Helper to add a specific team field element to the canvas
  function handleAddTeamField(field: TeamFieldBind) {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }

    const elements = state.elements || [];
    const canvas = state.canvas || { width: 600, height: 200 };

    if (field === "photo") {
      const storedAvatar = getStoredAvatarUrl();
      const accountAvatar =
        storedAvatar?.trim() ||
        user?.avatarUrl?.trim() ||
        (state.avatarUrl?.trim() &&
        state.avatarUrl.trim() !== "/daniel-wilson.png" &&
        !state.avatarUrl.trim().endsWith("/daniel-wilson.png")
          ? state.avatarUrl.trim()
          : "");

      if (accountAvatar) {
        const shape = state.design?.shape || "rounded";
        const spot = findFreeSpot({ w: 72, h: 72 }, elements, canvas, shape);
        const id = generateUniqueId("img");
        const newEl: FreeElement = {
          id,
          type: "image",
          url: accountAvatar,
          x: spot.x,
          y: spot.y,
          w: 72,
          h: 72,
          bind: "photo",
        };
        dispatch({ type: "ADD_ELEMENT", payload: newEl });
        setSelectedId(id);
        showToast("Photo added from your account");
      } else {
        imageUploadInputRef.current?.click();
      }
      return;
    }

    let text = "";
    let size: "sm" | "md" | "lg" = "md";
    let bold = false;
    let w = 220;
    let h = 20;

    let icon: "phone" | "email" | "website" | "address" | undefined = undefined;

    if (field === "name") {
      const userFullName =
        `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
        state.fullName?.trim() ||
        "";
      text = userFullName || "Full Name";
      size = "lg";
      bold = true;
      w = Math.max(180, Math.min(320, text.length * 11 + 24));
      h = 24;
    } else if (field === "email") {
      text = user?.email?.trim() || state.email?.trim() || "hello@example.com";
      size = "sm";
      bold = false;
      icon = "email";
      w = Math.max(200, Math.min(320, text.length * 8 + 24));
      h = 20;
    } else if (field === "jobTitle") {
      text = state.jobTitle?.trim() || "Job Title";
      size = "md";
      bold = false;
      w = Math.max(160, Math.min(280, text.length * 8 + 24));
      h = 20;
    } else if (field === "phone") {
      text = state.phone?.trim() || "+1 (555) 000-0000";
      size = "sm";
      bold = false;
      icon = "phone";
      w = 160;
      h = 20;
    } else if (field === "website") {
      text = state.website?.trim() || "https://example.com";
      size = "sm";
      bold = false;
      icon = "website";
      w = Math.max(180, Math.min(320, text.length * 8 + 24));
      h = 20;
    }

    const shape = state.design?.shape || "rounded";
    const spot = findFreeSpot({ w, h }, elements, canvas, shape);
    const id = generateUniqueId("txt");
    const newEl: FreeElement = {
      id,
      type: "text",
      text,
      size,
      bold,
      align: "left",
      x: spot.x,
      y: spot.y,
      w,
      h,
      bind: field,
      color: state.themeColor || "#000000",
      ...(icon ? { icon } : {}),
    };

    dispatch({ type: "ADD_ELEMENT", payload: newEl });
    setSelectedId(id);
    showToast(`${field.charAt(0).toUpperCase() + field.slice(1)} added`);
  }

  async function handleImageFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAllowedJpgOrPng(file)) {
      showToast("Please upload a JPG or PNG image.");
      if (imageUploadInputRef.current) imageUploadInputRef.current.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Please upload an image smaller than 10MB.");
      if (imageUploadInputRef.current) imageUploadInputRef.current.value = "";
      return;
    }

    showToast("Uploading image...");
    try {
      const compressedBlob = await compressImageToBlob(file, 600, 0.85, "logo");
      const publicUrl = await uploadSignatureImage(compressedBlob, "logo");

      // Measure natural aspect ratio
      const img = new Image();
      img.src = publicUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
      const aspect = (img.naturalWidth || 72) / Math.max(1, img.naturalHeight || 72);
      const w = Math.min(200, Math.max(40, Math.round(72 * Math.max(1, aspect))));
      const h = Math.round(w / aspect);

      const isReplacing = state.elements?.some(
        (item) => item.id === selectedId && item.type === "image"
      );
      if (isReplacing && selectedId) {
        dispatch({
          type: "UPDATE_ELEMENT",
          payload: { id: selectedId, updates: { url: publicUrl } },
        });
        showToast("Image updated!");
      } else {
        const canvas = state.canvas || { width: 600, height: 200 };
        const shape = state.design?.shape || "rounded";
        const spot = findFreeSpot({ w, h }, state.elements || [], canvas, shape);
        const id = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newEl: FreeElement = {
          id,
          type: "image",
          url: publicUrl,
          x: spot.x,
          y: spot.y,
          w,
          h,
        };
        dispatch({ type: "ADD_ELEMENT", payload: newEl });
        setSelectedId(id);
        showToast("Image added!");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to upload image.";
      showToast(message);
    } finally {
      if (imageUploadInputRef.current) imageUploadInputRef.current.value = "";
    }
  }

  // 3. Add Logo
  function handleAddLogoClick() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }
    logoUploadInputRef.current?.click();
  }

  async function handleLogoFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAllowedJpgOrPng(file)) {
      showToast("Please upload a JPG or PNG image.");
      if (logoUploadInputRef.current) logoUploadInputRef.current.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Please upload an image smaller than 10MB.");
      if (logoUploadInputRef.current) logoUploadInputRef.current.value = "";
      return;
    }

    showToast("Uploading logo...");
    try {
      const compressedBlob = await compressImageToBlob(file, 400, 0.85, "logo");
      const publicUrl = await uploadSignatureImage(compressedBlob, "logo");

      const img = new Image();
      img.src = publicUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
      const aspect = (img.naturalWidth || 100) / Math.max(1, img.naturalHeight || 60);
      const w = Math.min(120, Math.max(40, Math.round(60 * Math.max(1, aspect))));
      const h = Math.round(w / aspect);

      const isReplacing = state.elements?.some(
        (item) => item.id === selectedId && item.type === "logo"
      );
      if (isReplacing && selectedId) {
        dispatch({
          type: "UPDATE_ELEMENT",
          payload: { id: selectedId, updates: { url: publicUrl } },
        });
        showToast("Logo updated!");
      } else {
        const canvas = state.canvas || { width: 600, height: 200 };
        const shape = state.design?.shape || "rounded";
        const spot = findFreeSpot({ w, h }, state.elements || [], canvas, shape);
        const id = `logo_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newEl: FreeElement = {
          id,
          type: "logo",
          url: publicUrl,
          x: spot.x,
          y: spot.y,
          w,
          h,
        };
        dispatch({ type: "ADD_ELEMENT", payload: newEl });
        setSelectedId(id);
        showToast("Logo added!");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to upload logo.";
      showToast(message);
    } finally {
      if (logoUploadInputRef.current) logoUploadInputRef.current.value = "";
    }
  }

  // 4. Add Divider
  function handleAddDivider() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }
    const canvas = state.canvas || { width: 600, height: 200 };
    const shape = state.design?.shape || "rounded";
    const spot = findFreeSpot({ w: 240, h: 1 }, state.elements || [], canvas, shape);
    const id = `div_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newEl: FreeElement = {
      id,
      type: "divider",
      orientation: "horizontal",
      thickness: 1,
      x: spot.x,
      y: spot.y,
      w: 240,
      h: 1,
    };
    dispatch({ type: "ADD_ELEMENT", payload: newEl });
    setSelectedId(id);
    showToast("Horizontal divider added");
  }

  // 5. Social Icons
  function handleSocialIconsClick() {
    const existingSocial = state.elements?.find((el) => el.type === "social");
    if (existingSocial) {
      setSelectedId(existingSocial.id);
      setEditDetailsSection("socials");
      setIsEditDetailsOpen(true);
      return;
    }

    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }

    const canvas = state.canvas || { width: 600, height: 200 };
    const shape = state.design?.shape || "rounded";
    const spot = findFreeSpot({ w: 140, h: 24 }, state.elements || [], canvas, shape);
    const id = `soc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newEl: FreeElement = {
      id,
      type: "social",
      x: spot.x,
      y: spot.y,
      w: 140,
      h: 24,
    };
    dispatch({ type: "ADD_ELEMENT", payload: newEl });
    setSelectedId(id);
    setEditDetailsSection("socials");
    setIsEditDetailsOpen(true);
  }

  // 6. Add CTA
  function handleAddCta() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }
    const canvas = state.canvas || { width: 600, height: 200 };
    const shape = state.design?.shape || "rounded";
    const spot = findFreeSpot({ w: 140, h: 36 }, state.elements || [], canvas, shape);
    const id = `cta_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newEl: FreeElement = {
      id,
      type: "cta",
      label: "Book a Call",
      url: "",
      x: spot.x,
      y: spot.y,
      w: 140,
      h: 36,
    };
    dispatch({ type: "ADD_ELEMENT", payload: newEl });
    setSelectedId(id);
    showToast("CTA button added");
  }

  // 7. Add Banner
  function handleAddBannerClick() {
    if ((state.elements?.length || 0) >= 40) {
      showToast("Maximum of 40 elements reached.");
      return;
    }
    bannerUploadInputRef.current?.click();
  }

  async function handleBannerFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAllowedJpgOrPng(file)) {
      showToast("Please upload a JPG or PNG image.");
      if (bannerUploadInputRef.current) bannerUploadInputRef.current.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast("Please upload an image smaller than 10MB.");
      if (bannerUploadInputRef.current) bannerUploadInputRef.current.value = "";
      return;
    }

    setBannerCropSrc(URL.createObjectURL(file));
    setBannerCropFileName(file.name);
    if (bannerUploadInputRef.current) bannerUploadInputRef.current.value = "";
  }

  function handleCloseBannerCrop() {
    if (bannerCropSrc) URL.revokeObjectURL(bannerCropSrc);
    setBannerCropSrc(null);
  }

  async function handleApplyBannerCrop(croppedFile: File) {
    showToast("Uploading banner...");
    try {
      const compressedBlob = await compressImageToBlob(croppedFile, 600, 0.85, "logo");
      const publicUrl = await uploadSignatureImage(compressedBlob, "logo");

      const canvasWidth = state.canvas?.width || 600;
      const canvasHeight = state.canvas?.height || 200;

      const isReplacing = state.elements?.some(
        (item) => item.id === selectedId && item.type === "banner"
      );
      if (isReplacing && selectedId) {
        dispatch({
          type: "UPDATE_ELEMENT",
          payload: {
            id: selectedId,
            updates: { url: publicUrl, x: 0, y: 0, w: canvasWidth, h: canvasHeight },
          },
        });
        showToast("Banner updated!");
      } else {
        const id = `ban_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newEl: FreeElement = {
          id,
          type: "banner",
          url: publicUrl,
          x: 0,
          y: 0,
          w: canvasWidth,
          h: canvasHeight,
        };
        dispatch({ type: "ADD_ELEMENT", payload: newEl });
        setSelectedId(id);
        showToast("Banner added!");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to upload banner.";
      showToast(message);
    } finally {
    }
  }

  // Canvas Alignment Handler
  function handleCanvasAlignment(id: string, alignment: CanvasAlignment) {
    const el = state.elements?.find((item) => item.id === id);
    if (!el || el.locked) return;
    const canvasW = state.canvas?.width || 600;
    const canvasH = state.canvas?.height || 200;

    let newX = el.x;
    let newY = el.y;

    if (alignment === "left") newX = 0;
    if (alignment === "center") newX = Math.round((canvasW - el.w) / 2);
    if (alignment === "right") newX = canvasW - el.w;
    if (alignment === "top") newY = 0;
    if (alignment === "middle") newY = Math.round((canvasH - el.h) / 2);
    if (alignment === "bottom") newY = canvasH - el.h;

    const candidate = { ...el, x: snap(newX, 4), y: snap(newY, 4) };
    const others = (state.elements || []).filter((item) => item.id !== id);

    const hasOverlap = others.some((other) => rectsOverlap(candidate, other));
    if (hasOverlap) {
      const resolved = resolveOverlap(
        candidate,
        others,
        { width: canvasW, height: canvasH },
        { x: el.x, y: el.y }
      );
      if (resolved.x === el.x && resolved.y === el.y) {
        showToast("Elements cannot overlap in email signatures");
        return;
      }
      dispatch({ type: "MOVE_ELEMENT", payload: { id, x: resolved.x, y: resolved.y } });
    } else {
      dispatch({ type: "MOVE_ELEMENT", payload: { id, x: candidate.x, y: candidate.y } });
    }
  }

  // Save Signature to API Repository
  async function handleSaveSignature(nameOverride?: string) {
    if (!state.elements?.length) {
      showToast("Please add and customize your signature details before saving.");
      return;
    }

    // Require at least a customized Name or valid Email before saving to prevent saving incomplete signatures with generic placeholders
    const nameEl = state.elements.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        (("bind" in el && el.bind === "name") || el.size === "lg") &&
        Boolean(el.text?.trim()) &&
        !isGenericPlaceholder(el.text)
    );

    const emailEl = state.elements.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        (("bind" in el && el.bind === "email") || el.icon === "email") &&
        Boolean(el.text?.trim()) &&
        isValidEmail(el.text) &&
        !isGenericPlaceholder(el.text)
    );

    const effectiveName = nameEl?.text;
    const effectiveEmail = emailEl?.text;

    if (!hasValidSignatureIdentity({ fullName: effectiveName, email: effectiveEmail })) {
      showToast("Please add at least your Name or Email before saving your signature.");
      return;
    }

    const ctaWithoutUrl = state.elements.find(
      (el): el is Extract<FreeElement, { type: "cta" }> =>
        el.type === "cta" && !isValidWebUrl(el.url || "")
    );
    if (ctaWithoutUrl) {
      setSelectedId(ctaWithoutUrl.id);
      showToast("Enter a valid destination URL for every CTA button before saving.");
      return;
    }

    // Validate email and phone fields before saving
    const invalidEmailEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        "bind" in el &&
        el.bind === "email" &&
        Boolean(el.text?.trim()) &&
        !isValidEmail(el.text)
    );
    if (invalidEmailEl) {
      setSelectedId(invalidEmailEl.id);
      showToast("Please enter a valid email address before saving.");
      return;
    }

    const invalidPhoneEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        "bind" in el &&
        el.bind === "phone" &&
        Boolean(el.text?.trim()) &&
        !isValidPhone(el.text)
    );
    if (invalidPhoneEl) {
      setSelectedId(invalidPhoneEl.id);
      showToast("Please enter a valid phone number before saving.");
      return;
    }

    const invalidWebsiteEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        (("bind" in el && el.bind === "website") || el.icon === "website") &&
        Boolean(el.text?.trim()) &&
        !isValidWebUrl(el.text)
    );
    if (invalidWebsiteEl) {
      setSelectedId(invalidWebsiteEl.id);
      showToast("Please enter a valid website address (e.g. company.com) before saving.");
      return;
    }

    if (!editingSignatureId && !editId && isSignatureLimitReached()) {
      setLimitModalOpen(true);
      return;
    }
    if (!editingSignatureId && nameOverride === undefined) {
      setSignatureName((current) => current || "My Signature");
      setIsNameDialogOpen(true);
      return;
    }
    setIsSaving(true);
    try {
      const repo = getSignatureRepository();
      const firstTextEl = state.elements?.find(
        (el): el is FreeTextElement => el.type === "text" && Boolean(el.text.trim())
      );
      const firstText = firstTextEl?.text;
      const suggestedName = state.fullName?.trim()
        ? `${state.fullName.trim()}'s Signature`
        : firstText?.trim()
        ? `${firstText.trim()}'s Signature`
        : "My Signature";
      const sigName = nameOverride?.trim() || signatureName.trim() || suggestedName;

      const firstImageEl = state.elements?.find(
        (el): el is FreeImageElement => el.type === "image" && Boolean(el.url?.trim())
      );
      const firstLogoEl = state.elements?.find(
        (el): el is FreeLogoElement => el.type === "logo" && Boolean(el.url?.trim())
      );
      const trimmedAvatar = state.avatarUrl?.trim() || firstImageEl?.url?.trim() || "";
      const avatarUrl =
        trimmedAvatar === "/daniel-wilson.png" || trimmedAvatar.endsWith("/daniel-wilson.png")
          ? ""
          : trimmedAvatar;
      const companyLogoUrl = state.companyLogoUrl?.trim() || firstLogoEl?.url?.trim() || "";

      const payloadData: StudioSignatureData = {
        ...state,
        fullName: state.fullName?.trim() || firstText?.trim() || "",
        avatarUrl,
        companyLogoUrl,
        extras: [],
      };

      const saved = await repo.save({
        ...(editingSignatureId ? { id: editingSignatureId } : {}),
        name: sigName,
        templateId: "design-studio",
        data: payloadData,
      });

      // Clear active draft after successful save
      if (user?.id) {
        const activeDraftKey = editingSignatureId
          ? `sig_studio_draft_${user.id}_${editingSignatureId}`
          : `sig_studio_draft_${user.id}`;
        try {
          localStorage.removeItem(activeDraftKey);
        } catch {
          // ignore
        }
      }

      setEditingSignatureId(saved.id);
      setSignatureName(saved.name || sigName);
      currentEditingIdRef.current = saved.id;
      const fullSavedRecord: StudioSavedSignature = {
        id: saved.id,
        kind: "studio",
        templateId: "design-studio",
        templateVersion: saved.templateVersion ?? 1,
        name: saved.name || sigName,
        createdAt: saved.createdAt,
        updatedAt: saved.updatedAt,
        data: {
          ...payloadData,
          ...(saved.kind === "studio" ? saved.data : {}),
          canvas: payloadData.canvas,
          elements: payloadData.elements,
          design: payloadData.design,
        },
      };
      setSavedSignatureRecord(fullSavedRecord);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("sig_count_update"));
      }
    } catch (err: unknown) {
      if (isSignatureLimitError(err)) {
        setLimitModalOpen(true);
      } else {
        const msg = err instanceof Error ? err.message : "Failed to save signature.";
        showToast(msg);
      }
    } finally {
      setIsSaving(false);
    }
  }

  // Zoom Helpers
  function handleZoomIn() {
    setZoom((z) => Math.min(200, z + 25));
  }

  function handleZoomOut() {
    setZoom((z) => Math.max(50, z - 25));
  }

  const handleZoomFit = useCallback(() => {
    if (canvasAreaRef.current) {
      const containerWidth = canvasAreaRef.current.clientWidth;
      const available = containerWidth - 40;
      const fitZoom = Math.min(100, Math.max(35, Math.round((available / 600) * 100)));
      setZoom(fitZoom);
    } else {
      setZoom(100);
    }
  }, []);

  // Default zoom on small screens: 50% on phones, fit-to-width on tablets.
  // Runs once the canvas is mounted (after loading) and again only when the
  // viewport WIDTH changes, so the mobile URL bar showing/hiding (a height-only
  // resize) does not reset a zoom level the user picked. Desktop is untouched.
  useEffect(() => {
    if (isLoading) return;
    let lastWidth = -1;
    function autoFitOnSmallScreens() {
      const width = window.innerWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      if (width < 640) {
        setZoom(50);
      } else if (width < 1024) {
        handleZoomFit();
      }
    }
    autoFitOnSmallScreens();
    window.addEventListener("resize", autoFitOnSmallScreens);
    return () => window.removeEventListener("resize", autoFitOnSmallScreens);
  }, [handleZoomFit, isLoading]);

  // Premium lock click helper
  function handlePremiumClick() {
    if (!isPremium) {
      setPremiumModalOpen(true);
    }
  }

  const displayName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : "Member";

  const selectedElement = state.elements?.find((el) => el.id === selectedId);
  const fullSignatureHtml = useMemo(
    () => generateFreeHtml(deferredStudioState, { preview: true }),
    [deferredStudioState]
  );

  function handleShapeChange(shape: StudioShape) {
    if (selectedElement && selectedId) {
      dispatch({
        type: "UPDATE_ELEMENT",
        payload: { id: selectedId, updates: { shape } },
      });
      showToast(`Updated ${selectedElement.type} shape to ${shape}`);
      return;
    }

    dispatch({ type: "SET_SHAPE", payload: shape });
    showToast(`Updated canvas shape to ${shape}`);
  }

  function handleOpenPreview() {
    const invalidWebsiteEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        (("bind" in el && el.bind === "website") || el.icon === "website") &&
        Boolean(el.text?.trim()) &&
        !isValidWebUrl(el.text)
    );
    if (invalidWebsiteEl) {
      setSelectedId(invalidWebsiteEl.id);
      showToast("Please enter a valid website address (e.g. company.com).");
      return;
    }

    const invalidEmailEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        "bind" in el &&
        el.bind === "email" &&
        Boolean(el.text?.trim()) &&
        !isValidEmail(el.text)
    );
    if (invalidEmailEl) {
      setSelectedId(invalidEmailEl.id);
      showToast("Please enter a valid email address.");
      return;
    }

    const invalidPhoneEl = state.elements?.find(
      (el): el is FreeTextElement =>
        el.type === "text" &&
        "bind" in el &&
        el.bind === "phone" &&
        Boolean(el.text?.trim()) &&
        !isValidPhone(el.text)
    );
    if (invalidPhoneEl) {
      setSelectedId(invalidPhoneEl.id);
      showToast("Please enter a valid phone number.");
      return;
    }

    setPreviewModalOpen(true);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#FCFCFC]">
      {/* Toast Feedback */}
      {toastMessage && (
        <div role="status" aria-live="polite" className="toast-mobile-top fixed top-6 left-1/2 -translate-x-1/2 z-50 flex max-w-[calc(100vw-2rem)] items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg animate-in slide-in-from-top duration-200">
          <div className="h-2 w-2 rounded-full bg-[#245FD4]" />
          <span
            className="text-xs font-semibold text-[#1E293B]"
            style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
          >
            {toastMessage}
          </span>
        </div>
      )}

      {/* Sidebar */}
      <DashboardSidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBeforeNavigate={handleSidebarNavigationRequest}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <h1 className="sr-only">Email Signature Design Studio - Free Custom Drag and Drop Builder</h1>
        <DashboardTopBar
          userName={displayName}
          userEmail={user?.email || ""}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />

        {/* Mobile Segmented Control (< lg) */}
        <div className="flex lg:hidden items-center justify-center border-b border-[#E2E8F0] bg-white px-4 py-2 shrink-0">
          <div className="flex w-full max-w-xs rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMobileTab("canvas")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                mobileTab === "canvas"
                  ? "bg-white text-[#245FD4] shadow-xs"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Canvas
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("tools")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                mobileTab === "tools"
                  ? "bg-white text-[#245FD4] shadow-xs"
                  : "text-[#64748B] hover:text-[#1E293B]"
              }`}
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Tools
            </button>
          </div>
        </div>

        {/* Studio Workspace: Split Left (Tools) and Right (Canvas) */}
        {isLoading ? (
          <DesignStudioSkeleton />
        ) : (
          <div className="flex flex-1 min-h-0 overflow-hidden relative">
          {/* ======================================================== */}
          {/* LEFT: TOOLS PANEL */}
          {/* ======================================================== */}
          <aside
            data-studio-tools
            aria-label="Studio customization tools"
            className={`w-full lg:w-[340px] xl:w-[418px] shrink-0 border-r border-[#E2E8F0] bg-[#FCFCFC] overflow-y-auto studio-scrollbar p-5 pb-24 lg:pb-5 transition-all ${
              mobileTab === "tools" ? "block" : "hidden lg:block"
            }`}
            style={{
              scrollbarGutter: "stable",
            }}
          >
            {/* TEAM FIELDS SECTION */}
            <div className="pb-2">
              <button
                type="button"
                onClick={() => toggleSection("teamFields")}
                aria-expanded={openSections.teamFields}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Team fields
                  </span>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.teamFields ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.teamFields && (
                <div className="mt-3.5">
                  <p
                    className="text-xs text-slate-500 mb-2.5 leading-relaxed"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Click an unlinked field to add it to the canvas. To link an existing element, select it and use the Team field menu in its toolbar. Linked fields use each team member&apos;s own details.
                  </p>
                  <div className="space-y-1.5" role="list" aria-label="Team fields">
                    {(
                      [
                        { key: "name", label: "Name" },
                        { key: "jobTitle", label: "Job title" },
                        { key: "email", label: "Email" },
                        { key: "phone", label: "Phone" },
                        { key: "website", label: "Website" },
                        { key: "photo", label: "Photo" },
                      ] as const
                    ).map((field) => {
                      const linked = (state.elements || []).find(
                        (el) => "bind" in el && (el as { bind?: string }).bind === field.key
                      );
                      const isLinked = Boolean(linked);
                      const isSelected = linked && selectedId === linked.id;

                      return (
                        <button
                          key={field.key}
                          type="button"
                          onClick={() => {
                            if (linked) {
                              setSelectedId(linked.id);
                              return;
                            }
                            handleAddTeamField(field.key);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer border ${
                            isSelected
                              ? "bg-[#EFF6FF] text-[#245FD4] border-[#245FD4]/40 shadow-2xs font-semibold"
                              : "bg-white text-[#1E293B] border-slate-200/80 hover:bg-slate-50 hover:border-slate-300"
                          }`}
                          aria-label={`Team field ${field.label}: ${isLinked ? "linked" : "unlinked"}`}
                        >
                          <span className="text-[12px]">{field.label}</span>
                          <div className="flex items-center gap-1.5">
                            {isLinked ? (
                              <svg
                                className="h-4 w-4 text-emerald-600 shrink-0"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                                aria-label="Linked"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            ) : (
                              <span
                                className="h-2 w-2 rounded-full bg-slate-300 shrink-0"
                                title="Not linked"
                                aria-label="Not linked"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 1. ADD ELEMENTS SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("elements")}
                aria-expanded={openSections.elements}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="16" />
                      <line x1="8" y1="12" x2="16" y2="12" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Add Elements
                  </span>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.elements ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.elements && (
                <div className="mt-3.5">
                  {/* Hidden File Inputs for Logo, Image, and Banner Uploads */}
                  <input
                    ref={logoUploadInputRef}
                    type="file"
                    accept=".jpg, .png"
                    className="hidden"
                    onChange={handleLogoFileSelected}
                  />
                  <input
                    ref={imageUploadInputRef}
                    type="file"
                    accept=".jpg, .png"
                    className="hidden"
                    onChange={handleImageFileSelected}
                  />
                  <input
                    ref={bannerUploadInputRef}
                    type="file"
                    accept=".jpg, .png"
                    className="hidden"
                    onChange={handleBannerFileSelected}
                  />

                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                    {/* Add Text */}
                    <button
                      type="button"
                      onClick={handleAddText}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="4 7 4 4 20 4 20 7" />
                        <line x1="9" y1="20" x2="15" y2="20" />
                        <line x1="12" y1="4" x2="12" y2="20" />
                      </svg>
                      <span>Add Text</span>
                    </button>

                    {/* Add Image */}
                    <button
                      type="button"
                      onClick={handleAddImageClick}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>Add Image</span>
                    </button>

                    {/* Add Logo */}
                    <button
                      type="button"
                      onClick={handleAddLogoClick}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                      </svg>
                      <span>Add Logo</span>
                    </button>

                    {/* Add Divider */}
                    <button
                      type="button"
                      onClick={handleAddDivider}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="3" y1="12" x2="21" y2="12" />
                      </svg>
                      <span>Add Divider</span>
                    </button>

                    {/* Social Icons */}
                    <button
                      type="button"
                      onClick={handleSocialIconsClick}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="18" cy="5" r="3" />
                        <circle cx="6" cy="12" r="3" />
                        <circle cx="18" cy="19" r="3" />
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </svg>
                      <span>Social Icons</span>
                    </button>

                    {/* CTA Button */}
                    <button
                      type="button"
                      onClick={handleAddCta}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="6" width="18" height="12" rx="3" />
                        <circle cx="12" cy="12" r="1" />
                      </svg>
                      <span>CTA Button</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 mt-2">
                    {/* Add Banner */}
                    <button
                      type="button"
                      onClick={handleAddBannerClick}
                      className="flex items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] focus:outline-none focus:ring-1 focus:ring-[#245FD4]"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      <svg className="h-3.5 w-3.5 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="10" rx="2" />
                      </svg>
                      <span>Add Banner</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3. COLORS SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("colors")}
                aria-expanded={openSections.colors}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.97-4.48-9-10-9z" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Colors
                  </span>
                  {selectedElement && (selectedElement.type === "text" || selectedElement.type === "cta" || selectedElement.type === "divider") && (
                    <span className="text-[10px] font-semibold text-[#245FD4] bg-[#EFF6FF] px-2 py-0.5 rounded-full capitalize">
                      {selectedElement.type}
                    </span>
                  )}
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.colors ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.colors && (
                <div className="mt-3.5">
                  <span className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                    SOLID COLORS
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5 mt-2">
                    {STUDIO_SOLID_COLORS.map((color) => {
                      const isElementScope =
                        selectedElement &&
                        (selectedElement.type === "text" ||
                          selectedElement.type === "cta" ||
                          selectedElement.type === "divider" ||
                          selectedElement.type === "social");
                      const activeColor = isElementScope
                        ? ((selectedElement as { color?: string }).color || state.themeColor || "#000000")
                        : (state.themeColor || "#000000");
                      const isSelected = activeColor?.toLowerCase() === color.toLowerCase();
                      const isWhite = color.toUpperCase() === "#FFFFFF";

                      const handleColorSelect = () => {
                        if (isElementScope) {
                          dispatch({
                            type: "UPDATE_ELEMENT",
                            payload: { id: selectedElement.id, updates: { color } },
                          });
                          dispatch({ type: "SET_COLOR", payload: color });
                        } else {
                          dispatch({ type: "SET_COLOR", payload: color });
                        }
                      };

                      return (
                        <button
                          key={color}
                          type="button"
                          aria-label={`Select color ${color}`}
                          onClick={handleColorSelect}
                          className={`h-6 w-6 rounded-full transition transform hover:scale-110 focus:outline-none ${
                            isWhite ? "border border-[#CBD5E1]" : ""
                          } ${
                            isSelected
                              ? "ring-2 ring-offset-2 ring-[#245FD4] scale-110"
                              : "hover:ring-1 hover:ring-slate-300"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="block text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase mb-2">
                      CUSTOM COLOR
                    </span>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const isElementScope =
                          selectedElement &&
                          (selectedElement.type === "text" ||
                            selectedElement.type === "cta" ||
                            selectedElement.type === "divider" ||
                            selectedElement.type === "social");
                        const currentColor = (isElementScope
                          ? ((selectedElement as { color?: string }).color || state.themeColor)
                          : state.themeColor) || "#000000";
                        const hexVal = currentColor.startsWith("#") ? currentColor : "#000000";

                        const handleCustomColorChange = (hex: string) => {
                          if (isElementScope) {
                            dispatch({
                              type: "UPDATE_ELEMENT",
                              payload: { id: selectedElement.id, updates: { color: hex } },
                            });
                            dispatch({ type: "SET_COLOR", payload: hex });
                          } else {
                            dispatch({ type: "SET_COLOR", payload: hex });
                          }
                        };

                        return (
                          <>
                            <ColorPickerPopover
                              value={hexVal}
                              onChange={handleCustomColorChange}
                              label="Custom color picker"
                              size="default"
                            />
                            <input
                              type="text"
                              value={hexVal}
                              maxLength={7}
                              onChange={(e) => handleCustomColorChange(e.target.value)}
                              placeholder="#245FD4"
                              aria-label="Hex color value"
                              className="w-full rounded-xl border border-[#E2E8F0] px-3 py-1.5 text-xs font-mono uppercase text-[#1E293B] transition focus:border-[#245FD4] focus:outline-none focus:ring-1 focus:ring-blue-100"
                            />
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 8. BUTTON STYLES SECTION */}
            <div className="pb-2">
              <button
                type="button"
                onClick={() => toggleSection("buttons")}
                aria-expanded={openSections.buttons}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="6" width="18" height="12" rx="3" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Button Styles
                  </span>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.buttons ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.buttons && (
                <div className="mt-3.5">
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2" role="radiogroup" aria-label="Button Styles">
                    {[
                      { id: "solid", label: "Solid", isSolid: true },
                      { id: "outline", label: "Outline", isSolid: false },
                    ].map((btn) => {
                      const isSelected = (state.design?.buttonStyle || "solid") === btn.id;
                      return (
                        <div
                          key={btn.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() =>
                            dispatch({
                              type: "SET_BUTTON_STYLE",
                              payload: btn.id as StudioButtonStyle,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              dispatch({
                                type: "SET_BUTTON_STYLE",
                                payload: btn.id as StudioButtonStyle,
                              });
                            }
                          }}
                          className={`flex flex-col items-center justify-center rounded-[10px] border p-3 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div
                            className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                              btn.isSolid
                                ? "bg-[#245FD4] text-white"
                                : "border border-[#245FD4] text-[#245FD4] bg-white"
                            }`}
                          >
                            Book a Call
                          </div>
                          <span className="mt-2 text-[11px] font-medium text-[#1E293B]">
                            {btn.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          {/* 2. FONTS SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("fonts")}
                aria-expanded={openSections.fonts}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] text-xs font-bold shadow-2xs transition group-hover:scale-105">
                    F
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Fonts
                  </span>
                  {selectedElement && (selectedElement.type === "text" || selectedElement.type === "cta") && (
                    <span className="text-[10px] font-semibold text-[#245FD4] bg-[#EFF6FF] px-2 py-0.5 rounded-full capitalize">
                      {selectedElement.type}
                    </span>
                  )}
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.fonts ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.fonts && (
                <div className="mt-3.5">
                  {selectedElement && (selectedElement.type === "text" || selectedElement.type === "cta") ? (
                    <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 border border-slate-200">
                      <span className="text-[11px] font-medium text-slate-600 truncate">
                        Selected: <span className="font-semibold text-slate-800 capitalize">{selectedElement.type} Box</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const currentFont =
                            (selectedElement as FreeTextElement | FreeCtaElement).fontFamily || state.fontFamily;
                          dispatch({ type: "SET_FONT", payload: currentFont });
                          showToast(`Applied ${currentFont} to entire signature`);
                        }}
                        className="text-[10px] font-semibold text-[#245FD4] hover:text-[#022977] hover:underline cursor-pointer shrink-0"
                        title="Apply this font to all text boxes"
                      >
                        Apply to all text
                      </button>
                    </div>
                  ) : (
                    <div className="mb-2 text-[11px] text-slate-500 font-medium">
                      Default font (applies to all text):
                    </div>
                  )}
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2" role="radiogroup" aria-label="Font Selection">
                    {ALLOWED_STUDIO_FONTS.map((font) => {
                      const isElementScope =
                        selectedElement &&
                        (selectedElement.type === "text" || selectedElement.type === "cta");
                      const activeFont = isElementScope
                        ? ((selectedElement as FreeTextElement | FreeCtaElement).fontFamily || state.fontFamily)
                        : state.fontFamily;
                      const isSelected = activeFont === font;

                      const handleFontSelect = () => {
                        if (isElementScope) {
                          dispatch({
                            type: "UPDATE_ELEMENT",
                            payload: { id: selectedElement.id, updates: { fontFamily: font } },
                          });
                        } else {
                          dispatch({ type: "SET_FONT", payload: font });
                        }
                      };

                      const fontFam =
                        font === "Inter"
                          ? "'Inter', sans-serif"
                          : font === "Roboto"
                          ? "'Roboto', sans-serif"
                          : font === "Georgia"
                          ? "Georgia, serif"
                          : "'DM Sans', sans-serif";

                      return (
                        <div
                          key={font}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={handleFontSelect}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleFontSelect();
                            }
                          }}
                          className={`flex items-center justify-between rounded-[10px] border p-2.5 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <span
                            className="text-xs font-semibold text-[#1E293B]"
                            style={{ fontFamily: fontFam }}
                          >
                            {font}
                          </span>
                          <span
                            className="text-[11px] text-[#94A3B8]"
                            style={{ fontFamily: fontFam }}
                          >
                            Aa Bb Cc
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* PREMIUM FONTS */}
                  <div className="mt-3">
                    <span className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                      PREMIUM
                    </span>
                    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2 mt-1.5" role="radiogroup" aria-label="Premium Font Selection">
                      {[
                        { name: "Alata", fontFam: "var(--font-alata), 'Alata', sans-serif" },
                        { name: "DM Serif", fontFam: "var(--font-dmserif), 'DM Serif Display', serif" },
                        { name: "Play Fair", fontFam: "var(--font-playfair), 'Playfair Display', serif" },
                        { name: "Duru Sans", fontFam: "var(--font-durusans), 'Duru Sans', sans-serif" },
                      ].map((item) => {
                        const isElementScope =
                          selectedElement &&
                          (selectedElement.type === "text" || selectedElement.type === "cta");
                        const activeFont = isElementScope
                          ? ((selectedElement as FreeTextElement | FreeCtaElement).fontFamily || state.fontFamily)
                          : state.fontFamily;
                        const isSelected = activeFont === item.name;

                        const handleSelect = () => {
                          if (!isPremium) {
                            setPremiumModalOpen(true);
                            return;
                          }
                          if (isElementScope) {
                            dispatch({
                              type: "UPDATE_ELEMENT",
                              payload: { id: selectedElement.id, updates: { fontFamily: item.name } },
                            });
                          } else {
                            dispatch({ type: "SET_FONT", payload: item.name, isPremium: true });
                          }
                        };

                        return (
                          <div
                            key={item.name}
                            role="radio"
                            aria-checked={isSelected}
                            tabIndex={0}
                            onClick={handleSelect}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleSelect();
                              }
                            }}
                            className={`flex items-center justify-between rounded-[10px] border p-2.5 cursor-pointer transition select-none shadow-2xs ${
                              isSelected
                                ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                                : "border-[#E2E8F0] bg-white hover:border-slate-300"
                            }`}
                          >
                            <span
                              className="text-xs font-semibold text-[#1E293B]"
                              style={{ fontFamily: item.fontFam }}
                            >
                              {item.name}
                            </span>
                            <span className="rounded-full bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[9px] font-semibold text-amber-700">
                              Premium
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p
                    className="mt-2 text-[11px] text-[#94A3B8] leading-tight"
                    style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                  >
                    Fonts that are not installed on the reader&apos;s device fall back to Arial.
                  </p>
                </div>
              )}
            </div>

            {/* 5. SOCIAL ICONS SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("socials")}
                aria-expanded={openSections.socials}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Social Icons
                  </span>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.socials ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.socials && (
                <div className="mt-3.5">
                  <div className="flex flex-col gap-2" role="radiogroup" aria-label="Social Icon Styles">
                    {[
                      { id: "filled", label: "Filled" },
                      { id: "outline", label: "Outlined" },
                      { id: "minimal", label: "Minimal" },
                    ].map((styleItem) => {
                      const isSelected = (state.socialIconsStyle || "filled") === styleItem.id;
                      return (
                        <div
                          key={styleItem.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() =>
                            dispatch({
                              type: "SET_SOCIAL_STYLE",
                              payload: styleItem.id as StudioSocialStyle,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              dispatch({
                                type: "SET_SOCIAL_STYLE",
                                payload: styleItem.id as StudioSocialStyle,
                              });
                            }
                          }}
                          className={`flex items-center justify-between rounded-[10px] border px-3.5 py-2.5 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {["in", "X", "ig", "f"].map((glyph) => (
                              <div
                                key={glyph}
                                className={`flex h-5 w-5 items-center justify-center text-[9px] font-bold ${
                                  styleItem.id === "filled"
                                    ? "rounded bg-[#245FD4] text-white"
                                    : styleItem.id === "outline"
                                    ? "rounded border border-[#245FD4] text-[#245FD4]"
                                    : "text-[#245FD4]"
                                }`}
                              >
                                {glyph}
                              </div>
                            ))}
                          </div>
                          <span className="text-xs font-medium text-[#64748B]">{styleItem.label}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]">Icon size</span>
                      {!selectedElement || selectedElement.type !== "social" ? (
                        <span className="text-[10px] text-[#94A3B8]">Select a social group</span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Social icon size">
                      {[
                        { label: "Small", width: 105, height: 20 },
                        { label: "Medium", width: 140, height: 24 },
                        { label: "Large", width: 196, height: 34 },
                      ].map((sizeOption) => {
                        const isActive = selectedElement?.type === "social" && selectedElement.w === sizeOption.width;
                        return (
                          <button
                            key={sizeOption.label}
                            type="button"
                            disabled={selectedElement?.type !== "social"}
                            aria-pressed={isActive}
                            onClick={() => {
                              if (selectedElement?.type !== "social") return;
                              dispatch({
                                type: "RESIZE_ELEMENT",
                                payload: {
                                  id: selectedElement.id,
                                  x: selectedElement.x,
                                  y: selectedElement.y,
                                  w: sizeOption.width,
                                  h: sizeOption.height,
                                },
                              });
                            }}
                            className={`rounded-[10px] border px-2 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isActive
                                ? "border-[#245FD4] bg-[#EFF6FF]/60 text-[#245FD4]"
                                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#245FD4]"
                            }`}
                          >
                            {sizeOption.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#94A3B8]">
                      Resizing the selected group also scales its icons.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 6. THEMES SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("themes")}
                aria-expanded={openSections.themes}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <line x1="3" y1="9" x2="21" y2="9" />
                      <line x1="9" y1="21" x2="9" y2="9" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Themes
                  </span>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.themes ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.themes && (
                <div className="mt-3.5">
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2" role="radiogroup" aria-label="Theme Selection">
                    {[
                      { id: "corporate", label: "Corporate", bg: "bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200" },
                      { id: "minimal", label: "Minimal", bg: "bg-slate-100 border-slate-200" },
                      { id: "modern", label: "Modern", bg: "bg-purple-50 border-purple-200" },
                      { id: "dark", label: "Dark", bg: "bg-[#0F172A] border-[#1E293B] text-white" },
                    ].map((th) => {
                      const isSelected = (state.design?.theme || "corporate") === th.id;
                      return (
                        <div
                          key={th.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => dispatch({ type: "SET_THEME", payload: th.id as StudioTheme })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              dispatch({ type: "SET_THEME", payload: th.id as StudioTheme });
                            }
                          }}
                          className={`flex flex-col items-center justify-center rounded-[10px] border p-3 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className={`h-7 w-full rounded-md border ${th.bg}`} />
                          <span className="mt-1.5 text-[11px] font-medium text-[#1E293B]">
                            {th.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 4. SHAPES SECTION */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("shapes")}
                aria-expanded={openSections.shapes}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="4" />
                    </svg>
                  </div>
                  <span
                    className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    Shapes
                  </span>
                  {selectedElement && (
                    <span className="text-[10px] font-semibold text-[#245FD4] bg-[#EFF6FF] px-2 py-0.5 rounded-full capitalize">
                      {selectedElement.type}
                    </span>
                  )}
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.shapes ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.shapes && (
                <div className="mt-3.5">
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Shape Selection">
                    {[
                      { id: "rounded", label: "Rounded", rx: "rounded-lg", iconClass: "h-7 w-7" },
                      { id: "square", label: "Square", rx: "rounded-none", iconClass: "h-7 w-7" },
                      { id: "pill", label: "Pill", rx: "rounded-full", iconClass: "h-6 w-12" },
                    ].map((shape) => {
                      const activeShape = selectedElement?.shape || state.design?.shape || "rounded";
                      const isSelected = activeShape === shape.id;
                      return (
                        <div
                          key={shape.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => handleShapeChange(shape.id as StudioShape)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleShapeChange(shape.id as StudioShape);
                            }
                          }}
                          className={`flex flex-col items-center justify-center rounded-[10px] border p-3 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex h-8 w-8 items-center justify-center">
                            <div className={`border border-slate-300 bg-slate-100 ${shape.rx} ${shape.iconClass}`} />
                          </div>
                          <span className="mt-2 text-[11px] font-medium text-[#1E293B]">
                            {shape.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 7. QUICK ARRANGE (Previously Layout) */}
            <div className="border-b border-[#E2E8F0] pb-5 mb-5">
              <button
                type="button"
                onClick={() => toggleSection("layout")}
                aria-expanded={openSections.layout}
                className="flex w-full items-center justify-between text-left group p-1.5 -mx-1.5 rounded-lg transition-colors hover:bg-slate-100/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245FD4]/40"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#245FD4] shadow-2xs transition group-hover:scale-105">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <line x1="12" y1="3" x2="12" y2="21" />
                    </svg>
                  </div>
                  <div>
                    <span
                      className="text-sm font-bold text-[#1E293B] group-hover:text-[#245FD4] transition-colors block leading-tight"
                      style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                    >
                      Quick Arrange
                    </span>
                    <span className="text-[10px] text-slate-400">Auto-align canvas elements</span>
                  </div>
                </div>
                <svg
                  className={`h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${
                    openSections.layout ? "rotate-180" : ""
                  }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {openSections.layout && (
                <div className="mt-3.5">
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2" role="radiogroup" aria-label="Quick Arrange">
                    {[
                      {
                        id: "single",
                        label: "Single",
                        desc: "Stacked vertically",
                        thumb: (
                          <div className="flex flex-col gap-1 items-center justify-center h-full w-full">
                            <div className="h-2 w-2 rounded-full bg-slate-400" />
                            <div className="h-1 w-6 bg-slate-300 rounded" />
                            <div className="h-1 w-4 bg-slate-300 rounded" />
                          </div>
                        ),
                      },
                      {
                        id: "two-column",
                        label: "Two Column",
                        desc: "Media left, details right",
                        thumb: (
                          <div className="flex items-center justify-center gap-1.5 h-full w-full">
                            <div className="h-4 w-3 bg-slate-300 rounded-xs" />
                            <div className="w-[1px] h-5 bg-slate-200" />
                            <div className="flex flex-col gap-0.5">
                              <div className="h-1 w-4 bg-slate-400 rounded" />
                              <div className="h-1 w-3 bg-slate-300 rounded" />
                            </div>
                          </div>
                        ),
                      },
                      {
                        id: "compact",
                        label: "Compact",
                        desc: "Tidy tight layout",
                        thumb: (
                          <div className="flex items-center justify-between w-full h-full px-1">
                            <div className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                            <div className="flex flex-col gap-0.5">
                              <div className="h-1 w-5 bg-slate-300 rounded" />
                              <div className="h-0.5 w-4 bg-slate-200 rounded" />
                            </div>
                          </div>
                        ),
                      },
                    ].map((lay) => {
                      const isSelected = (state.layout || "two-column") === lay.id;
                      return (
                        <div
                          key={lay.id}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onClick={() => {
                            dispatch({
                              type: "ARRANGE_PRESET",
                              payload: {
                                preset: lay.id as "single" | "two-column" | "compact",
                              },
                            });
                            showToast(`Arranged as ${lay.label} (${isTouchDevice() ? "tap Undo to revert" : "Ctrl+Z to undo"})`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              dispatch({
                                type: "ARRANGE_PRESET",
                                payload: {
                                  preset: lay.id as "single" | "two-column" | "compact",
                                },
                              });
                              showToast(`Arranged as ${lay.label} (${isTouchDevice() ? "tap Undo to revert" : "Ctrl+Z to undo"})`);
                            }
                          }}
                          className={`flex flex-col items-center justify-center rounded-[10px] border p-2 cursor-pointer transition select-none ${
                            isSelected
                              ? "border-[1.5px] border-[#245FD4] bg-[#EFF6FF]/40 shadow-xs"
                              : "border-[#E2E8F0] bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="h-7 w-full rounded border border-slate-200 bg-slate-50 flex items-center justify-center">
                            {lay.thumb}
                          </div>
                          <span className="mt-1 text-[11px] font-medium text-[#1E293B]">
                            {lay.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            </aside>

          {/* ======================================================== */}
          {/* RIGHT: CANVAS AREA */}
          {/* ======================================================== */}
          <main
            className={`flex-1 flex flex-col min-w-0 bg-[#FCFCFC] overflow-y-auto pb-24 lg:pb-0 ${
              mobileTab === "canvas" ? "flex" : "hidden lg:flex"
            }`}
          >
            {/* Top Toolbar Row 1: Action Buttons (Hide Labels + Preview Signature + Save & Continue) */}
            <div className="hidden lg:flex items-center justify-end px-6 pt-4 pb-1 shrink-0">
              <div className="flex items-center gap-2">
                {/* Hide Labels Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={hideLabels}
                  onClick={() => setHideLabels((prev) => !prev)}
                  className="flex h-[36px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#64748B] shadow-2xs transition select-none"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  title={hideLabels ? "Click to show field labels on canvas" : "Click to hide field labels on canvas"}
                >
                  {hideLabels ? (
                    <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                  <span>{hideLabels ? "Show Labels" : "Hide Labels"}</span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                      hideLabels ? "bg-[#245FD4]" : "bg-slate-200"
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform ${
                        hideLabels ? "translate-x-3.5" : "translate-x-0.5"
                      }`}
                    />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="flex h-[36px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-[14px] text-xs font-semibold text-[#1E293B] shadow-2xs transition hover:border-[#245FD4] hover:text-[#245FD4] whitespace-nowrap shrink-0"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  <svg className="h-3.5 w-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  <span>Preview Signature</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSaveSignature()}
                  disabled={isSaving || !state.elements?.length}
                  className="flex h-[36px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#245FD4] to-[#022977] px-[14px] text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{isSaving ? "Saving..." : "Save & Continue"}</span>
                </button>
              </div>
            </div>

            {/* Row 2: Canvas Info on Left, Undo/Redo & Zoom Controls on Right */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2 shrink-0 border-b border-slate-100">
              {/* Canvas Info */}
              <div className="flex items-center gap-2">
                <span
                  className="text-[13px] font-bold text-[#1E293B]"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  Design Canvas
                </span>
                <span className="text-xs text-[#94A3B8]">&bull;</span>
                <span
                  className="text-[13px] text-[#94A3B8]"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  {state.canvas?.width || 600}px &times; {state.canvas?.height || 200}px
                </span>
              </div>

              {/* Controls: Undo, Redo, Zoom Out, Reset, Zoom In, Fit */}
              <div className="flex items-center gap-1.5 max-sm:w-full max-sm:justify-between max-sm:gap-1">
                <button
                  type="button"
                  disabled={!state.elements?.length}
                  onClick={() => {
                    dispatch({ type: "CLEAR_ELEMENTS" });
                    setSelectedId(null);
                  }}
                  className={`flex h-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white px-2 text-[11px] font-semibold shadow-2xs transition ${
                    state.elements?.length
                      ? "text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      : "text-slate-300 cursor-not-allowed opacity-50"
                  }`}
                  title="Clear all elements from the design canvas"
                  aria-label="Clear design canvas"
                >
                  Clear
                </button>

                {/* Undo Button */}
                <button
                  type="button"
                  disabled={historyState.past.length === 0}
                  onClick={() => dispatch({ type: "UNDO" })}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-semibold shadow-2xs transition ${
                    historyState.past.length > 0
                      ? "text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      : "text-slate-300 cursor-not-allowed opacity-50"
                  }`}
                  title="Undo (Ctrl/Cmd+Z)"
                  aria-label="Undo"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 7v6h6" />
                    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                  </svg>
                </button>

                {/* Redo Button */}
                <button
                  type="button"
                  disabled={historyState.future.length === 0}
                  onClick={() => dispatch({ type: "REDO" })}
                  className={`flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-semibold shadow-2xs transition ${
                    historyState.future.length > 0
                      ? "text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      : "text-slate-300 cursor-not-allowed opacity-50"
                  }`}
                  title="Redo (Ctrl/Cmd+Shift+Z)"
                  aria-label="Redo"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 7v6h-6" />
                    <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
                  </svg>
                </button>

                <div className="h-4 w-[1px] bg-slate-200 mx-0.5" />

                {/* Zoom Out */}
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-semibold text-slate-600 shadow-2xs hover:border-slate-300 transition"
                  title="Zoom Out"
                  aria-label="Zoom out"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>

                {/* Current Zoom (100%) */}
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="flex h-7 min-w-[48px] px-2 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[11px] font-semibold text-[#1E293B] shadow-2xs hover:border-slate-300 transition"
                  title="Reset zoom to 100%"
                  aria-label="Reset zoom to 100%"
                >
                  {Math.round(zoom)}%
                </button>

                {/* Zoom In */}
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-xs font-semibold text-slate-600 shadow-2xs hover:border-slate-300 transition"
                  title="Zoom In"
                  aria-label="Zoom in"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>

                {/* Fit */}
                <button
                  type="button"
                  onClick={handleZoomFit}
                  className="flex h-7 items-center gap-1 px-2 sm:px-2.5 rounded-md border border-[#E2E8F0] bg-white text-[11px] font-semibold text-slate-600 shadow-2xs hover:border-slate-300 transition"
                  title="Fit to Screen"
                  aria-label="Fit to screen"
                >
                  <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="15 3 21 3 21 9" />
                    <polyline points="9 21 3 21 3 15" />
                    <line x1="21" y1="3" x2="14" y2="10" />
                    <line x1="3" y1="21" x2="10" y2="14" />
                  </svg>
                  <span>Fit</span>
                </button>
              </div>
            </div>

            {/* Canvas Body: Free Interactive Canvas */}
            <div
              ref={canvasAreaRef}
              data-studio-scroll-area
              className="flex-1 overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable] flex flex-col items-center p-4 sm:p-8 min-w-0"
            >
              <FreeCanvas
                data={state}
                selectedIds={selectedIds}
                onSelect={setSelection}
                dispatch={dispatch}
                zoom={zoom}
                onToast={showToast}
                isEditingSavedSignature={Boolean(editingSignatureId || editId)}
                hideLabels={hideLabels}
              />

              {/* Portaled FloatingToolbar when an element is selected */}
              {selectedElement &&
                !previewModalOpen &&
                !isNameDialogOpen &&
                !isEditDetailsOpen &&
                !limitModalOpen &&
                !premiumModalOpen &&
                !savedSignatureRecord && (
                <FloatingToolbar
                  elementType={selectedElement.type}
                  shape={selectedElement.shape || state.design?.shape || "rounded"}
                  onShapeChange={handleShapeChange}
                  bold={selectedElement.type === "text" ? selectedElement.bold : false}
                  onToggleBold={() =>
                    selectedElement.type === "text" &&
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { bold: !selectedElement.bold } },
                    })
                  }
                  size={selectedElement.type === "text" ? selectedElement.size : "md"}
                  onSizeChange={(size) =>
                    selectedElement.type === "text" &&
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { size } },
                    })
                  }
                  fontFamily={
                    "fontFamily" in selectedElement
                      ? ((selectedElement as FreeTextElement | FreeCtaElement).fontFamily || state.fontFamily)
                      : undefined
                  }
                  onFontChange={(font) => {
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { fontFamily: font } },
                    });
                  }}
                  color={
                    "color" in selectedElement && (selectedElement as { color?: string }).color
                      ? (selectedElement as { color?: string }).color
                      : (state.themeColor || "#000000")
                  }
                  onColorChange={(color) => {
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedElement.id, updates: { color } },
                    });
                    dispatch({ type: "SET_COLOR", payload: color });
                  }}
                  hasMultipleLines={
                    selectedElement.type === "text" &&
                    Boolean((selectedElement as FreeTextElement).text?.includes("\n"))
                  }
                  onSplitLines={() => {
                    if (selectedElement.type === "text") {
                      dispatch({
                        type: "SPLIT_TEXT_ELEMENT",
                        payload: { id: selectedId! },
                      });
                      showToast("Split text into separate elements");
                    }
                  }}
                  canUngroupSocial={
                    selectedElement.type === "social" &&
                    !("platform" in selectedElement && Boolean((selectedElement as { platform?: string }).platform))
                  }
                  onUngroupSocial={() => {
                    if (selectedElement.type === "social") {
                      dispatch({
                        type: "UNGROUP_SOCIAL_ELEMENT",
                        payload: { id: selectedId! },
                      });
                      showToast("Ungrouped social icons into individual movable elements");
                    }
                  }}
                  icon={selectedElement.type === "text" ? selectedElement.icon : undefined}
                  onIconChange={(icon) =>
                    selectedElement.type === "text" &&
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { icon } },
                    })
                  }
                  url={
                    selectedElement.type === "cta"
                      ? selectedElement.url
                      : (selectedElement as FreeImageElement).linkUrl || ""
                  }
                  onUrlChange={(newUrl) => {
                    if (selectedElement.type === "cta") {
                      dispatch({
                        type: "UPDATE_ELEMENT",
                        payload: { id: selectedId!, updates: { url: newUrl } },
                      });
                    } else {
                      dispatch({
                        type: "UPDATE_ELEMENT",
                        payload: { id: selectedId!, updates: { linkUrl: newUrl } },
                      });
                    }
                  }}
                  width={selectedElement.w}
                  onWidthChange={(w) => {
                    const isIndividualSocial =
                      selectedElement.type === "social" &&
                      Boolean((selectedElement as { platform?: string }).platform);
                    dispatch({
                      type: "RESIZE_ELEMENT",
                      payload: {
                        id: selectedId!,
                        x: selectedElement.x,
                        y: isIndividualSocial
                          ? selectedElement.y
                          : selectedElement.type === "social"
                          ? selectedElement.y + (selectedElement.h - getSocialElementHeight(w)) / 2
                          : selectedElement.y,
                        w,
                        h: isIndividualSocial
                          ? w
                          : selectedElement.type === "social"
                          ? getSocialElementHeight(w)
                          : selectedElement.h,
                      },
                    });
                  }}
                  orientation={
                    selectedElement.type === "divider"
                      ? selectedElement.orientation
                      : "horizontal"
                  }
                  onOrientationChange={(orientation) =>
                    selectedElement.type === "divider" &&
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: {
                        id: selectedId!,
                        updates: {
                          orientation,
                          w: orientation === "vertical" ? 1 : Math.max(40, selectedElement.w),
                          h: orientation === "vertical" ? Math.max(48, selectedElement.h) : 1,
                        },
                      },
                    })
                  }
                  thickness={
                    selectedElement.type === "divider" ? selectedElement.thickness : 1
                  }
                  onThicknessChange={(thickness) =>
                    selectedElement.type === "divider" &&
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { thickness } },
                    })
                  }
                  onReplaceMedia={() => {
                    if (selectedElement.type === "logo") {
                      logoUploadInputRef.current?.click();
                    } else if (selectedElement.type === "banner") {
                      bannerUploadInputRef.current?.click();
                    } else {
                      imageUploadInputRef.current?.click();
                    }
                  }}
                  onDuplicate={() =>
                    dispatch({ type: "DUPLICATE_ELEMENT", payload: { id: selectedId! } })
                  }
                  onDelete={() => {
                    const isLocked =
                      Boolean(editingSignatureId || editId) &&
                      selectedElement.type === "text" &&
                      (("bind" in selectedElement &&
                        (selectedElement.bind === "name" || selectedElement.bind === "company")) ||
                        selectedElement.id === "el-name" ||
                        selectedElement.id === "el-company");

                    if (isLocked) {
                      showToast(
                        "Full Name and Company Name cannot be deleted to preserve signature identity on the Free plan."
                      );
                      return;
                    }
                    dispatch({ type: "REMOVE_ELEMENT", payload: { id: selectedId! } });
                    setSelectedId(null);
                    showToast("Element deleted");
                  }}
                  onAlignCanvas={(alignment) =>
                    selectedId && handleCanvasAlignment(selectedId, alignment)
                  }
                  locked={selectedElement.locked || false}
                  onToggleLock={() =>
                    dispatch({
                      type: "UPDATE_ELEMENT",
                      payload: { id: selectedId!, updates: { locked: !selectedElement.locked } },
                    })
                  }
                  onEditDetails={() => {
                    if (selectedElement.type === "social") {
                      setEditDetailsSection("socials");
                    } else {
                      setEditDetailsSection("all");
                    }
                    setIsEditDetailsOpen(true);
                  }}
                  elementId={selectedId}
                  x={selectedElement.x}
                  y={selectedElement.y}
                  h={selectedElement.h}
                  zoom={zoom}
                  bind={
                    selectedElement.type === "text" || selectedElement.type === "image"
                      ? (selectedElement as { bind?: TeamFieldBind }).bind
                      : undefined
                  }
                  onBindChange={(newBind) => {
                    const isLocked =
                      Boolean(editingSignatureId || editId) &&
                      selectedElement.type === "text" &&
                      (("bind" in selectedElement &&
                        (selectedElement.bind === "name" || selectedElement.bind === "company")) ||
                        selectedElement.id === "el-name" ||
                        selectedElement.id === "el-company");

                    if (isLocked) {
                      showToast(
                        "Full Name and Company Name bindings are locked on the Free plan."
                      );
                      return;
                    }
                    if (selectedId) {
                      dispatch({
                        type: "LINK_TEAM_FIELD",
                        payload: {
                          id: selectedId,
                          field: newBind || undefined,
                        },
                      });
                    }
                  }}
                />
              )}

              {/* Autosave Status Footnote */}
              <div className="mt-8 mb-4 flex justify-center">
                <span
                  className="text-[11px] text-[#94A3B8]"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  {saveStatus === "saving"
                    ? "Saving draft..."
                    : `Draft saved \u00B7 ${state.elements?.length || 0} elements`}
                </span>
              </div>
            </div>
          </main>
        </div>
        )}

        {/* Sticky Bottom Bar on Small Screens (< lg) */}
        {!isLoading && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center gap-1.5 sm:gap-2 border-t border-[#E2E8F0] bg-white p-3 shadow-lg pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {/* Hide Labels Toggle (Mobile) */}
            <button
              type="button"
              role="switch"
              aria-checked={hideLabels}
              onClick={() => setHideLabels((prev) => !prev)}
              className="flex h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-2 sm:px-2.5 text-xs font-semibold text-[#64748B] shadow-2xs transition"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              title={hideLabels ? "Click to show field labels" : "Click to hide field labels"}
            >
              {hideLabels ? (
                <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
              <span className="hidden sm:inline">{hideLabels ? "Show Labels" : "Hide Labels"}</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                  hideLabels ? "bg-[#245FD4]" : "bg-slate-200"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                    hideLabels ? "translate-x-3.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenPreview}
              className="flex h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2 sm:px-3 text-xs font-semibold text-[#1E293B] shadow-2xs whitespace-nowrap hover:border-[#245FD4] transition"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              <svg className="h-4 w-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>
                Preview<span className="hidden sm:inline"> Signature</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveSignature()}
              disabled={isSaving || !state.elements?.length}
              className="flex h-[38px] min-w-0 flex-[1.4] sm:flex-1 items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3 bg-gradient-to-r from-[#245FD4] to-[#022977] text-xs font-semibold text-white shadow-xs whitespace-nowrap disabled:opacity-50 transition hover:opacity-95"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              <svg className="h-4 w-4 shrink-0 max-[359px]:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{isSaving ? "Saving..." : "Save & Continue"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Modals */}
      {isNameDialogOpen && (
        <div className="fixed inset-0 modal-overlay z-[60] flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150" role="dialog" aria-modal="true" aria-labelledby="signature-name-title">
          <ScrollLock />
          <div className="modal-panel-scroll w-full max-w-[400px] rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150" onClick={(event) => event.stopPropagation()}>
            <h2 id="signature-name-title" className="text-lg font-bold text-[#1E293B]" style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}>Name your signature</h2>
            <p className="mt-1 text-sm text-[#64748B]" style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}>Choose a name to help you find this design in My Signatures.</p>
            <input
              autoFocus
              maxLength={80}
              value={signatureName}
              onChange={(event) => setSignatureName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && signatureName.trim()) {
                  setIsNameDialogOpen(false);
                  void handleSaveSignature(signatureName.trim());
                }
              }}
              placeholder="e.g. Modern business signature"
              className="mt-4 h-11 w-full rounded-lg border border-[#E2E8F0] px-3 text-sm text-[#1E293B] outline-none focus:border-[#245FD4] focus:ring-2 focus:ring-blue-100"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setIsNameDialogOpen(false)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50" style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}>Cancel</button>
              <button
                type="button"
                disabled={!signatureName.trim() || isSaving}
                onClick={() => {
                  setIsNameDialogOpen(false);
                  void handleSaveSignature(signatureName.trim());
                }}
                className="rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                {isSaving ? "Saving…" : "Save signature"}
              </button>
            </div>
          </div>
        </div>
      )}

      <PreviewSignatureModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        html={fullSignatureHtml}
        data={state}
      />

      <ImageCropModal
        isOpen={Boolean(bannerCropSrc)}
        imageSrc={bannerCropSrc}
        fileName={bannerCropFileName}
        title="Crop Banner Image"
        description="Drag to position your banner and use the slider to adjust its scale."
        aspect={(state.canvas?.width || 600) / (state.canvas?.height || 200)}
        cropShape="rect"
        onClose={handleCloseBannerCrop}
        onApply={handleApplyBannerCrop}
      />

      <EditDetailsModal
        isOpen={isEditDetailsOpen}
        onClose={() => setIsEditDetailsOpen(false)}
        selectedId={selectedId}
        state={state}
        dispatch={dispatch}
        initialSection={editDetailsSection}
        onToast={showToast}
        isEditingSavedSignature={Boolean(editingSignatureId || editId)}
      />

      {savedSignatureRecord && (
        <SaveSuccessModal
          isOpen={Boolean(savedSignatureRecord)}
          onClose={() => {
            setSavedSignatureRecord(null);
            if (user?.id && !hasAcknowledgedOnboarding(user.id)) {
              router.push("/signatures");
            }
          }}
          signature={savedSignatureRecord}
        />
      )}

      <LimitOverwriteModal
        isOpen={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
      />

      <PremiumLockedModal
        isOpen={premiumModalOpen}
        onClose={() => setPremiumModalOpen(false)}
      />

      {user?.id && <GettingStartedModal userId={user.id} />}

      {pendingSidebarHref && (
        <div
          className="fixed inset-0 modal-overlay z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPendingSidebarHref(null);
          }}
        >
          <ScrollLock />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-leave-title"
            className="modal-panel-scroll w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-2xl sm:p-8"
          >
            <h2 id="studio-leave-title" className="text-lg font-bold text-[#1E293B]">
              Save your design before leaving?
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#64748B]">
              Keep this design as a draft to continue later, or delete the draft and leave with a blank canvas next time.
            </p>
            <div className="mt-7 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingSidebarHref(null)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => resolveSidebarNavigation(false)}
                className="rounded-xl border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                Delete draft
              </button>
              <button
                type="button"
                onClick={() => resolveSidebarNavigation(true)}
                className="rounded-xl bg-gradient-to-r from-[#245FD4] to-[#022977] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
              >
                Save as draft
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

import { SidebarProvider } from "@/contexts/SidebarContext";
import { UserProvider } from "@/contexts/UserContext";

import ScrollLock from "@/components/common/ScrollLock";
export default function DesignStudioPage() {
  return (
    <UserProvider>
      <SidebarProvider>
        <Suspense
          fallback={
            <div className="flex h-screen overflow-hidden bg-[#FCFCFC]">
              <DashboardSidebar mobileOpen={false} onCloseMobile={() => {}} />
              <div className="flex flex-1 flex-col overflow-hidden">
                <h1 className="sr-only">Email Signature Design Studio - Free Custom Drag and Drop Builder</h1>
                <DashboardTopBar onOpenMobileMenu={() => {}} />
                <DesignStudioSkeleton />
              </div>
            </div>
          }
        >
          <DesignStudioContent />
        </Suspense>
      </SidebarProvider>
    </UserProvider>
  );
}
