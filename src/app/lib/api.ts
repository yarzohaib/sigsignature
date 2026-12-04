/**
 * Backend API Client & Utilities
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  "https://api.sigsignature.com"
).replace(/\/$/, "");

import {
  getStoredToken,
  getStoredRefreshToken,
  getStoredUser,
  setAuthSession,
  clearAuthSession,
} from "./auth";
import type { TemplateSignatureData } from "@/types/template";
import type { StudioSignatureData } from "@/types/studio";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName?: string | null;
  companyName?: string | null;
  avatarUrl?: string | null;
  onboardingSeenAt?: string | null;
  isActive?: boolean;
  isVerified?: boolean;
  referralCode?: string | null;
  proTrialUntil?: string | null;
  isProTrialActive?: boolean;
  isProPlanActive?: boolean;
  referralCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SignupPayload {
  firstName: string;
  lastName?: string;
  email: string;
  password: string;
  referralCode?: string;
  subscribeNewsletter?: boolean;
}

export interface SignupResponse {
  success: boolean;
  message: string;
  data?: {
    user: UserProfile;
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data?: {
    user: UserProfile;
    tokens: AuthTokens;
  };
}

export interface MeResponse {
  success: boolean;
  data?: {
    user: UserProfile;
  };
}

/**
 * Register a new user with email, password, and name.
 */
export async function signupUser(payload: SignupPayload): Promise<SignupResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/signup`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        firstName: payload.firstName.trim(),
        lastName: payload.lastName ? payload.lastName.trim() : undefined,
        email: payload.email.trim(),
        password: payload.password,
        referralCode: payload.referralCode ? payload.referralCode.trim().toUpperCase() : undefined,
      }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(
      `Unable to reach backend server (${errorDetail}). Please check your network connection or server status.`
    );
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message ||
      (response.status === 409
        ? "User already exists with this email."
        : response.status === 400
        ? "Please verify your input fields."
        : "Failed to create account. Please try again.");
    throw new Error(message);
  }

  return result as SignupResponse;
}

/**
 * Authenticate existing user with email and password.
 */
export async function loginUser(payload: LoginPayload): Promise<LoginResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/login`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        email: payload.email.trim(),
        password: payload.password,
      }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(
      `Unable to reach backend server (${errorDetail}). Please check your network connection or server status.`
    );
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const retryAfterHeader = response.headers.get("retry-after");
    const retryAfterSeconds =
      (result && typeof result.retryAfterSeconds === "number"
        ? result.retryAfterSeconds
        : retryAfterHeader
        ? parseInt(retryAfterHeader, 10)
        : undefined) || undefined;

    let message =
      result?.message ||
      (response.status === 401
        ? "Invalid email or password"
        : response.status === 400
        ? "Email and password are required"
        : response.status === 429
        ? "Too many login attempts. Please try again in 5 minutes or reset your password."
        : "Login failed. Please try again.");

    // Format any legacy 429 rate limit message into friendly countdown guidance
    if (
      response.status === 429 ||
      message.includes("Too many requests to authentication service") ||
      message.includes("Too many login attempts")
    ) {
      if (!message.includes("reset your password")) {
        const timeText = retryAfterSeconds
          ? retryAfterSeconds >= 60
            ? `${Math.ceil(retryAfterSeconds / 60)} minutes`
            : `${retryAfterSeconds} seconds`
          : "5 minutes";
        message = `Too many login attempts. Please try again in ${timeText} or reset your password.`;
      }
    }

    const err = new Error(message) as Error & {
      status?: number;
      retryAfterSeconds?: number;
      code?: string;
    };
    err.status = response.status;
    err.retryAfterSeconds = retryAfterSeconds;
    err.code = result?.code;
    throw err;
  }

  return result as LoginResponse;
}

export type OAuthProvider = "google" | "github";

export interface StartOAuthOptions {
  /**
   * If true, open OAuth in a centered popup window instead of full tab redirect.
   * Defaults to false (in-tab navigation) to ensure reliable OAuth authentication
   * without browser popup blocks or multi-tab divergence.
   */
  popup?: boolean;
  /**
   * Callback fired if the popup is closed before completing authentication.
   */
  onPopupClosed?: () => void;
  /**
   * Callback fired if an OAuth error response or message is received.
   */
  onError?: (error: string) => void;
  /**
   * Callback fired upon successful OAuth flow.
   */
  onSuccess?: (redirectTarget?: string) => void;
}

/**
 * Initiates OAuth login with the backend provider endpoint, opening a popup by default
 * unless options.popup is explicitly false.
 */
