"use client";

import { useRouter } from "next/navigation";
import { useAuth as useAuthContext, type AuthUser } from "@/lib/auth-context";

// ---------------------------------------------------------------------------
// Backward-compatible adapter
//
// The project's auth system is migrating from Supabase to a JWT-based backend.
// This hook wraps the new AuthContext, maintaining the original { user, loading,
// signOut } return shape so that existing page components (dashboard layout,
// header, etc.) continue to work without modification.
//
// New code should prefer importing `useAuth` directly from
// `@/lib/auth-context`, which provides the richer { user, isLoading,
// isAuthenticated, login, register, logout } API.
// ---------------------------------------------------------------------------

interface CompatUser {
  email: string;
  initials: string;
  displayName: string;
}

function deriveCompatUser(user: AuthUser | null): CompatUser | null {
  if (!user) return null;

  const displayName = user.fullName || user.email.split("@")[0];
  const initials = displayName.slice(0, 1).toUpperCase();

  return {
    email: user.email,
    initials,
    displayName,
  };
}

export function useAuth() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuthContext();

  const signOut = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  return {
    user: deriveCompatUser(user),
    loading: isLoading,
    signOut,
  };
}

export type { AuthUser };
