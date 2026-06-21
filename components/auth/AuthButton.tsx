"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  createSupabaseBrowserClient,
  supabaseBrowserConfigured,
} from "@/lib/supabase/client";
import { useTier } from "@/context/TierContext";

export default function AuthButton() {
  const router = useRouter();
  const { tier } = useTier();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!supabaseBrowserConfigured) {
      setReady(true);
      return;
    }
    const supabase = createSupabaseBrowserClient();
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setEmail(data.user?.email ?? null);
        setReady(true);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!ready || !supabaseBrowserConfigured) return null;

  const pill: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid var(--line)",
    background: "var(--panel2)",
    color: "var(--txt)",
    cursor: "pointer",
    textDecoration: "none",
  };

  if (!email) {
    return (
      <Link href="/login" style={pill}>
        Sign in
      </Link>
    );
  }

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setEmail(null);
    router.refresh();
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {tier < 3 && (
        <Link href="/pricing" style={{ ...pill, background: "var(--teal)", color: "var(--bg)", border: "none" }}>
          Upgrade
        </Link>
      )}
      <span style={{ fontSize: 12, color: "var(--muted)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {email}
      </span>
      <button onClick={signOut} style={pill}>
        Sign out
      </button>
    </div>
  );
}
