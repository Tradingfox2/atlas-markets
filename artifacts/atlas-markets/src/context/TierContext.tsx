import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  createSupabaseBrowserClient,
  supabaseBrowserConfigured,
} from "@/lib/supabase/client";

export type Tier = 1 | 2 | 3;

const TierContext = createContext<{
  tier: Tier;
  setTier: (t: Tier) => void;
  refreshTier: () => void;
}>({ tier: 1, setTier: () => {}, refreshTier: () => {} });

export function TierProvider({ children }: { children: React.ReactNode }) {
  const [tier, setTier] = useState<Tier>(1);

  const refreshTier = useCallback(async () => {
    if (!supabaseBrowserConfigured) return;
    const supabase = createSupabaseBrowserClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setTier(1); return; }
    const { data } = await supabase
      .from("profiles")
      .select("tier")
      .eq("id", user.id)
      .single();
    const t = data?.tier;
    if (t === 1 || t === 2 || t === 3) setTier(t);
    else setTier(1);
  }, []);

  useEffect(() => {
    refreshTier();

    if (!supabaseBrowserConfigured) return;
    const supabase = createSupabaseBrowserClient();
    const { data: sub } = supabase.auth.onAuthStateChange((_event: unknown, session: { user?: { email?: string } } | null) => {
      if (!session) setTier(1);
      else refreshTier();
    });
    return () => { sub.subscription.unsubscribe(); };
  }, [refreshTier]);

  return (
    <TierContext.Provider value={{ tier, setTier, refreshTier }}>
      {children}
    </TierContext.Provider>
  );
}

export function useTier() {
  return useContext(TierContext);
}
