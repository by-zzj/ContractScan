"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Once the auth context finishes loading, decide what to do
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push("/login");
      }
      queueMicrotask(() => setIsChecking(false));
    }
  }, [isLoading, isAuthenticated, router]);

  // Show spinner while the auth context is loading OR we are still deciding
  if (isLoading || isChecking) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // Not authenticated — render nothing while redirecting
  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
