import type { ApiResponse, AuthTokenResponse } from "@/types/api";

export const PUBLIC_API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "https://api.tayinsepeti.com";

export const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://tayinsepeti.com";

export const PUBLIC_HANGFIRE_URL =
  process.env.NEXT_PUBLIC_HANGFIRE_URL?.replace(/\/$/, "") || "https://hangfire.tayinsepeti.com";

export const TOKEN_STORAGE_KEY = "ts_admin_access_token";
export const REFRESH_STORAGE_KEY = "ts_admin_refresh_token";
export const USER_STORAGE_KEY = "ts_admin_user_cache";

export interface ClientApiResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  message: string;
  errors?: string[] | null;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const refreshToken = window.localStorage.getItem(REFRESH_STORAGE_KEY);
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${PUBLIC_API_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken, deviceInfo: "tayin-admin" }),
        });
        if (!res.ok) {
          clearStoredTokens();
          return null;
        }
        const json = (await res.json()) as ApiResponse<AuthTokenResponse>;
        if (!json.success || !json.data) {
          clearStoredTokens();
          return null;
        }
        storeTokens(json.data);
        return json.data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export function storeTokens(auth: AuthTokenResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, auth.accessToken);
  window.localStorage.setItem(REFRESH_STORAGE_KEY, auth.refreshToken);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(REFRESH_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  options?: { auth?: boolean; retryOn401?: boolean }
): Promise<ClientApiResult<T>> {
  const useAuth = options?.auth !== false;
  const retryOn401 = options?.retryOn401 !== false;
  const url = `${PUBLIC_API_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (useAuth) {
    const token = getStoredAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
    });

    if (res.status === 401 && useAuth && retryOn401) {
      const newToken = await tryRefreshToken();
      if (newToken) {
        return request<T>(method, path, body, { auth: true, retryOn401: false });
      }
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return {
        ok: res.ok,
        status: res.status,
        data: null,
        message: res.ok ? "İşlem başarılı." : "Sunucudan beklenmeyen yanıt alındı.",
      };
    }

    const json = (await res.json()) as ApiResponse<T> & {
      title?: string;
      detail?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        message: json.message || json.detail || json.title || "İşlem gerçekleştirilemedi.",
        errors: json.errors ?? null,
      };
    }

    if ("success" in json) {
      return {
        ok: json.success,
        status: res.status,
        data: json.data ?? null,
        message: json.message || "İşlem başarılı.",
        errors: json.errors ?? null,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: json as unknown as T,
      message: "İşlem başarılı.",
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      message: "API sunucusuna bağlanılamadı.",
    };
  }
}

export const apiClient = {
  get: <T>(path: string, auth = true) => request<T>("GET", path, undefined, { auth }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    request<T>("POST", path, body, { auth }),
  upload: <T>(path: string, formData: FormData, auth = true) =>
    request<T>("POST", path, formData, { auth }),
  put: <T>(path: string, body?: unknown, auth = true) =>
    request<T>("PUT", path, body, { auth }),
  del: <T>(path: string, body?: unknown, auth = true) =>
    request<T>("DELETE", path, body, { auth }),
};
