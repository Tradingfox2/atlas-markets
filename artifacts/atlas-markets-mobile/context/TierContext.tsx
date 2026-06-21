import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getSupabaseClient, supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "./AuthContext";

export type Tier = 1 | 2 | 3;

interface TierContextType {
  tier: Tier;
}

const TierContext = createContext<TierContextType>({ tier: 1 });

export function TierProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const [tier, setTier] = useState<Tier>(1);

  const refreshTier = useCallback(async () => {
    if (!supabaseConfigured || !session?.user) { setTier(1); return; }
    const client = getSupabaseClient();
    if (!client) { setTier(1); return; }
    const result = await client.from("profiles").select("tier").eq("id", session.user.id).single();
    const row = result.data as { tier?: number } | null;
    const t = row?.tier;
    if (t === 1 || t === 2 || t === 3) setTier(t);
    else setTier(1);
  }, [session]);

  useEffect(() => { refreshTier(); }, [refreshTier]);

  return (
    <TierContext.Provider value={{ tier }}>
      {children}
    </TierContext.Provider>
  );
}

export function useTier() {
  return useContext(TierContext);
}
