"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";

export interface ScreenerRow {
  ticker: string;
  name: string;
  price: number;
  changePct: number;
  composite: number;
  label: string;
  pe: number | null;
  netMargin: number | null;
}

const card = (s?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)",
  border: "1px solid var(--line)",
  borderRadius: "var(--radius)",
  padding: 18,
  ...s,
});
const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 700,
  color: "var(--muted)",
  textTransform: "uppercase",
  letterSpacing: "0.8px",
  marginBottom: 14,
};
const fieldLabel: React.CSSProperties = {
  fontSize: 11,
  color: "var(--muted)",
  display: "block",
  marginBottom: 6,
};
const input: React.CSSProperties = {
  width: "100%",
  background: "var(--panel2)",
  border: "1px solid var(--line)",
  borderRadius: 8,
  color: "var(--txt)",
  fontSize: 13,
  padding: "7px 10px",
};

function compositeColor(s: number): string {
  if (s >= 70) return "var(--teal)";
  if (s >= 50) return "var(--blue)";
  if (s >= 35) return "var(--amber)";
  return "var(--red)";
}
function changeColor(p: number): string {
  if (p > 0) return "var(--teal)";
  if (p < 0) return "var(--red)";
  return "var(--muted)";
}

type SortKey = "composite" | "changePct" | "pe" | "netMargin" | "price";

