"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient, supabaseBrowserConfigured } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!supabaseBrowserConfigured) {
      setError("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_* to .env.local.");
      return;
    }
    setBusy(true);
    const supabase = createSupabaseBrowserClient();
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${location.origin}/auth/confirm` },
        });
        if (error) throw error;
        if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setNotice("Check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  const field: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    background: "var(--panel2)",
    border: "1px solid var(--line)",
    borderRadius: 8,
    color: "var(--txt)",
    fontSize: 14,
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 380,
          background: "var(--panel)",
          border: "1px solid var(--line)",
          borderRadius: "var(--radius)",
          padding: 28,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Atlas Markets</div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 22 }}>
          {mode === "signin" ? "Sign in to your account" : "Create your account"}
        </div>

        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={field}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            style={field}
          />

          {error && <div style={{ fontSize: 12, color: "var(--red)" }}>{error}</div>}
          {notice && <div style={{ fontSize: 12, color: "var(--teal)" }}>{notice}</div>}

          <button
            type="submit"
            disabled={busy}
            style={{
              padding: "10px 12px",
              background: busy ? "var(--panel2)" : "var(--teal)",
              color: busy ? "var(--muted)" : "var(--bg)",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <button
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
            setNotice(null);
          }}
          style={{
            marginTop: 16,
            background: "none",
            border: "none",
            color: "var(--blue)",
            fontSize: 13,
            cursor: "pointer",
            padding: 0,
          }}
        >
          {mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
        </button>

        <div style={{ marginTop: 20, fontSize: 11, color: "var(--muted)", lineHeight: 1.5 }}>
          Educational platform. For informational purposes only — not investment advice.
        </div>
      </div>
    </main>
  );
}
