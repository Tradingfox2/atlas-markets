import Topbar from "@/components/layout/Topbar";
import ScoreGauge from "@/components/ui/ScoreGauge";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import { useState, useEffect } from "react";

interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
}

interface DiscoverItem {
  quote: Quote;
  source: "gainer" | "active";
  score: number | null;
  label: string | null;
}

interface DiscoverData {
  configured: boolean;
  items: DiscoverItem[];
  scoredCount: number;
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 20, ...style };
}

const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (q: Quote) => q.price >= 1000 ? q.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : q.price.toFixed(2);

function labelColor(label: string | null): "teal" | "blue" | "amber" | "red" {
  if (label === "Strong") return "teal"; if (label === "Good") return "blue"; if (label === "Fair") return "amber"; return "red";
}

export default function DiscoverPage() {
  const { tier } = useTier();
  const [data, setData] = useState<DiscoverData | null>(null);

  useEffect(() => {
    fetch("/api/discover")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); else setData({ configured: false, items: [], scoredCount: 0 }); })
      .catch(() => setData({ configured: false, items: [], scoredCount: 0 }));
  }, []);

  if (!data) {
    return (
      <>
        <Topbar title="Discover" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  if (!data.configured) {
    return (
      <>
        <Topbar title="Discover" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>Add <code>FMP_API_KEY</code> to your environment to load live market movers.</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar title="Discover" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>Today's biggest gainers and most-active names. For informational purposes only.</div>

        {data.items.length === 0 ? (
          <div style={{ ...card(), fontSize: 13, color: "var(--muted)" }}>Market movers are unavailable right now.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
            {data.items.map((item) => {
              const a = item.quote;
              return (
                <a key={a.symbol} href={`/asset?ticker=${a.symbol}`} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                <div style={{ ...card(), cursor: "pointer" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 11, background: "var(--panel2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "var(--teal)" }}>
                      {a.symbol.slice(0, 2)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{a.symbol}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</div>
                    </div>
                    <Pill color={item.source === "gainer" ? "teal" : "blue"}>{item.source === "gainer" ? "Gainer" : "Active"}</Pill>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {item.score !== null ? (
                      <ScoreGauge score={item.score} size={72} />
                    ) : (
                      <div style={{ width: 72, height: 72, borderRadius: "50%", border: "6px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "var(--muted)", textAlign: "center", padding: 4 }}>No score</div>
                    )}
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: a.changePct >= 0 ? "var(--teal2)" : "var(--red)" }}>{pctStr(a.changePct)} today</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>${priceStr(a)}</div>
                      {item.label && <div style={{ marginTop: 4 }}><Pill color={labelColor(item.label)}>{item.label}</Pill></div>}
                    </div>
                  </div>

                  {tier >= 2 && (
                    <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)", fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
                      {item.source === "gainer" ? `Among today's biggest gainers, ${pctStr(a.changePct)}.` : `Among today's most-active names, ${pctStr(a.changePct)}.`}
                      {item.score != null ? ` Fundamental composite ${item.score}/100 (${item.label}).` : " Fundamental score unavailable."}
                    </div>
                  )}
                </div>
                </a>
              );
            })}
          </div>
        )}

        {tier >= 3 && data.items.length > 0 && (
          <div style={{ marginTop: 24, ...card({ padding: 18 }), borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 10 }}>Pro Screen — Momentum + Fundamentals</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              This screen surfaces {data.items.length} of today's top movers. Fundamental composites were computed for {data.scoredCount} of them from live TTM financials.
            </p>
          </div>
        )}

        <Disclaimer style={{ marginTop: 16 }} />
      </main>
    </>
  );
}
