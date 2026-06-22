import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import { useState, useEffect } from "react";

interface Quote {
  symbol: string;
  name?: string;
  price: number;
  change: number;
  changePct: number;
}

interface ReviewsData {
  configured: boolean;
  date: string;
  indices: Quote[];
  activeTotal: number;
  activeAdvancing: number;
  topGainer: Quote | null;
  mostActiveLeader: Quote | null;
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 20, ...style };
}

const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (q: Quote) => q.price >= 1000 ? q.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : q.price.toFixed(2);

function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

const INDEX_LABEL: Record<string, string> = { "^GSPC": "S&P 500", "^IXIC": "Nasdaq", "^DJI": "Dow Jones", "^VIX": "VIX" };
function indexName(q: Quote): string { return INDEX_LABEL[q.symbol] ?? q.name ?? q.symbol; }

export default function ReviewsPage() {
  const { tier } = useTier();
  const [data, setData] = useState<ReviewsData | null>(null);

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); else setData({ configured: false, date: new Date().toISOString().split("T")[0], indices: [], activeTotal: 0, activeAdvancing: 0, topGainer: null, mostActiveLeader: null }); })
      .catch(() => setData({ configured: false, date: new Date().toISOString().split("T")[0], indices: [], activeTotal: 0, activeAdvancing: 0, topGainer: null, mostActiveLeader: null }));
  }, []);

  if (!data) {
    return (
      <>
        <Topbar title="Reviews" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  if (!data.configured) {
    return (
      <>
        <Topbar title="Reviews" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>Add <code>FMP_API_KEY</code> to your environment to generate the live market recap.</p>
          </div>
        </main>
      </>
    );
  }

  const equityIndices = data.indices.filter((i) => i.symbol !== "^VIX");
  const vix = data.indices.find((i) => i.symbol === "^VIX");
  const sp = data.indices.find((i) => i.symbol === "^GSPC");
  const nasdaq = data.indices.find((i) => i.symbol === "^IXIC");
  const dow = data.indices.find((i) => i.symbol === "^DJI");

  const summaryParts: string[] = [];
  if (sp) summaryParts.push(`S&P 500 ${pctStr(sp.changePct)}`);
  if (nasdaq) summaryParts.push(`Nasdaq ${pctStr(nasdaq.changePct)}`);
  if (dow) summaryParts.push(`Dow ${pctStr(dow.changePct)}`);
  if (data.activeTotal > 0) summaryParts.push(`${data.activeAdvancing} of ${data.activeTotal} most-active names advancing`);
  if (data.topGainer) summaryParts.push(`top gainer ${data.topGainer.symbol} ${pctStr(data.topGainer.changePct)}`);

  const highlights = [
    ...equityIndices.map((idx) => ({ label: indexName(idx), value: pctStr(idx.changePct) })),
    ...(vix ? [{ label: "VIX", value: vix.price.toFixed(1) }] : []),
    ...(data.activeTotal > 0 ? [{ label: "Breadth (active)", value: `${data.activeAdvancing}/${data.activeTotal} up` }] : []),
  ];

  return (
    <>
      <Topbar title="Reviews" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>Market recap built from live data. Educational summary — not investment advice.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={card()}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <Pill color="teal">Daily</Pill>
              <span style={{ fontSize: 13, color: "var(--muted)" }}>{fmtDate(data.date)}</span>
            </div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "var(--txt)" }}>
              {summaryParts.length > 0 ? `${summaryParts.join(", ")}.` : "No index or movers data available for today's recap."}
            </p>
            {highlights.length > 0 && (
              <div style={{ display: "flex", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
                {highlights.map((h) => (
                  <div key={h.label} style={{ background: "var(--panel2)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 14px" }}>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{h.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{h.value}</div>
                  </div>
                ))}
              </div>
            )}
            {tier >= 2 && (
              <div style={{ marginTop: 14, padding: "12px 14px", background: "rgba(45,212,191,.06)", borderRadius: 8, borderLeft: "3px solid var(--teal)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--teal)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.6px" }}>Inform</div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
                  {data.activeTotal > 0 ? <>Breadth among the {data.activeTotal} most-active names: {data.activeAdvancing} advancing, {data.activeTotal - data.activeAdvancing} declining. </> : "Most-active breadth data unavailable. "}
                  {data.mostActiveLeader && (
                    <>Most-active leader: <a href={`/asset?ticker=${data.mostActiveLeader.symbol}`} style={{ color: "var(--teal)", fontWeight: 600, textDecoration: "none" }}>{data.mostActiveLeader.symbol}</a> at ${priceStr(data.mostActiveLeader)} ({pctStr(data.mostActiveLeader.changePct)}). </>
                  )}
                  {data.topGainer && (
                    <>Session top gainer: <a href={`/asset?ticker=${data.topGainer.symbol}`} style={{ color: "var(--teal2)", fontWeight: 600, textDecoration: "none" }}>{data.topGainer.symbol}</a> {pctStr(data.topGainer.changePct)}.</>
                  )}
                </p>
              </div>
            )}
            {tier >= 3 && (
              <div style={{ marginTop: 10, padding: "12px 14px", background: "rgba(167,139,250,.06)", borderRadius: 8, borderLeft: "3px solid var(--purple)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.6px" }}>Pro</div>
                <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
                  {sp && <>S&amp;P 500 {pctStr(sp.changePct)}. </>}{nasdaq && <>Nasdaq {pctStr(nasdaq.changePct)}. </>}{dow && <>Dow {pctStr(dow.changePct)}. </>}
                  {vix ? <>VIX at {vix.price.toFixed(1)} ({pctStr(vix.changePct)}) — {vix.price < 15 ? "low volatility / complacency" : vix.price > 25 ? "elevated fear" : "moderate volatility"}. </> : "VIX data unavailable. "}
                  {data.activeTotal > 0 && <>Advance/decline among most-active names: {Math.round((data.activeAdvancing / data.activeTotal) * 100)}% advancing.</>}
                </p>
              </div>
            )}
          </div>
        </div>
        <Disclaimer style={{ marginTop: 16 }} />
      </main>
    </>
  );
}
