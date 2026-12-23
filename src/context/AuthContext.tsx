"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  apiClient,
  clearStoredTokens,
  getStoredAccessToken,
  REFRESH_STORAGE_KEY,
  storeTokens,
  USER_STORAGE_KEY,
} from "@/lib/api";
import type { AuthTokenResponse, UserProfile } from "@/types/api";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isMutemet: boolean;
  isStaff: boolean;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; message: string }>;
  refreshUser: () => Promise<UserProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function hasStaffRole(roles?: string[]): boolean {
  if (!roles) return false;
  return roles.some((r) => {
    const lower = r.toLowerCase();
    return lower === "admin" || lower === "mutemet";
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<UserProfile | null> => {
    if (!getStoredAccessToken()) {
      setUser(null);
      return null;
    }
    const res = await apiClient.get<UserProfile>("/api/v1/auth/me");
    if (res.ok && res.data) {
      if (!hasStaffRole(res.data.roles)) {
        clearStoredTokens();
        setUser(null);
        return null;
      }
      setUser(res.data);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data));
      }
      return res.data;
    }
    if (res.status === 401 || res.status === 403) {
      clearStoredTokens();
      setUser(null);
    }
    return null;
  }, []);

  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      try {
        const cached = window.localStorage.getItem(USER_STORAGE_KEY);
        const token = getStoredAccessToken();
        if (cached && token && mounted) {
          const parsed = JSON.parse(cached) as UserProfile;
          if (hasStaffRole(parsed.roles)) {
            setUser(parsed);
          } else {
            clearStoredTokens();
          }
        }
        if (token) {
          await refreshUser();
        }
      } catch {
        clearStoredTokens();
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void hydrate();
    return () => {
      mounted = false;
    };
  }, [refreshUser]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await apiClient.post<AuthTokenResponse>(
      "/api/v1/auth/login",
      {
        phoneNumber: identifier.trim(),
        password,
        deviceInfo: "tayin-admin",
      },
      false
    );

    if (!res.ok || !res.data) {
      return { ok: false, message: res.message || "Giriş başarısız." };
    }

    if (!hasStaffRole(res.data.user.roles)) {
      return {
        ok: false,
        message: "Bu panele yalnızca Admin veya Mutemet yetkisine sahip hesaplar giriş yapabilir.",
      };
    }

    storeTokens(res.data);
    setUser(res.data.user);
    return { ok: true, message: "Giriş başarılı." };
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = window.localStorage.getItem(REFRESH_STORAGE_KEY);
      if (refreshToken) {
        await apiClient.post("/api/v1/auth/logout", { refreshToken });
      }
    } finally {
      clearStoredTokens();
      setUser(null);
    }
  }, []);

  const roles = user?.roles ?? [];
  const isAdmin = roles.some((r) => r.toLowerCase() === "admin");
  const isMutemet = roles.some((r) => r.toLowerCase() === "mutemet");
  const isStaff = isAdmin || isMutemet;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user && isStaff),
        isAdmin,
        isMutemet,
        isStaff,
        login,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
