import { Link } from "wouter";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import { useState, useEffect } from "react";

const PILLAR_NAMES = ["Profitability", "Growth", "Financial Health", "Cash Generation", "Valuation"];

const card = (s?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18, ...s,
});
const sectionTitle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14,
};

function scoreColor(s: number): string {
  const a = 0.18 + (Math.min(100, Math.max(0, s)) / 100) * 0.42;
  if (s >= 70) return `rgba(45,212,191,${a})`;
  if (s >= 50) return `rgba(79,156,249,${a})`;
  if (s >= 35) return `rgba(246,183,60,${a})`;
  return `rgba(240,106,106,${a})`;
}

const SHORT: Record<string, string> = { Profitability: "Profit", Growth: "Growth", "Financial Health": "Health", "Cash Generation": "Cash", Valuation: "Value" };

interface InsightsRow {
  ticker: string;
  composite: number;
  pillars: Record<string, number>;
}

interface InsightsData {
  configured: boolean;
  source: string;
  rows: InsightsRow[];
  moat: { snapshots: number; tickers: number; since: string | null };
}

export default function InsightsPage() {
  const { tier } = useTier();
  const [data, setData] = useState<InsightsData | null>(null);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); else setData({ configured: false, source: "", rows: [], moat: { snapshots: 0, tickers: 0, since: null } }); })
      .catch(() => setData({ configured: false, source: "", rows: [], moat: { snapshots: 0, tickers: 0, since: null } }));
  }, []);

  if (tier < 2) {
    return (
      <>
        <Topbar title="Insights" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12, minHeight: 300 }}>
            <div style={{ fontSize: 34 }}>🔒</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Insights is an Inform feature</div>
            <div style={{ fontSize: 13, color: "var(--muted)", maxWidth: 420, lineHeight: 1.6 }}>
              Cross-sectional pillar heatmap, composite ranking, and aggregate insights across your watchlist.
            </div>
            <Link href="/pricing" style={{ marginTop: 6, padding: "9px 18px", background: "var(--teal)", color: "var(--bg)", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
              Upgrade
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <Topbar title="Insights" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  const sourceLabel = data.source === "watchlist" ? "Your watchlist" : data.source === "recent" ? "Recently scored" : "Most active";

  const averages = PILLAR_NAMES.map((name) => {
    const vals = data.rows.map((r) => r.pillars[name]).filter((v) => Number.isFinite(v));
    return { name, avg: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : NaN };
  }).filter((a) => Number.isFinite(a.avg));
  const ranked = [...averages].sort((a, b) => b.avg - a.avg);
  const strongest = ranked[0];
  const weakest = ranked[ranked.length - 1];
  const maxComposite = Math.max(1, ...data.rows.map((r) => r.composite));

  return (
    <>
      <Topbar title="Insights" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <Pill color="teal">Insights</Pill>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>Universe: {sourceLabel} · {data.rows.length} assets scored from live fundamentals.</span>
        </div>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          {[{ label: "Snapshots captured", value: data.moat.snapshots.toLocaleString() }, { label: "Tickers covered", value: String(data.moat.tickers) }, { label: "Collecting since", value: data.moat.since ?? "—" }].map((s) => (
            <div key={s.label} style={{ flex: "1 1 150px", ...card() }}>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{s.value}</div>
            </div>
          ))}
        </div>

        {!data.configured || data.rows.length === 0 ? (
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>No scored assets yet</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              {data.configured ? "Add tickers to your watchlist or open a few Asset pages — their pillar scores will populate here." : "Add FMP_API_KEY to your environment to compute live fundamental scores."}
            </p>
          </div>
        ) : (
          <>
            {strongest && weakest && (
              <div style={{ ...card({ borderLeft: "3px solid var(--teal)" }), marginBottom: 18 }}>
                <div style={sectionTitle}>Aggregate Insight</div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
                  Across these {data.rows.length} assets, the strongest pillar is <strong style={{ color: "var(--teal)" }}>{strongest.name} ({strongest.avg}/100)</strong> and the weakest is <strong style={{ color: "var(--amber)" }}>{weakest.name} ({weakest.avg}/100)</strong>.
                  {weakest.name === "Valuation" && " A low Valuation average is typical of a momentum/quality-tilted set — strong businesses priced richly."}
                </p>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18, marginBottom: 18 }}>
              <div style={card()}>
                <div style={sectionTitle}>Pillar Heatmap</div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left", padding: 5, color: "var(--muted)" }}>Ticker</th>
                        {PILLAR_NAMES.map((p) => (<th key={p} style={{ padding: 5, color: "var(--muted)", fontWeight: 500 }}>{SHORT[p]}</th>))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((r) => (
                        <tr key={r.ticker}>
                          <td style={{ padding: 5 }}>
                            <Link href={`/asset?ticker=${r.ticker}`} style={{ color: "var(--txt)", fontWeight: 600, textDecoration: "none" }}>{r.ticker}</Link>
                          </td>
                          {PILLAR_NAMES.map((p) => {
                            const v = r.pillars[p];
                            return <td key={p} style={{ padding: 5, textAlign: "center", background: Number.isFinite(v) ? scoreColor(v) : "transparent", borderRadius: 4 }}>{Number.isFinite(v) ? v : "—"}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={card()}>
                <div style={sectionTitle}>Composite Ranking</div>
                {data.rows.map((r) => (
                  <Link key={r.ticker} href={`/asset?ticker=${r.ticker}`} style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0", textDecoration: "none" }}>
                    <span style={{ width: 52, fontSize: 12, color: "var(--txt)", fontWeight: 600 }}>{r.ticker}</span>
                    <div style={{ flex: 1, height: 8, background: "var(--panel2)", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ width: `${(r.composite / maxComposite) * 100}%`, height: "100%", background: r.composite >= 70 ? "var(--teal)" : r.composite >= 50 ? "var(--blue)" : "var(--amber)" }} />
                    </div>
                    <span style={{ width: 32, textAlign: "right", fontSize: 12, fontWeight: 600 }}>{r.composite}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div style={{ ...card(), marginBottom: 18 }}>
              <div style={sectionTitle}>Average by Pillar</div>
              {averages.map((a) => (
                <div key={a.name} style={{ display: "flex", alignItems: "center", gap: 8, margin: "6px 0" }}>
                  <span style={{ width: 120, fontSize: 12, color: "var(--muted)" }}>{a.name}</span>
                  <div style={{ flex: 1, height: 8, background: "var(--panel2)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: `${a.avg}%`, height: "100%", background: a.avg >= 70 ? "var(--teal)" : a.avg >= 50 ? "var(--blue)" : "var(--amber)" }} />
                  </div>
                  <span style={{ width: 32, textAlign: "right", fontSize: 12, fontWeight: 600 }}>{a.avg}</span>
                </div>
              ))}
            </div>
          </>
        )}

        <Disclaimer variant="standing" />
      </main>
    </>
  );
}
