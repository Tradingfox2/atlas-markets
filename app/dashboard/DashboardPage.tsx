"use client";

import Link from "next/link";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import TickerAvatar from "@/components/ui/TickerAvatar";
import { useTier } from "@/context/TierContext";
import type { DashboardData } from "@/lib/fmp/dashboard";
import type { Quote } from "@/lib/fmp/client";

const card = (style?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)",
  border: "1px solid var(--line)",
  borderRadius: "var(--radius)",
  padding: 18,
  ...style,
});

const sectionHeader: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 14,
  color: "var(--muted)",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
};

const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  padding: "10px 4px",
  borderBottom: "1px solid var(--line)",
  borderRadius: 8,
  transition: "background 0.1s",
  cursor: "pointer",
};

const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (q: Quote) => (q.price >= 1000 ? q.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : q.price.toFixed(2));

export default function DashboardPage({ data }: { data: DashboardData }) {
  const { tier } = useTier();

  if (!data.configured) {
    return (
      <>
        <Topbar title="Dashboard" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to <code>.env.local</code> and restart the dev server to
              load real market data.
            </p>
          </div>
        </main>
      </>
    );
  }

  const up = data.active.filter((q) => q.changePct > 0).length;
  const leader = [...data.active].sort((a, b) => b.changePct - a.changePct)[0];
  const vix = data.indices.find((i) => i.symbol.includes("VIX"));
  const sp = data.indices.find((i) => i.symbol.includes("GSPC"));
  const nasdaq = data.indices.find((i) => i.symbol.includes("IXIC"));

  return (
    <>
      <Topbar title="Dashboard" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        {/* Market indices */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
          {data.indices.length === 0 && (
            <div style={{ fontSize: 13, color: "var(--muted)" }}>Index data unavailable right now.</div>
          )}
          {data.indices.map((idx) => (
            <div key={idx.symbol} style={{ flex: "1 1 150px", ...card() }}>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>{idx.name}</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{priceStr(idx)}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: idx.changePct >= 0 ? "var(--teal2)" : "var(--red)", marginTop: 3 }}>
                {pctStr(idx.changePct)}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          {/* Top gainers */}
          <div style={card()}>
            <div style={sectionHeader}>Top Gainers</div>
            {data.hot.length === 0 && <div style={{ fontSize: 13, color: "var(--muted)" }}>Unavailable.</div>}
            {data.hot.map((a) => (
              <Link key={a.symbol} href={`/asset?ticker=${a.symbol}`} style={{ ...row, textDecoration: "none", color: "inherit" }}>
                <TickerAvatar ticker={a.symbol} iconColor="var(--teal)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.symbol}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>${priceStr(a)}</div>
                </div>
                <Pill color={a.changePct >= 0 ? "teal" : "red"}>{pctStr(a.changePct)}</Pill>
              </Link>
            ))}
          </div>

          {/* Watchlist / market movers */}
          <div style={card()}>
            <div style={sectionHeader}>{data.watchlistSource === "user" ? "My Watchlist" : "Most Active"}</div>
            {data.watchlist.map((a) => (
              <Link key={a.symbol} href={`/asset?ticker=${a.symbol}`} style={{ ...row, textDecoration: "none", color: "inherit" }}>
                <TickerAvatar ticker={a.symbol} iconColor="var(--blue)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.symbol}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>${priceStr(a)}</div>
                </div>
                <Pill color={a.changePct >= 0 ? "teal" : "red"}>{pctStr(a.changePct)}</Pill>
              </Link>
            ))}
          </div>
        </div>

        {tier >= 2 && leader && (
          <div style={{ ...card({ marginTop: 18 }), borderLeft: "3px solid var(--teal)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--teal)", marginBottom: 6 }}>INFORM INSIGHT</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Breadth among the {data.active.length} most-active names: {up} advancing,{" "}
              {data.active.length - up} declining. Leading mover: {leader.symbol} {pctStr(leader.changePct)}.
            </p>
          </div>
        )}

        {tier >= 3 && (sp || vix) && (
          <div style={{ ...card({ marginTop: 12 }), borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--purple)", marginBottom: 6 }}>PRO SIGNAL</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              {sp && <>S&amp;P 500 {pctStr(sp.changePct)} today. </>}
              {nasdaq && <>Nasdaq {pctStr(nasdaq.changePct)}. </>}
              {vix && <>VIX at {vix.price.toFixed(1)} ({pctStr(vix.changePct)}) — {vix.price < 15 ? "low volatility / complacency" : vix.price > 25 ? "elevated fear" : "moderate volatility"}.</>}
            </p>
          </div>
        )}
      </main>
    </>
  );
}
