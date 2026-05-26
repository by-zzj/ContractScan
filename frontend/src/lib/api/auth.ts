/**
 * Auth helper functions for the JWT-based authentication flow.
 *
 * Every function delegates to the centralized {@link api} client, which
 * handles token attachment, automatic refresh on 401, and the ApiResponse
 * envelope.
 */

import { api, type ApiResponse } from "./client";

// ---------------------------------------------------------------------------
// Response types (mirrors backend DTOs)
// ---------------------------------------------------------------------------

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
}

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

// ---------------------------------------------------------------------------
// login
// ---------------------------------------------------------------------------

interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Authenticates the user and persists tokens in localStorage and cookies.
 */
export async function login(
  email: string,
  password: string,
): Promise<ApiResponse<AuthTokens>> {
  const res = await api.post<AuthTokens>("/api/auth/login", {
    email,
    password,
  } as LoginRequest);

  if (res.success && res.data) {
    api.setTokens(res.data.accessToken, res.data.refreshToken);
  }

  return res;
}

// ---------------------------------------------------------------------------
// register
// ---------------------------------------------------------------------------

interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
}

/**
 * Registers a new user and persists tokens in localStorage and cookies.
 */
export async function register(
  email: string,
  password: string,
  fullName: string,
  language = "zh",
): Promise<ApiResponse<AuthTokens>> {
  const res = await api.post<AuthTokens>("/api/auth/register", {
    email,
    password,
    fullName,
    language,
  } as RegisterRequest);

  if (res.success && res.data) {
    api.setTokens(res.data.accessToken, res.data.refreshToken);
  }

  return res;
}

// ---------------------------------------------------------------------------
// logout
// ---------------------------------------------------------------------------

/**
 * Calls the logout endpoint, clears all locally stored tokens, and redirects
 * to the login page.
 */
export async function logout(redirect = true): Promise<void> {
  try {
    await api.post("/api/auth/logout");
  } catch {
    // Best-effort — clear tokens locally even if the server call fails.
  } finally {
    api.clearTokens();
    if (redirect && typeof window !== "undefined") {
      window.location.href = "/login";
    }
  }
}

// ---------------------------------------------------------------------------
// refreshToken
// ---------------------------------------------------------------------------

/**
 * Manually refreshes the access / refresh token pair.
 * Most callers do not need this — the ApiClient handles 401-triggered
 * refresh automatically.
 */
export async function refreshToken(): Promise<ApiResponse<RefreshResponse>> {
  const refreshToken = typeof window !== "undefined"
    ? localStorage.getItem("refresh_token")
    : null;
  const res = await api.post<RefreshResponse>("/api/auth/refresh", {
    refreshToken,
  });
  return res;
}

// ---------------------------------------------------------------------------
// getCurrentUser
// ---------------------------------------------------------------------------

/**
 * Fetches the currently authenticated user's profile.
 */
export async function getCurrentUser(): Promise<ApiResponse<UserInfo>> {
  return api.get<UserInfo>("/api/auth/me");
}

// ---------------------------------------------------------------------------
// isAuthenticated
// ---------------------------------------------------------------------------

/**
 * Returns true when an access token is present in localStorage.
 * Note: this does **not** validate the token — use getCurrentUser() for
 * server-side validation.
 */
export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("access_token") !== null;
}

// ---------------------------------------------------------------------------
// Re-export
// ---------------------------------------------------------------------------

export type { AuthTokens, UserInfo, RefreshResponse, LoginRequest, RegisterRequest };