export function startOAuth(
  provider: OAuthProvider,
  options?: StartOAuthOptions
): Promise<void> | void {
  if (typeof window === "undefined") {
    return;
  }

  const origin = window.location.origin;
  let refParam = "";
  try {
    const savedRef = sessionStorage.getItem("sig_referral_code") || localStorage.getItem("sig_referral_code");
    if (savedRef && savedRef.trim()) {
      refParam = `&ref=${encodeURIComponent(savedRef.trim().toUpperCase())}`;
    }
  } catch {
    // Ignore storage errors
  }
  const targetUrl = `${API_BASE_URL}/api/v1/auth/${provider}?frontend_url=${encodeURIComponent(origin)}${refParam}`;
  const usePopup = Boolean(options?.popup); // Default to full in-tab redirect to avoid new tab issues

  if (usePopup) {
    return new Promise<void>((resolve, reject) => {
      try {
        const width = 500;
        const height = 650;
        const left = window.screenX + Math.max(0, (window.outerWidth - width) / 2);
        const top = window.screenY + Math.max(0, (window.outerHeight - height) / 2.5);

        const popup = window.open(
          targetUrl,
          `sig_oauth_${provider}`,
          `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
        );

        if (!popup) {
          // Popup was blocked by browser settings; fall back to standard redirect
          try {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign(targetUrl);
          } catch {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.href = targetUrl;
          }
          resolve();
          return;
        }

        popup.focus();

        let finished = false;

        const messageHandler = (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          if (
            event.data?.type === "SIG_OAUTH_SUCCESS" ||
            event.data?.type === "GOOGLE_AUTH_SUCCESS"
          ) {
            cleanup();
            if (options?.onSuccess) {
              options.onSuccess(event.data.redirectTarget);
            }
            resolve();
          } else if (
            event.data?.type === "SIG_OAUTH_ERROR" ||
            event.data?.type === "GOOGLE_AUTH_ERROR"
          ) {
            cleanup();
            if (options?.onError) {
              options.onError(event.data.error || "oauth_failed");
            }
            if (options?.onPopupClosed) {
              options.onPopupClosed();
            }
            resolve();
          }
        };

        const intervalId = window.setInterval(() => {
          try {
            if (popup.closed) {
              cleanup();
              if (options?.onPopupClosed) {
                options.onPopupClosed();
              }
              resolve();
            }
          } catch {
            cleanup();
            if (options?.onPopupClosed) {
              options.onPopupClosed();
            }
            resolve();
          }
        }, 500);

        function cleanup() {
          if (finished) return;
          finished = true;
          window.clearInterval(intervalId);
          window.removeEventListener("message", messageHandler);
        }

        window.addEventListener("message", messageHandler);
      } catch (err) {
        reject(err);
      }
    });
  }

  // Standard redirect flow
  try {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(targetUrl);
  } catch {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = targetUrl;
  }
}

/**
 * Exchange one-time OAuth authorization code for session tokens and user profile.
 */
export async function exchangeOAuthCode(code: string): Promise<LoginResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/oauth/exchange`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        code: code.trim(),
      }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(
      `Unable to reach backend server (${errorDetail}). Please check your network connection or server status.`
    );
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message ||
      (response.status === 401
        ? "Invalid or expired code"
        : response.status === 400
        ? "Authorization code is required"
        : "Failed to exchange authorization code. Please try again.");
    throw new Error(message);
  }

  return result as LoginResponse;
}

// Mutex / promise deduplicator for concurrent token refresh calls
let refreshPromise: Promise<string | null> | null = null;

/**
 * Refreshes auth tokens using server HttpOnly cookie or stored refresh token.
 * Deduplicates concurrent calls so multiple parallel 401s trigger only one refresh request.
 */
export async function refreshAuthTokens(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  const storedRefreshToken = getStoredRefreshToken();
  const storedAccessToken = getStoredToken();
  if (!storedRefreshToken && !storedAccessToken) {
    return null;
  }

  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const storedRefreshToken = getStoredRefreshToken();
      const url = `${API_BASE_URL}/api/v1/auth/refresh`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include", // Sends HttpOnly refresh_token cookie
        body: JSON.stringify(storedRefreshToken ? { refreshToken: storedRefreshToken } : {}),
      });

      if (!response.ok) {
        clearAuthSession();
        return null;
      }

      const result = await response.json();
      const tokens: AuthTokens = result.data;
      const user = result.data?.user || getStoredUser();

      if (tokens?.accessToken && user) {
        setAuthSession(tokens, user);
        return tokens.accessToken;
      }

      return null;
    } catch (err) {
      console.warn("[API] Automatic token refresh failed:", err);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Fetch wrapper that automatically handles 401 Unauthorized by refreshing tokens and retrying.
 */
export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers || {});
  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const fetchOptions: RequestInit = {
    ...options,
    headers,
    credentials: "include",
  };

  let response = await fetch(url, fetchOptions);

  if (response.status === 401) {
    const freshToken = await refreshAuthTokens();
    if (freshToken) {
      headers.set("Authorization", `Bearer ${freshToken}`);
      response = await fetch(url, {
        ...fetchOptions,
        headers,
      });
    }
  }

  return response;
}

/**
 * Fetch current authenticated user's profile using access token.
 * Automatically refreshes the session if the token has expired.
 */
export async function getCurrentUser(accessToken?: string): Promise<UserProfile> {
  const token = accessToken || getStoredToken();
  if (!token) {
    throw new Error("No authentication token found.");
  }

  const url = `${API_BASE_URL}/api/v1/auth/me`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers,
      credentials: "include",
    });

    // If access token expired (401), automatically refresh and retry!
    if (response.status === 401) {
      const freshToken = await refreshAuthTokens();
      if (freshToken) {
        headers["Authorization"] = `Bearer ${freshToken}`;
        response = await fetch(url, {
          method: "GET",
          headers,
          credentials: "include",
        });
      }
    }
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Failed to contact server (${errorDetail})`);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.data?.user) {
    const message = result?.message || "Failed to retrieve authenticated user.";
    throw new Error(message);
  }

  return result.data.user as UserProfile;
}

/**
 * Revoke session on backend logout.
 */
export async function logoutUser(refreshToken?: string): Promise<void> {
  const token = refreshToken || getStoredRefreshToken();
  const url = `${API_BASE_URL}/api/v1/auth/logout`;

  try {
    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      body: JSON.stringify(token ? { refreshToken: token } : {}),
    });
  } catch {
    // Ignore network error on logout cleanup
  }
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
  resetToken?: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface VerifyEmailResponse {
  success: boolean;
  message: string;
}

/**
 * Request password reset link for user email.
 */
export async function requestForgotPassword(email: string): Promise<ForgotPasswordResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/forgot-password`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: email.trim() }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Unable to reach backend server (${errorDetail}).`);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message = result?.message || "Failed to process forgot password request.";
    throw new Error(message);
  }

  return result as ForgotPasswordResponse;
}

export interface ValidateResetTokenResponse {
  success: boolean;
  valid: boolean;
  message: string;
}

/**
 * Validate password reset token on mount before displaying the reset form.
 */
export async function validateResetToken(token: string): Promise<ValidateResetTokenResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/validate-reset-token`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ token: token.trim() }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Unable to reach backend server (${errorDetail}).`);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message ||
      "Invalid or expired reset token";
    throw new Error(message);
  }

  return result as ValidateResetTokenResponse;
}

/**
 * Reset password using reset token.
 */
export async function resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/reset-password`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        token: payload.token.trim(),
        newPassword: payload.newPassword,
      }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Unable to reach backend server (${errorDetail}).`);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message ||
      "Failed to reset password. The reset link or token may be invalid or expired.";
    throw new Error(message);
  }

  return result as ResetPasswordResponse;
}

/**
 * Request email verification link for an account.
 */
export async function requestEmailVerification(email: string): Promise<VerifyEmailResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/request-verification`;
  let response: Response;
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
      signal: controller?.signal,
    });
  } catch (networkErr: unknown) {
    if (networkErr instanceof Error && networkErr.name === "AbortError") {
      throw new Error("Verification request timed out. Please check your connection and try again.");
    }
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Unable to reach backend server (${errorDetail}).`);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message = result?.message || "Failed to process email verification request.";
    throw new Error(message);
  }

  return result as VerifyEmailResponse;
}

/**
 * Verify user's email address using a secure, unexpired token.
 */
export async function verifyEmailWithToken(token: string): Promise<VerifyEmailResponse> {
  const url = `${API_BASE_URL}/api/v1/auth/verify-email`;
  let response: Response;
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ token: token.trim() }),
      signal: controller?.signal,
    });
  } catch (networkErr: unknown) {
    if (networkErr instanceof Error && networkErr.name === "AbortError") {
      throw new Error("Verification request timed out. Please check your connection and try again.");
    }
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(`Unable to reach backend server (${errorDetail}).`);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      result?.message ||
      "Failed to verify email. The verification link or token may be invalid or expired.";
    throw new Error(message);
  }

  return result as VerifyEmailResponse;
}

// Backward-compatible alias
export async function verifyEmail(email: string, token?: string): Promise<VerifyEmailResponse> {
  if (token) {
    return verifyEmailWithToken(token);
  }
  return requestEmailVerification(email);
}

export type UploadKind = "avatar" | "logo";
export type UploadContentType = "image/jpeg" | "image/png" | "image/webp";

export interface PresignUploadPayload {
  kind: UploadKind;
  contentType: UploadContentType;
  size: number;
}

export interface PresignUploadData {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

export interface PresignUploadResponse {
  success: boolean;
  message?: string;
  data?: PresignUploadData;
}

/**
 * Request a presigned S3 upload URL for avatar or logo image uploads.
 * Uses authenticated apiFetch with automatic token refresh on 401.
 */
export async function requestUploadUrl(payload: PresignUploadPayload): Promise<PresignUploadData> {
  const url = `${API_BASE_URL}/api/v1/uploads/presign`;

  let response: Response;
  try {
    response = await apiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        kind: payload.kind,
        contentType: payload.contentType,
        size: payload.size,
      }),
    });
  } catch (networkErr: unknown) {
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new Error(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`
    );
  }

  const result: PresignUploadResponse | null = await response.json().catch(() => null);

  if (!response.ok || !result?.success || !result?.data) {
    const message =
      result?.message ||
      (response.status === 401
        ? "Please log in to upload images."
        : `Failed to request upload URL (HTTP ${response.status}).`);
    throw new Error(message);
  }

  return result.data;
}

