"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getCurrentUser,
} from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import type { UserInfo } from "@/lib/api/auth";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthState | undefined>(undefined);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // On mount, check if we have a stored token and validate it
  useEffect(() => {
    let cancelled = false;

    async function checkSession() {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("access_token")
          : null;

      if (!token) {
        if (!cancelled) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      const result = await getCurrentUser();

      if (!cancelled) {
        if (result.success && result.data) {
          const me: UserInfo = result.data;
          setUser({
            id: me.id,
            email: me.email,
            fullName: me.fullName,
          });
        } else {
          api.clearTokens();
          setUser(null);
        }
        setIsLoading(false);
      }
    }

    checkSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiLogin(email, password);

    if (!result.success) {
      throw new Error(result.error?.message ?? "登录失败");
    }

    // Fetch the user profile after storing tokens
    const meResult = await getCurrentUser();
    if (meResult.success && meResult.data) {
      const me: UserInfo = meResult.data;
      setUser({
        id: me.id,
        email: me.email,
        fullName: me.fullName,
      });
    }
  }, []);

  const register = useCallback(
    async (email: string, password: string, fullName: string) => {
      const result = await apiRegister(email, password, fullName);

      if (!result.success) {
        throw new Error(result.error?.message ?? "注册失败");
      }

      const meResult = await getCurrentUser();
      if (meResult.success && meResult.data) {
        const me: UserInfo = meResult.data;
        setUser({
          id: me.id,
          email: me.email,
          fullName: me.fullName,
        });
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    await apiLogout(false); // Don't redirect — let the caller handle navigation
    setUser(null);
  }, []);

  // -------------------------------------------------------------------------
  // Memoized value
  // -------------------------------------------------------------------------

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAuth(): AuthState {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }

  return context;
}
