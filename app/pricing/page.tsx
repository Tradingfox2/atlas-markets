"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const plans = [
  {
    tier: 2,
    name: "Plus — Inform",
    price: "€10",
    accent: "var(--teal)",
    features: [
      "All 5 fundamental pillars",
      "6-factor quant scoring",
      "Earnings calendar + peer comparison",
      "100 AI analyses / day",
    ],
  },
  {
    tier: 3,
    name: "Pro",
    price: "€30",
    accent: "var(--purple)",
    features: [
      "Everything in Plus",
      "Full DCF + factor screens",
      "Portfolio-level analytics",
      "1,000 AI analyses / day",
    ],
  },
];

export default function PricingPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upgrade(tier: number) {
    setBusy(tier);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main style={{ minHeight: "100vh", padding: "48px 24px", maxWidth: 760, margin: "0 auto" }}>
      <Link href="/" style={{ fontSize: 13, color: "var(--blue)", textDecoration: "none" }}>
        ← Back
      </Link>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: "16px 0 6px" }}>Upgrade your plan</h1>
      <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>
        Cancel anytime. Prices in EUR, billed monthly.
      </p>
      {error && <p style={{ fontSize: 13, color: "var(--red)" }}>{error}</p>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 18 }}>
        {plans.map((p) => (
          <div
            key={p.tier}
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderLeft: `3px solid ${p.accent}`,
              borderRadius: "var(--radius)",
              padding: 22,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</div>
            <div style={{ fontSize: 28, fontWeight: 800, margin: "8px 0 14px" }}>
              {p.price}
              <span style={{ fontSize: 13, fontWeight: 400, color: "var(--muted)" }}> / mo</span>
            </div>
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 18px", flex: 1 }}>
              {p.features.map((f) => (
                <li key={f} style={{ fontSize: 13, color: "var(--muted)", padding: "5px 0" }}>
                  ✓ {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => upgrade(p.tier)}
              disabled={busy !== null}
              style={{
                padding: "10px 12px",
                background: busy === p.tier ? "var(--panel2)" : p.accent,
                color: busy === p.tier ? "var(--muted)" : "var(--bg)",
                border: "none",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 600,
                cursor: busy !== null ? "not-allowed" : "pointer",
              }}
            >
              {busy === p.tier ? "Redirecting…" : `Choose ${p.name.split(" ")[0]}`}
            </button>
          </div>
        ))}
      </div>

      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 20, lineHeight: 1.5 }}>
        Educational platform. For informational purposes only — not investment advice. Payments are
        processed securely by Stripe; Atlas Markets never sees your card details.
      </p>
    </main>
  );
}
