"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTier, type Tier } from "@/context/TierContext";
import AuthButton from "@/components/auth/AuthButton";

const tiers: { id: Tier; label: string }[] = [
  { id: 1, label: "Explore" },
  { id: 2, label: "Inform" },
  { id: 3, label: "Pro" },
];

export default function Topbar({ title }: { title: string }) {
  const { tier, setTier } = useTier();
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSearch(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || !query.trim()) return;
    router.push(`/asset?ticker=${encodeURIComponent(query.trim().toUpperCase())}`);
    setQuery("");
  }

  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "13px 26px",
        borderBottom: "1px solid var(--line)",
        position: "sticky",
        top: 0,
        background: "rgba(12,17,24,.88)",
        backdropFilter: "blur(8px)",
        zIndex: 5,
        flexWrap: "wrap",
      }}
    >
      <span style={{ fontSize: 15, fontWeight: 600, flex: "1 1 auto", color: "var(--txt)", minWidth: 80 }}>
        {title}
      </span>

      {/* Search */}
      <div
        style={{
          background: "var(--panel2)",
          border: "1px solid var(--line)",
          borderRadius: 8,
          padding: "6px 12px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          flex: "0 1 220px",
          minWidth: 140,
        }}
      >
        <span style={{ color: "var(--muted)", fontSize: 13 }}>⌕</span>
        <input
          placeholder="Ticker — press Enter"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearch}
          style={{
            background: "none",
            border: "none",
            color: "var(--txt)",
            fontSize: 13,
            width: "100%",
          }}
        />
      </div>

      {/* Tier switcher */}
      <div
        style={{
          display: "flex",
          background: "var(--panel2)",
          border: "1px solid var(--line)",
          borderRadius: 8,
          padding: 3,
          gap: 2,
        }}
      >
        {tiers.map((t) => (
          <button
            key={t.id}
            onClick={() => setTier(t.id)}
            style={{
              padding: "5px 12px",
              borderRadius: 6,
              border: "none",
              cursor: "pointer",
              fontSize: 12,
              fontWeight: tier === t.id ? 600 : 400,
              color: tier === t.id ? "var(--bg)" : "var(--muted)",
              background:
                tier === t.id ? "var(--teal)" : "transparent",
              transition: "all 0.15s",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AuthButton />
    </header>
  );
}
