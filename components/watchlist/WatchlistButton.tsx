"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Add/remove a ticker from the signed-in user's Supabase watchlist. */
export default function WatchlistButton({ ticker }: { ticker: string }) {
  const router = useRouter();
  const [inList, setInList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    fetch("/api/watchlist")
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        if (active) setInList(Array.isArray(d.tickers) && d.tickers.includes(ticker));
      })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [ticker]);

  async function toggle() {
    setBusy(true);
    setError(false);
    try {
      const res = inList
        ? await fetch(`/api/watchlist?ticker=${encodeURIComponent(ticker)}`, { method: "DELETE" })
        : await fetch("/api/watchlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ticker }),
          });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) { setError(true); return; }
      setInList(!inList);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <button
        onClick={toggle}
        style={{
          padding: "3px 10px",
          borderRadius: 999,
          fontSize: 11,
          fontWeight: 600,
          cursor: "pointer",
          border: "1px solid rgba(240,106,106,.3)",
          background: "rgba(240,106,106,.1)",
          color: "var(--red)",
        }}
      >
        ⟳ Retry
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      disabled={busy}
      style={{
        padding: "3px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        cursor: busy ? "not-allowed" : "pointer",
        border: "1px solid var(--line)",
        background: inList ? "rgba(45,212,191,.15)" : "var(--panel2)",
        color: inList ? "var(--teal)" : "var(--txt)",
      }}
    >
      {inList ? "✓ In watchlist" : "+ Watchlist"}
    </button>
  );
}
