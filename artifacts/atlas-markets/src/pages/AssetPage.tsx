import { useState } from "react";
import { useSearch } from "wouter";
import { useEffect } from "react";
import Topbar from "@/components/layout/Topbar";
import ScoreGauge from "@/components/ui/ScoreGauge";
import PillarBar from "@/components/ui/PillarBar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import Sparkline from "@/components/ui/Sparkline";
import WatchlistButton from "@/components/watchlist/WatchlistButton";
import { useTier, type Tier } from "@/context/TierContext";

interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  exchange?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

interface PillarScore {
  name: string;
  score: number;
  color: string;
}

interface FundamentalScore {
  composite: number;
  label: string;
  pillars: PillarScore[];
  ratios: Record<string, number>;
}

interface AgentAnalysis {
  summary: string;
  strengths: string;
  risks: string;
  disclaimer: string;
}

function useAgentAnalysis(ticker: string, tier: Tier) {
  const [data, setData] = useState<AgentAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/analysis/${ticker}`, { headers: { "x-atlas-tier": String(tier) } });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return { data, loading, error, run };
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18, ...style };
}

function sectionTitle(label: string) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14 }}>
      {label}
    </div>
  );
}

const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;

const RATIO_LABELS: { key: string; label: string; kind: "x" | "pct" }[] = [
  { key: "priceToEarningsRatioTTM", label: "P/E", kind: "x" },
  { key: "priceToSalesRatioTTM", label: "P/S", kind: "x" },
  { key: "priceToFreeCashFlowRatioTTM", label: "P/FCF", kind: "x" },
  { key: "enterpriseValueMultipleTTM", label: "EV/EBITDA", kind: "x" },
  { key: "grossProfitMarginTTM", label: "Gross margin", kind: "pct" },
  { key: "netProfitMarginTTM", label: "Net margin", kind: "pct" },
  { key: "debtToEquityRatioTTM", label: "Debt / Equity", kind: "x" },
  { key: "currentRatioTTM", label: "Current ratio", kind: "x" },
];

function AssetPageInner({ ticker, quote, score, closes, scoreHistory }: {
  ticker: string;
  quote: Quote | null;
  score: FundamentalScore | null;
  closes: number[];
  scoreHistory: number[];
}) {
  const { tier } = useTier();
  const agent = useAgentAnalysis(ticker, tier);

  if (!quote) {
    return (
      <>
        <Topbar title="Asset Analysis" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>No data for {ticker}</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Couldn&apos;t load a live quote for this symbol. Check the ticker, or confirm <code>FMP_API_KEY</code> is set.
            </p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar title="Asset Analysis" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ ...card(), marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: "linear-gradient(135deg, var(--teal), var(--blue))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, color: "#0c1118" }}>
              {quote.symbol.slice(0, 2)}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>{quote.symbol}</div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{quote.name}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 22, fontWeight: 700 }}>${quote.price.toFixed(2)}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: quote.changePct >= 0 ? "var(--teal2)" : "var(--red)", alignSelf: "flex-end", marginBottom: 2 }}>
                  {pctStr(quote.changePct)}
                </span>
              </div>
            </div>
            {closes.length > 1 && (
              <div style={{ textAlign: "right" }}>
                <Sparkline values={closes} />
                <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2 }}>~120d price</div>
              </div>
            )}
            {score && <ScoreGauge score={score.composite} size={110} />}
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
            {quote.exchange && <Pill color="blue">{quote.exchange}</Pill>}
            {score && <Pill color={score.composite >= 70 ? "teal" : score.composite >= 50 ? "blue" : "amber"}>{score.label} · {score.composite}/100</Pill>}
            <WatchlistButton ticker={quote.symbol} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
          <div style={card()}>
            {sectionTitle("Fundamental Pillars")}
            {score && score.pillars.length > 0 ? (
              score.pillars.map((p) => <PillarBar key={p.name} name={p.name} score={p.score} color={p.color} />)
            ) : (
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Fundamental data unavailable for this symbol.</div>
            )}
            {scoreHistory.length > 1 && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>Composite score trend · {scoreHistory.length} snapshots</div>
                <Sparkline values={scoreHistory} width={240} height={40} />
              </div>
            )}
          </div>

          {tier >= 2 ? (
            <div style={card()}>
              {sectionTitle("Key Ratios (TTM)")}
              {score && Object.keys(score.ratios).length > 0 ? (
                RATIO_LABELS.filter((r) => r.key in score.ratios).map((r) => (
                  <div key={r.key} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
                    <span style={{ color: "var(--muted)" }}>{r.label}</span>
                    <span style={{ fontWeight: 600 }}>
                      {r.kind === "pct" ? `${(score.ratios[r.key] * 100).toFixed(1)}%` : `${score.ratios[r.key].toFixed(2)}×`}
                    </span>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Ratios unavailable.</div>
              )}
            </div>
          ) : (
            <div style={{ ...card(), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12 }}>
              <div style={{ fontSize: 32 }}>🔒</div>
              <div style={{ fontWeight: 600, color: "var(--txt)" }}>Key Ratios</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Switch to <strong>Inform</strong> tier to unlock TTM valuation &amp; quality ratios</div>
            </div>
          )}
        </div>

        <div style={{ ...card({ marginTop: 0 }), borderLeft: "3px solid var(--blue)" }}>
          {sectionTitle("AI Analysis (Atlas Agent)")}
          {agent.data ? (
            <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
              <p style={{ margin: "0 0 10px" }}>{agent.data.summary}</p>
              {agent.data.strengths && <p style={{ margin: "0 0 6px" }}><strong style={{ color: "var(--teal2)" }}>Strengths: </strong>{agent.data.strengths}</p>}
              {agent.data.risks && <p style={{ margin: 0 }}><strong style={{ color: "var(--red)" }}>Risks: </strong>{agent.data.risks}</p>}
              <Disclaimer variant="ai" style={{ marginTop: 14 }} />
            </div>
          ) : agent.error ? (
            <p style={{ margin: 0, fontSize: 13, color: "var(--red)" }}>
              {agent.error === "ANTHROPIC_API_KEY not configured"
                ? "Add ANTHROPIC_API_KEY to your environment to enable live AI analysis."
                : agent.error}
            </p>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button
                onClick={agent.run}
                disabled={agent.loading}
                style={{ padding: "8px 18px", background: agent.loading ? "var(--panel2)" : "var(--teal)", color: agent.loading ? "var(--muted)" : "var(--bg)", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: agent.loading ? "not-allowed" : "pointer" }}
              >
                {agent.loading ? "Analysing…" : "Run AI Analysis"}
              </button>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Uses Claude + FMP data · Educational only</span>
            </div>
          )}
        </div>

        <Disclaimer variant="standing" style={{ marginTop: 18 }} />
      </main>
    </>
  );
}

export default function AssetPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const ticker = (params.get("ticker") ?? "").toUpperCase();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [score, setScore] = useState<FundamentalScore | null>(null);
  const [closes, setCloses] = useState<number[]>([]);
  const [scoreHistory, setScoreHistory] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);

  useEffect(() => {
    if (!ticker) return;
    let active = true;
    setLoading(true);
    fetch(`/api/quote/${ticker}`)
      .then(async (r) => {
        if (!r.ok) {
          const body = await r.json().catch(() => ({}));
          if (body.error?.includes("FMP_API_KEY")) setNotConfigured(true);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!active) return;
        if (data) setQuote(data);
        setLoading(false);
      })
      .catch(() => { if (active) setLoading(false); });

    fetch(`/api/score/${ticker}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (active && data) { setScore(data.score); setScoreHistory(data.history ?? []); } })
      .catch(() => {});

    fetch(`/api/closes/${ticker}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (active && data?.closes) setCloses(data.closes); })
      .catch(() => {});

    return () => { active = false; };
  }, [ticker]);

  if (!ticker) {
    return (
      <>
        <Topbar title="Asset Analysis" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18 }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Search for a ticker</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Use the search box above (press Enter) to look up any stock symbol.</p>
          </div>
        </main>
      </>
    );
  }

  if (loading) {
    return (
      <>
        <Topbar title="Asset Analysis" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>Loading {ticker}…</div>
        </main>
      </>
    );
  }

  if (notConfigured) {
    return (
      <>
        <Topbar title="Asset Analysis" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18, borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>Add <code>FMP_API_KEY</code> to your environment to load real market data.</p>
          </div>
        </main>
      </>
    );
  }

  return <AssetPageInner ticker={ticker} quote={quote} score={score} closes={closes} scoreHistory={scoreHistory} />;
}