/**
 * Custom API Error carrying HTTP status code and backend error code (e.g. SIGNATURE_LIMIT_REACHED).
 */
export class ApiError extends Error {
  statusCode: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(message: string, statusCode: number, code?: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Helper to identify whether an error indicates the signature plan limit has been reached.
 */
export function isSignatureLimitError(err: unknown): boolean {
  if (err instanceof ApiError) {
    if (err.code === "SIGNATURE_LIMIT_REACHED") return true;
    if (err.statusCode === 403 && /limit|quota|slots|upgrade to pro/i.test(err.message)) return true;
  }
  if (typeof err === "object" && err !== null) {
    if ("code" in err && (err as { code: unknown }).code === "SIGNATURE_LIMIT_REACHED") {
      return true;
    }
    const code = "statusCode" in err ? (err as { statusCode: unknown }).statusCode : "status" in err ? (err as { status: unknown }).status : null;
    if (code === 403) {
      const msg = "message" in err ? String((err as { message: unknown }).message) : "";
      if (/limit|quota|slots|upgrade to pro/i.test(msg)) {
        return true;
      }
    }
  }
  if (err instanceof Error && /maximum signature limit|upgrade to pro/i.test(err.message)) {
    return true;
  }
  return false;
}

export interface BackendSavedSignature {
  id: string;
  templateId: string;
  templateVersion: number;
  name: string;
  data: TemplateSignatureData | StudioSignatureData;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSignaturePayload {
  name: string;
  templateId: string;
  templateVersion?: number;
  data: TemplateSignatureData | StudioSignatureData;
}

export interface UpdateSignaturePayload {
  name?: string;
  templateId?: string;
  templateVersion?: number;
  data?: TemplateSignatureData | StudioSignatureData;
}

interface GenericApiResponse<T> {
  success: boolean;
  message?: string;
  code?: string;
  retryAfterSeconds?: number;
  data?: T;
}

async function handleSignatureApiResponse<T>(
  response: Response,
  defaultErrorMessage: string
): Promise<T> {
  const result: GenericApiResponse<T> | null = await response.json().catch(() => null);

  if (!response.ok) {
    const message = result?.message || `${defaultErrorMessage} (HTTP ${response.status})`;
    const code = result?.code;
    const retryAfterHeader = response.headers.get("Retry-After");
    const retryAfterSeconds =
      typeof result?.retryAfterSeconds === "number"
        ? result.retryAfterSeconds
        : retryAfterHeader
        ? parseInt(retryAfterHeader, 10)
        : undefined;
    throw new ApiError(message, response.status, code, Number.isNaN(retryAfterSeconds) ? undefined : retryAfterSeconds);
  }

  return (result?.data ?? null) as T;
}

// Deduplication promise for concurrent fetchSignatures calls
let fetchSignaturesPromise: Promise<BackendSavedSignature[]> | null = null;

/**
 * Fetch all saved signatures for the authenticated user.
 */
export async function fetchSignatures(): Promise<BackendSavedSignature[]> {
  const token = getStoredToken();
  if (!token) {
    return [];
  }

  if (fetchSignaturesPromise) {
    return fetchSignaturesPromise;
  }

  fetchSignaturesPromise = (async () => {
    const url = `${API_BASE_URL}/api/v1/signatures`;

    try {
      const response = await apiFetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result?.message || `Failed to load signatures (HTTP ${response.status})`;
        const code = result?.code;
        throw new ApiError(message, response.status, code);
      }

      if (result?.meta?.lifetimeCreated !== undefined && typeof window !== "undefined") {
        try {
          const currentUser = getStoredUser();
          if (currentUser?.id) {
            localStorage.setItem(`sig_lifetime_created_count_${currentUser.id}`, String(result.meta.lifetimeCreated));
          }
        } catch {
          // ignore storage errors
        }
      }

      return (result?.data ?? []) as BackendSavedSignature[];
    } catch (networkErr: unknown) {
      if (networkErr instanceof ApiError) throw networkErr;
      const errorDetail =
        networkErr instanceof Error ? networkErr.message : "Network request failed";
      throw new ApiError(
        `Unable to reach backend server (${errorDetail}). Please check your connection.`,
        0
      );
    } finally {
      fetchSignaturesPromise = null;
    }
  })();

  return fetchSignaturesPromise;
}

/**
 * Fetch a single saved signature by ID.
 */
export async function fetchSignatureById(id: string): Promise<BackendSavedSignature | null> {
  const token = getStoredToken();
  if (!token) {
    return null;
  }

  const url = `${API_BASE_URL}/api/v1/signatures/${encodeURIComponent(id)}`;

  try {
    const response = await apiFetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    return await handleSignatureApiResponse<BackendSavedSignature>(
      response,
      "Failed to load signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Create a new signature record in the backend.
 */
export async function createSignature(
  payload: CreateSignaturePayload
): Promise<BackendSavedSignature> {
  const url = `${API_BASE_URL}/api/v1/signatures`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name: payload.name.trim(),
        templateId: payload.templateId,
        templateVersion: payload.templateVersion ?? 1,
        data: payload.data,
      }),
    });

    return await handleSignatureApiResponse<BackendSavedSignature>(
      response,
      "Failed to save signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Update an existing signature record.
 */
export async function updateSignature(
  id: string,
  payload: UpdateSignaturePayload
): Promise<BackendSavedSignature> {
  const url = `${API_BASE_URL}/api/v1/signatures/${encodeURIComponent(id)}`;

  try {
    const response = await apiFetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
        ...(payload.templateId !== undefined ? { templateId: payload.templateId } : {}),
        ...(payload.templateVersion !== undefined
          ? { templateVersion: payload.templateVersion }
          : {}),
        ...(payload.data !== undefined ? { data: payload.data } : {}),
      }),
    });