export default function ScreenerPage({ rows, configured }: { rows: ScreenerRow[]; configured: boolean }) {
  const { tier } = useTier();

  // Filter state — all read from real row fields.
  const [minScore, setMinScore] = useState(0);
  const [maxPE, setMaxPE] = useState<string>("");
  const [minMargin, setMinMargin] = useState<string>(""); // percent, e.g. 10
  const [minChange, setMinChange] = useState<string>(""); // percent
  const [sortKey, setSortKey] = useState<SortKey>("composite");
  const [sortDesc, setSortDesc] = useState(true);

  const filtered = useMemo(() => {
    const maxPEn = maxPE.trim() === "" ? null : Number(maxPE);
    const minMarginN = minMargin.trim() === "" ? null : Number(minMargin) / 100;
    const minChangeN = minChange.trim() === "" ? null : Number(minChange);

    const out = rows.filter((r) => {
      if (r.composite < minScore) return false;
      if (maxPEn != null && Number.isFinite(maxPEn)) {
        // A non-positive / missing P/E can't satisfy a "max P/E" value filter.
        if (r.pe == null || r.pe <= 0 || r.pe > maxPEn) return false;
      }
      if (minMarginN != null && Number.isFinite(minMarginN)) {
        if (r.netMargin == null || r.netMargin < minMarginN) return false;
      }
      if (minChangeN != null && Number.isFinite(minChangeN)) {
        if (r.changePct < minChangeN) return false;
      }
      return true;
    });

    const dir = sortDesc ? -1 : 1;
    out.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const an = av == null ? -Infinity : av;
      const bn = bv == null ? -Infinity : bv;
      if (an === bn) return a.ticker.localeCompare(b.ticker);
      return an < bn ? -dir : dir;
    });
    return out;
  }, [rows, minScore, maxPE, minMargin, minChange, sortKey, sortDesc]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setSortDesc((d) => !d);
    else {
      setSortKey(key);
      setSortDesc(true);
    }
  }
  function resetFilters() {
    setMinScore(0);
    setMaxPE("");
    setMinMargin("");
    setMinChange("");
  }

  // Tier gate (display only) — Inform+ (tier >= 2).
  if (tier < 2) {
    return (
      <>
        <Topbar title="Screener" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12, minHeight: 300 }}>
            <div style={{ fontSize: 34 }}>🔒</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Screener is an Inform feature</div>
            <div style={{ fontSize: 13, color: "var(--muted)", maxWidth: 440, lineHeight: 1.6 }}>
              Filter a live candidate universe by Atlas&rsquo;s composite fundamental score, valuation,
              profitability, and day move &mdash; all computed from real FMP fundamentals.
            </div>
            <Link href="/pricing" style={{ marginTop: 6, padding: "9px 18px", background: "var(--teal)", color: "var(--bg)", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
              Upgrade
            </Link>
          </div>
        </main>
      </>
    );
  }

  const th: React.CSSProperties = { padding: "8px 10px", color: "var(--muted)", fontWeight: 500, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px" };
  const sortableTh = (key: SortKey, label: string, align: "left" | "right" = "right"): React.ReactNode => (
    <th
      style={{ ...th, textAlign: align, cursor: "pointer", userSelect: "none", color: sortKey === key ? "var(--txt)" : "var(--muted)" }}
      onClick={() => toggleSort(key)}
    >
      {label}
      {sortKey === key ? (sortDesc ? " ↓" : " ↑") : ""}
    </th>
  );

  return (
    <>
      <Topbar title="Screener" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <Pill color="teal">Screener</Pill>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            Candidate universe: market movers (gainers + most active), scored on live FMP fundamentals.
          </span>
        </div>

        {!configured ? (
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Screener unavailable</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to <code>.env.local</code> to build the candidate universe and compute live fundamental scores.
            </p>
          </div>
        ) : rows.length === 0 ? (
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>No candidates scored</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              The market-movers universe returned no symbols with computable fundamentals right now. Try again shortly.
            </p>
          </div>
        ) : (
          <>
            {/* Filters */}
            <div style={{ ...card(), marginBottom: 18 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div style={{ ...sectionTitle, marginBottom: 0 }}>Filters</div>
                <button
                  onClick={resetFilters}
                  style={{ background: "transparent", border: "1px solid var(--line)", color: "var(--muted)", borderRadius: 8, fontSize: 12, padding: "5px 12px", cursor: "pointer" }}
                >
                  Reset
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
                <div>
                  <label style={fieldLabel}>
                    Min composite score: <strong style={{ color: "var(--txt)" }}>{minScore}</strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={minScore}
                    onChange={(e) => setMinScore(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "var(--teal)" }}
                  />
                </div>
                <div>
                  <label style={fieldLabel} htmlFor="maxPE">Max P/E</label>
                  <input id="maxPE" style={input} type="number" inputMode="decimal" placeholder="any" value={maxPE} onChange={(e) => setMaxPE(e.target.value)} />
                </div>
                <div>
                  <label style={fieldLabel} htmlFor="minMargin">Min net margin (%)</label>
                  <input id="minMargin" style={input} type="number" inputMode="decimal" placeholder="any" value={minMargin} onChange={(e) => setMinMargin(e.target.value)} />
                </div>
                <div>
                  <label style={fieldLabel} htmlFor="minChange">Min day change (%)</label>
                  <input id="minChange" style={input} type="number" inputMode="decimal" placeholder="any" value={minChange} onChange={(e) => setMinChange(e.target.value)} />
                </div>
              </div>
            </div>

            {/* Result count */}
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>
              Showing <strong style={{ color: "var(--txt)" }}>{filtered.length}</strong> of {rows.length} scored {rows.length === 1 ? "asset" : "assets"}.
            </div>

            {/* Results table */}
            <div style={card({ padding: 0, overflow: "hidden" })}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <th style={{ ...th, textAlign: "left" }}>Ticker</th>
                      {sortableTh("price", "Price")}
                      {sortableTh("changePct", "Day %")}
                      {sortableTh("composite", "Score")}
                      {sortableTh("pe", "P/E")}
                      {sortableTh("netMargin", "Net margin")}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: "28px 10px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                          No assets match these filters. Loosen the criteria above.
                        </td>
                      </tr>
                    ) : (
                      filtered.map((r) => (
                        <tr key={r.ticker} style={{ borderBottom: "1px solid var(--line)", cursor: "pointer", transition: "background 0.1s" }}>
                          <td style={{ padding: "9px 10px" }}>
                            <Link href={`/asset?ticker=${r.ticker}`} style={{ color: "var(--txt)", textDecoration: "none" }}>
                              <span style={{ fontWeight: 600 }}>{r.ticker}</span>
                              <span style={{ display: "block", fontSize: 11, color: "var(--muted)", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                            </Link>
                          </td>
                          <td style={{ padding: "9px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                            ${r.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: "9px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: changeColor(r.changePct) }}>
                            {r.changePct > 0 ? "+" : ""}{r.changePct.toFixed(2)}%
                          </td>
                          <td style={{ padding: "9px 10px", textAlign: "right" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
                              <strong style={{ color: compositeColor(r.composite), fontVariantNumeric: "tabular-nums" }}>{r.composite}</strong>
                              <span style={{ fontSize: 11, color: "var(--muted)" }}>{r.label}</span>
                            </span>
                          </td>
                          <td style={{ padding: "9px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: r.pe == null || r.pe <= 0 ? "var(--muted)" : "var(--txt)" }}>
                            {r.pe == null || r.pe <= 0 ? "—" : r.pe.toFixed(1)}
                          </td>
                          <td style={{ padding: "9px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums", color: r.netMargin == null ? "var(--muted)" : "var(--txt)" }}>
                            {r.netMargin == null ? "—" : `${(r.netMargin * 100).toFixed(1)}%`}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <Disclaimer variant="standing" style={{ marginTop: 18 }} />
      </main>
    </>
  );
}
