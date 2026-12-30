import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

type AuthState = {
  session: Session | null;
  loading: boolean;
  recovering: boolean;
  endRecovery: () => void;
};
const AuthContext = createContext<AuthState>({
  session: null,
  loading: true,
  recovering: false,
  endRecovery: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      // Jangan sisakan data pribadi di memori setelah keluar.
      if (event === "SIGNED_OUT") client.clear();
      setSession(next);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  const value = useMemo(
    () => ({ session, loading, recovering, endRecovery: () => setRecovering(false) }),
    [session, loading, recovering],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export const useAuth = () => useContext(AuthContext);