    return await handleSignatureApiResponse<BackendSavedSignature>(
      response,
      "Failed to update signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Delete a signature record by ID.
 */
export async function deleteSignature(id: string): Promise<void> {
  const url = `${API_BASE_URL}/api/v1/signatures/${encodeURIComponent(id)}`;

  try {
    const response = await apiFetch(url, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
    });

    await handleSignatureApiResponse<void>(response, "Failed to delete signature");
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Duplicate an existing signature by ID.
 */
export async function duplicateSignature(id: string): Promise<BackendSavedSignature> {
  const url = `${API_BASE_URL}/api/v1/signatures/${encodeURIComponent(id)}/duplicate`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    return await handleSignatureApiResponse<BackendSavedSignature>(
      response,
      "Failed to duplicate signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

// ---------------------------------------------------------------------------
// Team Signatures API
// ---------------------------------------------------------------------------

export type TeamMemberStatus = "draft" | "sent" | "accepted" | "expired" | "revoked";

export type BackendSocialPlatform =
  | "linkedin"
  | "x"
  | "facebook"
  | "instagram"
  | "github"
  | "youtube"
  | "website";

export interface BackendTeamMemberSocial {
  platform: BackendSocialPlatform | string;
  url: string;
}

export interface BackendTeamMember {
  id: string;
  teamId?: string;
  name: string;
  email: string;
  jobTitle: string;
  phone: string;
  photoUrl: string;
  socials?: BackendTeamMemberSocial[];
  status: TeamMemberStatus;
  sentAt: string | null;
  acceptedAt: string | null;
  tokenExpiresAt: string | null;
  sendCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BackendTeam {
  id: string;
  ownerId?: string;
  name: string;
  kind: "template" | "studio";
  templateId: string;
  templateVersion: number;
  data: unknown;
  memberLimit: number;
  createdAt: string;
  updatedAt: string;
  members: BackendTeamMember[];
}

export interface CreateTeamPayload {
  signatureId: string;
  name?: string;
}

export interface UpdateTeamPayload {
  name?: string;
  data?: unknown;
}

export interface AddTeamMemberPayload {
  name: string;
  email: string;
  jobTitle?: string;
  phone?: string;
  photoUrl?: string;
  socials?: BackendTeamMemberSocial[];
}

export interface UpdateTeamMemberPayload {
  name?: string;
  email?: string;
  jobTitle?: string;
  phone?: string;
  photoUrl?: string;
  socials?: BackendTeamMemberSocial[];
}

export interface SendTeamMemberResult extends BackendTeamMember {
  devInviteUrl?: string;
  suppressed?: boolean;
  delivered?: boolean;
}

/**
 * Fetch the authenticated user's team signature and members.
 * Returns null if the user does not have a team.
 */
export async function getTeam(): Promise<BackendTeam | null> {
  const url = `${API_BASE_URL}/api/v1/team`;

  try {
    const response = await apiFetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    return await handleSignatureApiResponse<BackendTeam | null>(
      response,
      "Failed to load team signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Create a new team signature snapshot from an existing signature.
 */
export async function createTeamFromSignature(
  payload: CreateTeamPayload
): Promise<BackendTeam> {
  const url = `${API_BASE_URL}/api/v1/team`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        signatureId: payload.signatureId,
        ...(payload.name ? { name: payload.name.trim() } : {}),
      }),
    });

    return await handleSignatureApiResponse<BackendTeam>(
      response,
      "Failed to create team signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Update the team's name and/or signature design data.
 */
export async function updateTeam(
  patch: UpdateTeamPayload
): Promise<BackendTeam> {
  const url = `${API_BASE_URL}/api/v1/team`;

  try {
    const response = await apiFetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.data !== undefined ? { data: patch.data } : {}),
      }),
    });

    return await handleSignatureApiResponse<BackendTeam>(
      response,
      "Failed to update team signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Delete the team signature and all its members.
 */
export async function deleteTeam(): Promise<void> {
  const url = `${API_BASE_URL}/api/v1/team`;

  try {
    const response = await apiFetch(url, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
    });

    await handleSignatureApiResponse<void>(
      response,
      "Failed to delete team signature"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Add a new team member.
 */
export async function addTeamMember(
  input: AddTeamMemberPayload
): Promise<BackendTeamMember> {
  const url = `${API_BASE_URL}/api/v1/team/members`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        jobTitle: input.jobTitle !== undefined ? input.jobTitle.trim() : "",
        phone: input.phone !== undefined ? input.phone.trim() : "",
        photoUrl: input.photoUrl !== undefined ? input.photoUrl.trim() : "",
        ...(input.socials !== undefined ? { socials: input.socials } : {}),
      }),
    });

    return await handleSignatureApiResponse<BackendTeamMember>(
      response,
      "Failed to add team member"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Update an existing team member's details.
 */
export async function updateTeamMember(
  id: string,
  patch: UpdateTeamMemberPayload
): Promise<BackendTeamMember> {
  const url = `${API_BASE_URL}/api/v1/team/members/${encodeURIComponent(id)}`;

  try {
    const response = await apiFetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.email !== undefined ? { email: patch.email.trim().toLowerCase() } : {}),
        ...(patch.jobTitle !== undefined ? { jobTitle: patch.jobTitle.trim() } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
        ...(patch.photoUrl !== undefined ? { photoUrl: patch.photoUrl.trim() } : {}),
        ...(patch.socials !== undefined ? { socials: patch.socials } : {}),
      }),
    });

    return await handleSignatureApiResponse<BackendTeamMember>(
      response,
      "Failed to update team member"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Remove a member from the team.
 */
export async function removeTeamMember(id: string): Promise<void> {
  const url = `${API_BASE_URL}/api/v1/team/members/${encodeURIComponent(id)}`;

  try {
    const response = await apiFetch(url, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
    });

    await handleSignatureApiResponse<void>(
      response,
      "Failed to remove team member"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Send or resend an email invite to a team member.
 * Returns the member plus optional devInviteUrl and suppressed flags.
 */
export async function sendTeamMember(id: string): Promise<SendTeamMemberResult> {
  const url = `${API_BASE_URL}/api/v1/team/members/${encodeURIComponent(id)}/send`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to send invite email (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    const member = (result?.data ?? {}) as BackendTeamMember;
    return {
      ...member,
      devInviteUrl: result?.devInviteUrl || (result?.data?.devInviteUrl as string | undefined),
      suppressed: Boolean(result?.suppressed),
      delivered: Boolean(result?.delivered),
    };
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Revoke an active invite link for a team member.
 */
export async function revokeTeamMember(id: string): Promise<BackendTeamMember> {
  const url = `${API_BASE_URL}/api/v1/team/members/${encodeURIComponent(id)}/revoke`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    return await handleSignatureApiResponse<BackendTeamMember>(
      response,
      "Failed to revoke invite"
    );
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

export interface AccountSettings {
  defaultTemplateId: string | null;
  defaultExportFormat: "html" | "plain";
  signatureFont: string;
  brandColor: string;
  includePhoto: boolean;
  notifyProductUpdates: boolean;
  notifyTips: boolean;
  premiumWaitlistAt: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AccountUsage {
  signatures: number;
  signatureLimit: number;
}

export interface AccountData {
  user: UserProfile;
  hasPassword: boolean;
  providers: string[];
  settings: AccountSettings;
  usage: AccountUsage;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string | null;
  companyName?: string | null;
  avatarUrl?: string | null;
}

export interface UpdateSettingsPayload {
  defaultTemplateId?: string | null;
  defaultExportFormat?: "html" | "plain";
  signatureFont?: string;
  brandColor?: string;
  includePhoto?: boolean;
  notifyProductUpdates?: boolean;
  notifyTips?: boolean;
}

/**
 * Fetch full account profile, settings, providers, and usage limits.
 */
export async function fetchAccount(): Promise<AccountData> {
  const url = `${API_BASE_URL}/api/v1/account`;

  try {
    const response = await apiFetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to load account (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return (result?.data ?? {}) as AccountData;
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Update personal profile details (firstName, lastName, companyName).
 */
export async function updateAccountProfile(
  payload: UpdateProfilePayload
): Promise<UserProfile> {
  const url = `${API_BASE_URL}/api/v1/account`;

  try {
    const response = await apiFetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to update profile (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return (result?.data?.user ?? {}) as UserProfile;
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Update signature defaults and notifications settings.
 */
export async function updateAccountSettings(
  payload: UpdateSettingsPayload
): Promise<AccountSettings> {
  const url = `${API_BASE_URL}/api/v1/account/settings`;

  try {
    const response = await apiFetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to update settings (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return (result?.data?.settings ?? {}) as AccountSettings;
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Mark onboarding popup as seen on the backend (idempotent).
 */
export async function markOnboardingSeenApi(): Promise<{ onboardingSeenAt?: string }> {
  const url = `${API_BASE_URL}/api/v1/account/onboarding-seen`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to mark onboarding seen (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return result?.data ?? {};
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Join premium waitlist (idempotent).
 */
export async function joinWaitlist(): Promise<AccountSettings> {
  const url = `${API_BASE_URL}/api/v1/account/waitlist`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to join waitlist (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return (result?.data?.settings ?? {}) as AccountSettings;
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

export interface UserSession {
  id: string;
  userId: string;
  isCurrent: boolean;
  device: string;
  deviceName?: string | null;
  userAgent?: string | null;
  ipAddress?: string | null;
  lastUsedAt: string;
  expiresAt?: string;
  revokedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface DeleteAccountPayload {
  password?: string;
  confirm?: string;
}

/**
 * Maps error codes from account security endpoints to user-friendly messages.
 */
export function getFriendlySecurityErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "INVALID_CURRENT_PASSWORD":
        return "The current password you entered is incorrect.";
      case "NO_PASSWORD_SET":
        return "No password is set on this account. You sign in using a social provider.";
      case "CONFIRMATION_REQUIRED":
        return "Confirmation required. Please type DELETE to confirm.";
      case "INVALID_PASSWORD":
        return "Incorrect password. Please try again.";
      case "PASSWORD_UNCHANGED":
        return "Your new password must be different from your current password.";
      case "RATE_LIMIT_EXCEEDED":
        return "Too many attempts. Please wait a little while before trying again.";
      default:
        if (err.statusCode === 429) {
          return "Rate limit reached. Please wait a little while before trying again.";
        }
        return err.message;
    }
  }

  if (err instanceof Error) {
    return err.message;
  }

  return "An unexpected error occurred. Please try again.";
}

/**
 * Change account password (revokes other active sessions).
 */
export async function changeAccountPassword(
  payload: ChangePasswordPayload
): Promise<{ message: string }> {
  const url = `${API_BASE_URL}/api/v1/account/password`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to change password (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return { message: result?.message || "Password changed successfully" };
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Fetch all active sessions for the authenticated user.
 */
export async function fetchUserSessions(): Promise<UserSession[]> {
  const url = `${API_BASE_URL}/api/v1/auth/sessions`;

  try {
    const response = await apiFetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to fetch sessions (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    const sessions = (result?.data?.sessions ?? []) as UserSession[];
    return sessions;
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Revoke a specific session by ID.
 */
export async function revokeUserSession(sessionId: string): Promise<void> {
  const url = `${API_BASE_URL}/api/v1/auth/sessions/${encodeURIComponent(sessionId)}`;

  try {
    const response = await apiFetch(url, {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message = result?.message || `Failed to revoke session (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Revoke all active sessions except the current one.
 */
export async function revokeOtherUserSessions(): Promise<{ count: number }> {
  const url = `${API_BASE_URL}/api/v1/auth/sessions/revoke-others`;

  try {
    const response = await apiFetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        result?.message || `Failed to revoke other sessions (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    const count = Number(result?.count ?? result?.revokedCount ?? 0);
    return { count };
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Download account data as a JSON blob attachment.
 */
export async function downloadAccountExport(): Promise<Blob> {
  const url = `${API_BASE_URL}/api/v1/account/export`;

  try {
    const response = await apiFetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      const message =
        result?.message || `Failed to export account data (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }

    return await response.blob();
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

/**
 * Permanently delete user account and all owned resources.
 */
export async function deleteUserAccount(payload: DeleteAccountPayload): Promise<void> {
  const url = `${API_BASE_URL}/api/v1/account`;

  try {
    const response = await apiFetch(url, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      const message =
        result?.message || `Failed to delete account (HTTP ${response.status})`;
      throw new ApiError(message, response.status, result?.code);
    }
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const errorDetail =
      networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(
      `Unable to reach backend server (${errorDetail}). Please check your connection.`,
      0
    );
  }
}

export interface ReferralInfoResponse {
  referralCode: string;
  shareUrl: string;
  referralCount: number;
  proTrialUntil: string | null;
  isProTrialActive: boolean;
}

export interface SendReferralInviteResponse {
  success: boolean;
  message: string;
}

/**
 * Fetch referral details for the authenticated user (referralCode, shareUrl, referralCount, proTrial status)
 */
export async function getReferralInfo(): Promise<ReferralInfoResponse> {
  const url = `${API_BASE_URL}/api/v1/referrals`;
  const response = await apiFetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.data) {
    const message = result?.message || "Failed to load referral details.";
    throw new ApiError(message, response.status, result?.code);
  }

  return result.data as ReferralInfoResponse;
}

/**
 * Send a 1-click referral email invitation to a recipient
 */
export async function sendReferralInvite(email: string): Promise<SendReferralInviteResponse> {
  const url = `${API_BASE_URL}/api/v1/referrals/invite`;
  const response = await apiFetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email: email.trim() }),
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = result?.message || "Failed to send referral invitation.";
    throw new ApiError(message, response.status, result?.code);
  }

  return result as SendReferralInviteResponse;
}

/* ------------------------------------------------------------------ */
/* Gmail integration                                                   */
/* ------------------------------------------------------------------ */

export interface GmailConnectionInfo {
  provider: string;
  accountEmail: string;
  lastPushedAt: string | null;
  lastSignatureId: string | null;
  connectedAt: string | null;
}

export interface GmailStatus {
  configured: boolean;
  connected: boolean;
  connection: GmailConnectionInfo | null;
}

export interface GmailPushResult {
  accountEmail: string;
  lastPushedAt: string;
  characters: number;
}

async function gmailRequest<T>(path: string, options: RequestInit, fallback: string): Promise<T> {
  try {
    const response = await apiFetch(`${API_BASE_URL}/api/v1/integrations/gmail${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) },
    });
    return await handleSignatureApiResponse<T>(response, fallback);
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const detail = networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(`Unable to reach backend server (${detail}). Please check your connection.`, 0);
  }
}

export function fetchGmailStatus(): Promise<GmailStatus> {
  return gmailRequest<GmailStatus>("", { method: "GET" }, "Failed to load Gmail status");
}

/** Returns the Google consent URL. The caller should send the browser there. */
export async function startGmailConnect(): Promise<string> {
  const data = await gmailRequest<{ url: string }>(
    "/connect",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frontendOrigin: window.location.origin }),
    },
    "Failed to start Gmail connection"
  );
  return data.url;
}

export function pushSignatureToGmail(signatureId: string, html: string): Promise<GmailPushResult> {
  return gmailRequest<GmailPushResult>(
    "/push",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signatureId, html }),
    },
    "Failed to update Gmail signature"
  );
}

export async function disconnectGmail(): Promise<void> {
  await gmailRequest<{ disconnected: boolean }>("", { method: "DELETE" }, "Failed to disconnect Gmail");
}

export async function removeGmailSignature(): Promise<void> {
  await gmailRequest<{ removed: boolean }>("/signature", { method: "DELETE" }, "Failed to remove Gmail signature");
}

/** Friendly text for the error codes returned by the Gmail endpoints. */
export function getGmailErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "GMAIL_RECONNECT_REQUIRED":
        return "Google access expired. Please reconnect Gmail in Settings.";
      case "GMAIL_NOT_CONNECTED":
        return "Connect your Gmail account in Settings first.";
      case "GMAIL_EMBEDDED_IMAGE":
        return "This signature has an embedded image. Re-upload your photo or logo so it has a public link, then try again.";
      case "GMAIL_SIGNATURE_TOO_LARGE":
        return "This signature is too large for Gmail (10,000 character limit). Try removing some elements.";
      case "GMAIL_NOT_CONFIGURED":
        return "Gmail integration is not available yet. Please try again later.";
      default:
        return err.message;
    }
  }
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export function isGmailReconnectError(err: unknown): boolean {
  return err instanceof ApiError && (err.code === "GMAIL_RECONNECT_REQUIRED" || err.code === "GMAIL_NOT_CONNECTED");
}

/* ------------------------------------------------------------------ */
/* Zoho Mail integration                                               */
/* ------------------------------------------------------------------ */

async function zohoRequest<T>(path: string, options: RequestInit, fallback: string): Promise<T> {
  try {
    const response = await apiFetch(`${API_BASE_URL}/api/v1/integrations/zoho${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) },
    });
    return await handleSignatureApiResponse<T>(response, fallback);
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const detail = networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(`Unable to reach backend server (${detail}). Please check your connection.`, 0);
  }
}

export function fetchZohoStatus(): Promise<GmailStatus> {
  return zohoRequest<GmailStatus>("", { method: "GET" }, "Failed to load Zoho Mail status");
}

/** Returns the Zoho consent URL. The caller should send the browser there. */
export async function startZohoConnect(): Promise<string> {
  const data = await zohoRequest<{ url: string }>(
    "/connect",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frontendOrigin: window.location.origin }),
    },
    "Failed to start Zoho Mail connection"
  );
  return data.url;
}

export function pushSignatureToZoho(signatureId: string, html: string): Promise<GmailPushResult> {
  return zohoRequest<GmailPushResult>(
    "/push",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signatureId, html }),
    },
    "Failed to update Zoho Mail signature"
  );
}

export async function disconnectZoho(): Promise<void> {
  await zohoRequest<{ disconnected: boolean }>("", { method: "DELETE" }, "Failed to disconnect Zoho Mail");
}

export async function removeZohoSignature(): Promise<void> {
  await zohoRequest<{ removed: boolean }>("/signature", { method: "DELETE" }, "Failed to remove Zoho Mail signature");
}

export function getZohoErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    switch (err.code) {
      case "ZOHO_RECONNECT_REQUIRED":
        return "Zoho access expired. Please reconnect Zoho Mail in Settings.";
      case "ZOHO_NOT_CONNECTED":
        return "Connect your Zoho Mail account in Settings first.";
      case "ZOHO_NOT_CONFIGURED":
        return "Zoho Mail integration is not available yet. Please try again later.";
      case "ZOHO_REJECTED_SIGNATURE":
        return "Zoho rejected this signature. Try a simpler design, then push again.";
      case "GMAIL_EMBEDDED_IMAGE":
      case "GMAIL_SIGNATURE_TOO_LARGE":
      case "GMAIL_EMPTY_SIGNATURE":
        return getGmailErrorMessage(err);
      default:
        return err.message;
    }
  }
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export function isZohoReconnectError(err: unknown): boolean {
  return err instanceof ApiError && (err.code === "ZOHO_RECONNECT_REQUIRED" || err.code === "ZOHO_NOT_CONNECTED");
}

/* ------------------------------------------------------------------ */
/* Google Workspace team push                                          */
/* ------------------------------------------------------------------ */

export interface WorkspaceClaim {
  domain: string;
  adminEmail: string;
  txtHost: string;
  txtValue: string;
  dnsVerified: boolean;
  delegationVerified: boolean;
  status: "pending_dns" | "pending_delegation" | "active";
  lastPushedAt: string | null;
}

export interface WorkspaceStatus {
  configured: boolean;
  delegation: { clientId: string; scope: string } | null;
  hasTeam: boolean;
  claim: WorkspaceClaim | null;
}

export interface WorkspacePushResultItem {
  memberId: string;
  email: string;
  ok: boolean;
  code?: string;
  message?: string;
}

export interface WorkspacePushResult {
  results: WorkspacePushResultItem[];
  summary: { total: number; succeeded: number; failed: number };
}

async function workspaceRequest<T>(path: string, options: RequestInit, fallback: string): Promise<T> {
  try {
    const response = await apiFetch(`${API_BASE_URL}/api/v1/workspace${path}`, {
      ...options,
      headers: { Accept: "application/json", ...(options.headers || {}) },
    });
    return await handleSignatureApiResponse<T>(response, fallback);
  } catch (networkErr: unknown) {
    if (networkErr instanceof ApiError) throw networkErr;
    const detail = networkErr instanceof Error ? networkErr.message : "Network request failed";
    throw new ApiError(`Unable to reach backend server (${detail}). Please check your connection.`, 0);
  }
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export function fetchWorkspaceStatus(): Promise<WorkspaceStatus> {
  return workspaceRequest<WorkspaceStatus>("", { method: "GET" }, "Failed to load Google Workspace status");
}

export function claimWorkspaceDomain(domain: string, adminEmail: string): Promise<WorkspaceClaim> {
  return workspaceRequest<WorkspaceClaim>(
    "/domain",
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ domain, adminEmail }) },
    "Failed to save the domain"
  );
}

export function verifyWorkspaceDomain(): Promise<WorkspaceClaim> {
  return workspaceRequest<WorkspaceClaim>("/verify", { method: "POST" }, "Failed to verify the domain");
}

export function pushWorkspaceSignatures(
  items: { memberId: string; html: string }[]
): Promise<WorkspacePushResult> {
  return workspaceRequest<WorkspacePushResult>(
    "/push",
    { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ items }) },
    "Failed to push signatures"
  );
}

export async function removeWorkspaceDomain(): Promise<void> {
  await workspaceRequest<{ removed: boolean }>("", { method: "DELETE" }, "Failed to remove the domain");
}

export interface ContactMessagePayload {
  name: string;
  email: string;
  about?: string;
  emailClient?: string;
  message: string;
}

export interface ContactMessageResponse {
  success: boolean;
  message: string;
}

/**
 * Submits a contact inquiry to the backend to be sent to support@sigsignature.com
 */
export async function submitContactMessage(
  payload: ContactMessagePayload
): Promise<ContactMessageResponse> {
  const url = `${API_BASE_URL}/api/v1/contact`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        about: payload.about ? payload.about.trim() : undefined,
        emailClient: payload.emailClient ? payload.emailClient.trim() : undefined,
        message: payload.message.trim(),
      }),
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the server. Please check your internet connection.",
      0,
      "NETWORK_ERROR"
    );
  }

  let body: any;
  try {
    body = await response.json();
  } catch {
    throw new ApiError(
      "An unexpected server error occurred. Please try again.",
      response.status,
      "PARSE_ERROR"
    );
  }

  if (!response.ok || !body.success) {
    const message =
      body?.message ||
      (Array.isArray(body?.errors) && body.errors.length > 0 ? body.errors[0].message : null) ||
      "Failed to send your message. Please try again.";
    throw new ApiError(message, response.status, body?.code || "SUBMIT_FAILED");
  }

  return body as ContactMessageResponse;
}

export function formatRetryDuration(seconds: number): string {
  if (seconds <= 0) return "a moment";
  const mins = Math.ceil(seconds / 60);
  if (mins === 1) return "1 minute";
  if (mins < 60) return `${mins} minutes`;
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return remainingMins > 0 ? `${hours} hour${hours > 1 ? "s" : ""} ${remainingMins} min` : `${hours} hour${hours > 1 ? "s" : ""}`;
}

export function getWorkspaceErrorMessage(codeOrErr: unknown): string {
  const code = codeOrErr instanceof ApiError ? codeOrErr.code : typeof codeOrErr === "string" ? codeOrErr : undefined;
  const retrySecs = codeOrErr instanceof ApiError ? codeOrErr.retryAfterSeconds : undefined;

  switch (code) {
    case "WORKSPACE_RATE_LIMITED":
      return retrySecs && retrySecs > 0
        ? `Too many domain updates. Please wait ${formatRetryDuration(retrySecs)} before making further updates.`
        : "Too many domain updates. Please wait a few minutes before trying again.";
    case "WORKSPACE_NOT_CONFIGURED":
      return "Google Workspace push is not available yet. Please try again later.";
    case "WORKSPACE_TEAM_REQUIRED":
      return "Create your team first, then set up Google Workspace.";
    case "WORKSPACE_BAD_DOMAIN":
      return "Enter a valid company domain (for example: company.com).";
    case "WORKSPACE_DOMAIN_HAS_AT_SYMBOL":
      return "Enter your domain name only, without an @ symbol (for example: company.com).";
    case "WORKSPACE_FREE_MAIL_DOMAIN":
      return "Free mail providers such as gmail.com are not supported. Enter your company domain.";
    case "WORKSPACE_ADMIN_DOMAIN_MISMATCH":
      return "Admin email must be an address on the specified company domain.";
    case "WORKSPACE_DOMAIN_NOT_VERIFIED":
      return "Verify your domain before pushing signatures.";
    case "WORKSPACE_DNS_UNAVAILABLE":
      return "We could not check your DNS right now. Please try again in a minute.";
    case "WORKSPACE_DELEGATION_MISSING":
      return "Domain wide delegation is not set up in the Google Admin console yet.";
    case "WORKSPACE_MAILBOX_UNAVAILABLE":
      return "This mailbox was not found in your Google Workspace.";
    case "NOT_ON_DOMAIN":
      return "This member's email is not on your verified domain.";
    case "MEMBER_NOT_FOUND":
      return "This member is no longer in your team.";
    case "GMAIL_EMBEDDED_IMAGE":
    case "GMAIL_SIGNATURE_TOO_LARGE":
    case "GMAIL_EMPTY_SIGNATURE":
      return getGmailErrorMessage(new ApiError("", 400, code));
    default:
      return codeOrErr instanceof Error ? codeOrErr.message : "Something went wrong. Please try again.";
  }
}

export interface AdminStats {
  overview: {
    totalUsers: number;
    proUsers: number;
    freeUsers: number;
    totalSignatures: number;
    totalTeams: number;
    gmailConnections: number;
    zohoConnections: number;
    workspaceClaims: number;
  };
  charts: {
    userGrowth: Array<{ date: string; count: number }>;
    signatureGrowth: Array<{ date: string; count: number }>;
    planDistribution: Array<{ name: string; value: number }>;
    integrationAdoption: Array<{ name: string; count: number }>;
  };
  recentUsers: Array<{
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    plan: string;
    createdAt: string;
  }>;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await fetch(`${API_BASE_URL}/api/v1/admin/stats`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      payload?.message || "Failed to load admin statistics",
      res.status,
      payload?.code
    );
  }
  return payload.data as AdminStats;
}

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}/api/v1/admin${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    credentials: "include",
    cache: "no-store",
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      payload?.message || "Admin request failed",
      res.status,
      payload?.code
    );
  }
  return payload.data as T;
}

export interface AdminUserItem {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  plan: "free" | "pro";
  isEmailVerified: boolean;
  createdAt: string;
  _count?: { signatures: number };
}

export interface AdminUsersResponse {
  items: AdminUserItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function fetchAdminUsers(params: { search?: string; plan?: string; page?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.plan) qs.set("plan", params.plan);
  if (params.page) qs.set("page", String(params.page));
  return adminRequest<AdminUsersResponse>(`/users?${qs.toString()}`);
}

export function updateAdminUser(id: string, body: { plan?: "free" | "pro"; firstName?: string; lastName?: string }) {
  return adminRequest<AdminUserItem>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteAdminUser(id: string) {
  return adminRequest<{ deleted: boolean; id: string }>(`/users/${id}`, { method: "DELETE" });
}

export interface AdminBlogPost {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  category: string;
  tags: string[];
  featuredImage: string | null;
  thumbnail: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  authorName: string;
  status: "draft" | "published" | "scheduled";
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBlogsResponse {
  items: AdminBlogPost[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function fetchAdminBlogs(params: { search?: string; status?: string; page?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.search) qs.set("search", params.search);
  if (params.status) qs.set("status", params.status);
  if (params.page) qs.set("page", String(params.page));
  return adminRequest<AdminBlogsResponse>(`/blogs?${qs.toString()}`);
}

export function createAdminBlog(body: Partial<AdminBlogPost>) {
  return adminRequest<AdminBlogPost>("/blogs", { method: "POST", body: JSON.stringify(body) });
}

export function updateAdminBlog(id: string, body: Partial<AdminBlogPost>) {
  return adminRequest<AdminBlogPost>(`/blogs/${id}`, { method: "PATCH", body: JSON.stringify(body) });
}

export function deleteAdminBlog(id: string) {
  return adminRequest<{ deleted: boolean; id: string }>(`/blogs/${id}`, { method: "DELETE" });
}

export interface AdminSystemSetting {
  id: string;
  key: string;
  value: unknown;
  description: string | null;
  updatedBy: string | null;
  updatedAt: string;
}

export function fetchAdminSettings() {
  return adminRequest<AdminSystemSetting[]>("/settings");
}

export function upsertAdminSetting(key: string, body: { value: unknown; description?: string }) {
  return adminRequest<AdminSystemSetting>(`/settings/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// ─── Dashboard notifications (sent by Sig Signature admins) ─────────────────────

export interface MyNotification {
  id: string;
  title: string;
  message: string;
  link: string | null;
  linkLabel: string | null;
  tone: "info" | "success" | "warning" | "critical";
  createdAt: string;
  isRead: boolean;
}

export interface MyNotifications {
  items: MyNotification[];
  unreadCount: number;
}

/** Notifications for the signed-in user, newest first. */
export async function fetchMyNotifications(limit = 20): Promise<MyNotifications> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/notifications?limit=${limit}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(result?.message || `Failed to load notifications (HTTP ${response.status})`, response.status, result?.code);
  }
  return (result?.data ?? { items: [], unreadCount: 0 }) as MyNotifications;
}

/** Mark specific notifications (or all) as read. Returns the refreshed list. */
export async function markMyNotificationsRead(body: { ids?: string[]; all?: boolean }): Promise<MyNotifications> {
  const response = await apiFetch(`${API_BASE_URL}/api/v1/notifications/read`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(result?.message || `Failed to update notifications (HTTP ${response.status})`, response.status, result?.code);
  }
  return (result?.data ?? { items: [], unreadCount: 0 }) as MyNotifications;
}
