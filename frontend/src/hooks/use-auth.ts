"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface AuthUser {
  email: string;
  initials: string;
  displayName: string;
}

export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) {
        const email = data.user.email;
        const name = data.user.user_metadata?.full_name || email.split("@")[0];
        const initials = name.slice(0, 1).toUpperCase();
        setUser({ email, initials, displayName: name });
      }
      setLoading(false);
    });
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return { user, loading, signOut };
}
