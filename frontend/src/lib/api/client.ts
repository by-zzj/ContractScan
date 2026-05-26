/**
 * Centralized API client for communicating with the Spring Boot backend.
 *
 * - Reads the access token from localStorage and attaches it as a Bearer header.
 * - On receiving a 401 response, attempts a silent token refresh using the
 *   refresh token stored in localStorage, then retries the original request.
 * - All methods unwrap the backend's ApiResponse envelope.
 */

// ---------------------------------------------------------------------------
// Types (mirrors the backend ApiResponse envelope)
// ---------------------------------------------------------------------------

interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface ValidationDetail {
  field: string;
  message: string;
  code: string;
}

interface ErrorBody {
  code: string;
  message: string;
  details?: ValidationDetail[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  error?: ErrorBody;
}

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

// ---------------------------------------------------------------------------
// ApiClient
// ---------------------------------------------------------------------------

class ApiClient {
  private baseUrl: string;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(baseUrl = "") {
    this.baseUrl = baseUrl;
  }

  // -- token management -----------------------------------------------------

  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  private getRefreshToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  /** Called by auth helpers to persist tokens after login / register / refresh. */
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);

    // Also set a non-httpOnly cookie so the Next.js middleware can read the
    // token for route-protection decisions.
    this.setCookie(ACCESS_TOKEN_KEY, accessToken, 1); // 1 day
    this.setCookie(REFRESH_TOKEN_KEY, refreshToken, 7); // 7 days
  }

  /** Called by auth helpers on logout. */
  clearTokens(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);

    this.deleteCookie(ACCESS_TOKEN_KEY);
    this.deleteCookie(REFRESH_TOKEN_KEY);
  }

  private setCookie(name: string, value: string, days: number): void {
    if (typeof document === "undefined") return;
    const expires = new Date(Date.now() + days * 86400000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  }

  private deleteCookie(name: string): void {
    if (typeof document === "undefined") return;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }

  // -- token refresh --------------------------------------------------------

  /**
   * Attempts to refresh the access token using the stored refresh token.
   * Deduplicates concurrent refresh attempts by returning the same promise.
   */
  private async refreshAccessToken(): Promise<boolean> {
    // If a refresh is already in-flight, reuse its promise.
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = this._doRefresh();
    const result = await this.refreshPromise;
    this.refreshPromise = null;
    return result;
  }

  private async _doRefresh(): Promise<boolean> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetch(`${this.baseUrl}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        this.clearTokens();
        return false;
      }

      const json: ApiResponse<{ accessToken: string; refreshToken: string }> =
        await res.json();

      if (json.success && json.data) {
        this.setTokens(json.data.accessToken, json.data.refreshToken);
        return true;
      }

      this.clearTokens();
      return false;
    } catch {
      this.clearTokens();
      return false;
    }
  }

  // -- request helpers ------------------------------------------------------

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string>,
  ): Promise<ApiResponse<T>> {
    const url = this.buildUrl(path, params);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const init: RequestInit = {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    };

    try {
      const res = await fetch(url, init);

      // If we got a 401 and we have a refresh token, try refreshing.
      if (res.status === 401 && this.getRefreshToken()) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Retry the original request with the new access token.
          const newToken = this.getToken();
          if (newToken) {
            headers["Authorization"] = `Bearer ${newToken}`;
          }
          const retryRes = await fetch(url, { ...init, headers });
          return (await retryRes.json()) as ApiResponse<T>;
        }

        // Refresh failed — redirect to login if we are in the browser.
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }

      return (await res.json()) as ApiResponse<T>;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Network request failed";
      return {
        success: false,
        data: null as T,
        error: { code: "NETWORK_ERROR", message },
      };
    }
  }

  private buildUrl(
    path: string,
    params?: Record<string, string>,
  ): string {
    const url = new URL(`${this.baseUrl}${path}`, window.location.origin);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.append(key, value);
      }
    }
    return url.toString();
  }

  // -- public methods -------------------------------------------------------

  async get<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<ApiResponse<T>> {
    return this.request<T>("GET", path, undefined, params);
  }

  async post<T>(
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    return this.request<T>("POST", path, body);
  }

  async put<T>(
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    return this.request<T>("PUT", path, body);
  }

  async patch<T>(
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    return this.request<T>("PATCH", path, body);
  }

  async del<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>("DELETE", path);
  }
}

// ---------------------------------------------------------------------------
// Singleton export
// ---------------------------------------------------------------------------

export const api = new ApiClient(
  process.env.NEXT_PUBLIC_API_URL || "",
);

// ---------------------------------------------------------------------------
// authFetch — drop-in replacement for fetch() that attaches the JWT token
// ---------------------------------------------------------------------------

let _refreshPromise: Promise<boolean> | null = null;

function getAccessTokenSync(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

function getRefreshTokenSync(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = getRefreshTokenSync();
  if (!refreshToken) return false;

  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    return false;
  }

  const json = await res.json();
  if (json.success && json.data) {
    localStorage.setItem(ACCESS_TOKEN_KEY, json.data.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, json.data.refreshToken);
    return true;
  }

  return false;
}

async function tryRefresh(): Promise<boolean> {
  if (_refreshPromise) return _refreshPromise;
  _refreshPromise = doRefresh();
  const result = await _refreshPromise;
  _refreshPromise = null;
  return result;
}

/**
 * A drop-in replacement for {@link fetch} that automatically attaches the JWT
 * Bearer token and attempts a transparent token refresh on 401 responses.
 *
 * Usage:
 * ```
 * import { authFetch } from "@/lib/api/client";
 * const res = await authFetch("/api/dashboard");
 * ```
 */
export async function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const token = getAccessTokenSync();

  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const augmentedInit: RequestInit = { ...init, headers };

  let res = await fetch(input, augmentedInit);

  if (res.status === 401 && getRefreshTokenSync()) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      const newToken = getAccessTokenSync();
      if (newToken) {
        headers.set("Authorization", `Bearer ${newToken}`);
      }
      res = await fetch(input, { ...augmentedInit, headers });
    } else {
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  }

  return res;
}
