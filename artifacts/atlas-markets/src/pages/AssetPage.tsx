import { useState, useEffect } from "react";
import { useSearch } from "wouter";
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
}

interface PillarScore { name: string; score: number; color: string; }

interface FundamentalScore {
  composite: number;
  label: string;
  pillars: PillarScore[];
  ratios: Record<string, number>;
}

interface CompanyProfile {
  name: string;
  description: string;
  sector: string;
  industry: string;
  ceo: string;
  fullTimeEmployees: string;
  ipoDate: string;
  city: string;
  state: string;
  country: string;
  website: string;
  exchange: string;
  marketCap: number;
  beta: number;
  volAvg: number;
  lastDiv: number;
  range: string;
}

interface IncomeStatement {
  date: string;
  revenue: number;
  grossProfit: number;
  operatingIncome: number;
  netIncome: number;
  eps: number;
  ebitda: number;
  grossProfitRatio: number;
  netIncomeRatio: number;
}

interface BalanceSheet {
  date: string;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  cashAndCashEquivalents: number;
  totalDebt: number;
  netDebt: number;
  bookValuePerShare: number;
}

interface CashFlowStatement {
  date: string;
  operatingCashFlow: number;
  capitalExpenditure: number;
  freeCashFlow: number;
  dividendsPaid: number;
  stockRepurchase: number;
}

interface Financials {
  income: IncomeStatement[];
  balance: BalanceSheet | null;
  cashflow: CashFlowStatement | null;
}

interface InstitutionalHolder {
  holder: string;
  shares: number;
  change: number;
  dateReported: string;
}

interface AnalystConsensus {
  targetHigh: number;
  targetLow: number;
  targetMean: number;
  targetMedian: number;
  strongBuy: number;
  buy: number;
  hold: number;
  sell: number;
  strongSell: number;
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
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/analysis/${ticker}`, { headers: { "x-atlas-tier": String(tier) } });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.error ?? `HTTP ${res.status}`); }
      setData(await res.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Unknown error"); }
    finally { setLoading(false); }
  }
  return { data, loading, error, run };
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18, ...style };
}
function sectionLabel(text: string) {
  return <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14 }}>{text}</div>;
}
const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;

function fmtBig(n: number): string {
  if (n === 0) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  return `${sign}$${abs.toLocaleString()}`;
}

function fmtEmployees(s: string): string {
  const n = parseInt(s.replace(/,/g, ""), 10);
  if (isNaN(n) || n === 0) return "—";
  if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
  return String(n);
}

const RATIO_LABELS: { key: string; label: string; kind: "x" | "pct" }[] = [
  { key: "priceToEarningsRatioTTM", label: "P/E", kind: "x" },
  { key: "priceToSalesRatioTTM", label: "P/S", kind: "x" },
  { key: "priceToFreeCashFlowRatioTTM", label: "P/FCF", kind: "x" },
  { key: "enterpriseValueMultipleTTM", label: "EV/EBITDA", kind: "x" },
  { key: "grossProfitMarginTTM", label: "Gross margin", kind: "pct" },
  { key: "netProfitMarginTTM", label: "Net margin", kind: "pct" },
  { key: "returnOnEquityTTM", label: "ROE", kind: "pct" },
  { key: "returnOnAssetsTTM", label: "ROA", kind: "pct" },
  { key: "debtToEquityRatioTTM", label: "Debt / Equity", kind: "x" },
  { key: "currentRatioTTM", label: "Current ratio", kind: "x" },
];

function RangeBar({ range, price }: { range: string; price: number }) {
  const parts = range.split("-");
  if (parts.length < 2) return null;
  const lo = parseFloat(parts[0]);
  const hi = parseFloat(parts[1]);
  if (isNaN(lo) || isNaN(hi) || hi <= lo) return null;
  const pct = Math.min(Math.max(((price - lo) / (hi - lo)) * 100, 0), 100);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>
        <span>52W Low: ${lo.toFixed(2)}</span>
        <span>52W High: ${hi.toFixed(2)}</span>
      </div>
      <div style={{ height: 6, background: "var(--panel2)", borderRadius: 3, position: "relative" }}>
        <div style={{ position: "absolute", left: 0, top: 0, height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, var(--amber), var(--teal))", borderRadius: 3 }} />
        <div style={{ position: "absolute", top: -3, width: 12, height: 12, borderRadius: "50%", background: "var(--teal)", border: "2px solid var(--bg)", left: `calc(${pct}% - 6px)` }} />
      </div>
      <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 4, textAlign: "center" }}>
        Current ${price.toFixed(2)} · {pct.toFixed(0)}% of 52W range
      </div>
    </div>
  );
}

function StatRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "8px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
      <span style={{ color: "var(--muted)" }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        <span style={{ fontWeight: 600 }}>{value}</span>
        {sub && <div style={{ fontSize: 11, color: "var(--muted)" }}>{sub}</div>}
      </div>
    </div>
  );
}

function FinancialCard({ title, rows }: { title: string; rows: { label: string; value: string; highlight?: boolean }[] }) {
  return (
    <div style={card({ padding: 16 })}>
      {sectionLabel(title)}
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px solid var(--line)", fontSize: 13 }}>
          <span style={{ color: "var(--muted)" }}>{r.label}</span>
          <span style={{ fontWeight: 600, color: r.highlight ? "var(--teal2)" : "var(--txt)" }}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function HolderChangeIcon({ change }: { change: number }) {
  if (change > 0) return <span style={{ color: "var(--teal2)", fontSize: 11 }}>▲ +{fmtBig(change).replace("$", "")}</span>;
  if (change < 0) return <span style={{ color: "var(--red)", fontSize: 11 }}>▼ {fmtBig(Math.abs(change)).replace("$", "")}</span>;
  return <span style={{ color: "var(--muted)", fontSize: 11 }}>━</span>;
}

function AssetPageInner({
  ticker, quote, score, closes, scoreHistory, profile, financials, holders, consensus,
}: {
  ticker: string;
  quote: Quote | null;
  score: FundamentalScore | null;
  closes: number[];
  scoreHistory: number[];
  profile: CompanyProfile | null;
  financials: Financials | null;
  holders: InstitutionalHolder[];
  consensus: AnalystConsensus | null;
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
              Couldn&apos;t load a live quote for this symbol. Check the ticker or confirm <code>FMP_API_KEY</code> is set.
            </p>
          </div>
        </main>
      </>
    );
  }

  const latest = financials?.income?.[0];
  const balance = financials?.balance;
  const cf = financials?.cashflow;

  const totalBuy = (consensus?.strongBuy ?? 0) + (consensus?.buy ?? 0);
  const totalHold = consensus?.hold ?? 0;
  const totalSell = (consensus?.sell ?? 0) + (consensus?.strongSell ?? 0);
  const totalRatings = totalBuy + totalHold + totalSell;
  const consensusLabel = totalRatings === 0 ? null : totalBuy / totalRatings > 0.6 ? "Strong Buy" : totalBuy / totalRatings > 0.4 ? "Buy" : totalHold / totalRatings > 0.5 ? "Hold" : "Sell";
  const upside = consensus?.targetMean && quote.price ? ((consensus.targetMean - quote.price) / quote.price * 100) : null;

  return (
    <>
      <Topbar title="Asset Analysis" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>

        {/* ── PRICE HEADER ── */}
        <div style={{ ...card(), marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <div style={{ width: 60, height: 60, borderRadius: 15, background: "linear-gradient(135deg, var(--teal), var(--blue))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 800, color: "#0c1118", flexShrink: 0 }}>
              {quote.symbol.slice(0, 2)}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "1px" }}>{quote.symbol} · {profile?.exchange || quote.exchange || "—"}</div>
              <div style={{ fontSize: 21, fontWeight: 700, marginTop: 1 }}>{profile?.name || quote.name}</div>
              <div style={{ display: "flex", gap: 10, marginTop: 5, alignItems: "baseline", flexWrap: "wrap" }}>
                <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.5px" }}>${quote.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span style={{ fontSize: 15, fontWeight: 600, color: quote.changePct >= 0 ? "var(--teal2)" : "var(--red)" }}>
                  {quote.change >= 0 ? "+" : ""}{quote.change.toFixed(2)} ({pctStr(quote.changePct)})
                </span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
              {closes.length > 1 && (
                <div>
                  <Sparkline values={closes} width={160} />
                  <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2, textAlign: "right" }}>~120d price</div>
                </div>
              )}
              {score && <ScoreGauge score={score.composite} size={100} />}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
            {profile?.sector && <Pill color="blue">{profile.sector}</Pill>}
            {profile?.industry && <Pill color="blue">{profile.industry}</Pill>}
            {score && <Pill color={score.composite >= 70 ? "teal" : score.composite >= 50 ? "blue" : "amber"}>{score.label} · {score.composite}/100</Pill>}
            <WatchlistButton ticker={quote.symbol} />
          </div>

          {profile?.range && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <RangeBar range={profile.range} price={quote.price} />
            </div>
          )}
        </div>

        {/* ── COMPANY PROFILE ── */}
        {profile && (
          <div style={{ ...card(), marginBottom: 18 }}>
            {sectionLabel("Company Overview")}
            {profile.description && (
              <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)", lineHeight: 1.7, maxHeight: 84, overflow: "hidden" }}>
                {profile.description}
              </p>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 0 }}>
              {[
                { label: "Market Cap", value: fmtBig(profile.marketCap) },
                { label: "Employees", value: fmtEmployees(profile.fullTimeEmployees) },
                { label: "CEO", value: profile.ceo || "—" },
                { label: "Founded / IPO", value: profile.ipoDate || "—" },
                { label: "Headquarters", value: [profile.city, profile.state, profile.country].filter(Boolean).join(", ") || "—" },
                { label: "Beta", value: profile.beta ? profile.beta.toFixed(2) : "—" },
                { label: "Avg Volume", value: profile.volAvg ? `${(profile.volAvg / 1e6).toFixed(1)}M` : "—" },
                { label: "Dividend", value: profile.lastDiv ? `$${profile.lastDiv.toFixed(2)}/yr` : "None" },
              ].map((r) => (
                <div key={r.label} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)", paddingRight: 16 }}>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 3 }}>{r.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.value}</div>
                </div>
              ))}
            </div>
            {profile.website && (
              <a href={profile.website} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 12, fontSize: 12, color: "var(--blue)", textDecoration: "none" }}>
                🔗 {profile.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              </a>
            )}
          </div>
        )}

        {/* ── FUNDAMENTAL PILLARS + KEY RATIOS ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
          <div style={card()}>
            {sectionLabel("Fundamental Pillars")}
            {score && score.pillars.length > 0 ? (
              score.pillars.map((p) => <PillarBar key={p.name} name={p.name} score={p.score} color={p.color} />)
            ) : (
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Fundamental data unavailable (API quota).</div>
            )}
            {scoreHistory.length > 1 && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>Score trend · {scoreHistory.length} snapshots</div>
                <Sparkline values={scoreHistory} width={240} height={40} />
              </div>
            )}
          </div>

          {tier >= 2 ? (
            <div style={card()}>
              {sectionLabel("Key Ratios (TTM)")}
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
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Ratios unavailable (API quota).</div>
              )}
            </div>
          ) : (
            <div style={{ ...card(), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12 }}>
              <div style={{ fontSize: 32 }}>🔒</div>
              <div style={{ fontWeight: 600 }}>Key Ratios (TTM)</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Switch to <strong>Inform</strong> tier to unlock valuation &amp; quality ratios</div>
            </div>
          )}
        </div>

        {/* ── FINANCIAL HIGHLIGHTS ── */}
        {(latest || balance || cf) ? (
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 12 }}>
              Financial Highlights{latest?.date ? ` · FY ${latest.date.slice(0, 4)}` : ""}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
              {latest && (
                <FinancialCard title="Income Statement" rows={[
                  { label: "Revenue", value: fmtBig(latest.revenue), highlight: true },
                  { label: "Gross Profit", value: fmtBig(latest.grossProfit) },
                  { label: "EBITDA", value: fmtBig(latest.ebitda) },
                  { label: "Net Income", value: fmtBig(latest.netIncome), highlight: latest.netIncome > 0 },
                  { label: "EPS", value: latest.eps ? `$${latest.eps.toFixed(2)}` : "—" },
                  { label: "Gross Margin", value: latest.grossProfitRatio ? `${(latest.grossProfitRatio * 100).toFixed(1)}%` : "—" },
                  { label: "Net Margin", value: latest.netIncomeRatio ? `${(latest.netIncomeRatio * 100).toFixed(1)}%` : "—" },
                ]} />
              )}
              {balance && (
                <FinancialCard title="Balance Sheet" rows={[
                  { label: "Total Assets", value: fmtBig(balance.totalAssets), highlight: true },
                  { label: "Total Liabilities", value: fmtBig(balance.totalLiabilities) },
                  { label: "Stockholders' Equity", value: fmtBig(balance.totalEquity) },
                  { label: "Cash & Equivalents", value: fmtBig(balance.cashAndCashEquivalents) },
                  { label: "Total Debt", value: fmtBig(balance.totalDebt) },
                  { label: "Net Debt", value: fmtBig(balance.netDebt) },
                  { label: "Book Value / Share", value: balance.bookValuePerShare ? `$${balance.bookValuePerShare.toFixed(2)}` : "—" },
                ]} />
              )}
              {cf && (
                <FinancialCard title="Cash Flow" rows={[
                  { label: "Operating CF", value: fmtBig(cf.operatingCashFlow), highlight: true },
                  { label: "Capital Expenditure", value: fmtBig(cf.capitalExpenditure) },
                  { label: "Free Cash Flow", value: fmtBig(cf.freeCashFlow), highlight: cf.freeCashFlow > 0 },
                  { label: "Dividends Paid", value: cf.dividendsPaid > 0 ? fmtBig(cf.dividendsPaid) : "None" },
                  { label: "Buybacks", value: cf.stockRepurchase > 0 ? fmtBig(cf.stockRepurchase) : "None" },
                  {
                    label: "FCF Yield",
                    value: (cf.freeCashFlow && profile?.marketCap)
                      ? `${((cf.freeCashFlow / profile.marketCap) * 100).toFixed(2)}%`
                      : "—"
                  },
                ]} />
              )}
            </div>

            {/* Income trend bars */}
            {financials && financials.income.length > 1 && (
              <div style={{ ...card({ marginTop: 14, padding: 16 }) }}>
                {sectionLabel("Revenue Trend (Annual)")}
                <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 64 }}>
                  {financials.income.slice().reverse().map((stmt, i) => {
                    const maxRev = Math.max(...financials.income.map((s) => s.revenue));
                    const pct = maxRev > 0 ? (stmt.revenue / maxRev) * 100 : 0;
                    return (
                      <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                        <div style={{ width: "100%", background: "linear-gradient(180deg, var(--teal), var(--blue))", borderRadius: "3px 3px 0 0", height: `${pct}%`, minHeight: 4, transition: "height 0.4s" }} />
                        <div style={{ fontSize: 10, color: "var(--muted)" }}>{stmt.date.slice(0, 4)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* ── INSTITUTIONAL HOLDERS ── */}
        {tier >= 2 ? (
          <div style={{ ...card(), marginBottom: 18 }}>
            {sectionLabel("Institutional Holders")}
            {holders.length > 0 ? (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", gap: "0 16px", fontSize: 11, color: "var(--muted)", paddingBottom: 8, borderBottom: "1px solid var(--line)", marginBottom: 4 }}>
                  <span>#</span><span>Holder</span><span style={{ textAlign: "right" }}>Shares</span><span style={{ textAlign: "right" }}>Change</span>
                </div>
                {holders.slice(0, 8).map((h, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", gap: "0 16px", padding: "9px 0", borderBottom: "1px solid var(--line)", fontSize: 13, alignItems: "center" }}>
                    <span style={{ color: "var(--muted)", fontSize: 11, width: 16 }}>{i + 1}</span>
                    <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h.holder}</span>
                    <span style={{ textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {h.shares >= 1e9 ? `${(h.shares / 1e9).toFixed(2)}B` : h.shares >= 1e6 ? `${(h.shares / 1e6).toFixed(1)}M` : h.shares >= 1e3 ? `${(h.shares / 1e3).toFixed(0)}K` : h.shares.toLocaleString()}
                    </span>
                    <span style={{ textAlign: "right" }}><HolderChangeIcon change={h.change} /></span>
                  </div>
                ))}
                {holders[0]?.dateReported && (
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 10 }}>Last reported: {holders[0].dateReported}</div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Institutional holder data unavailable (API quota or unsupported symbol).</div>
            )}
          </div>
        ) : (
          <div style={{ ...card({ display: "flex", alignItems: "center", gap: 14 }), marginBottom: 18 }}>
            <div style={{ fontSize: 28 }}>🔒</div>
            <div>
              <div style={{ fontWeight: 600 }}>Institutional Holders</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 3 }}>Switch to <strong>Inform</strong> tier to see top institutional ownership data.</div>
            </div>
          </div>
        )}

        {/* ── ANALYST CONSENSUS ── */}
        {tier >= 3 ? (
          <div style={{ ...card(), marginBottom: 18, borderLeft: "3px solid var(--purple)" }}>
            {sectionLabel("Analyst Consensus")}
            {consensus && consensus.targetMean > 0 ? (
              <div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>Average Price Target</div>
                    <div style={{ fontSize: 26, fontWeight: 800 }}>${consensus.targetMean.toFixed(2)}</div>
                    {upside !== null && (
                      <div style={{ fontSize: 13, fontWeight: 600, color: upside >= 0 ? "var(--teal2)" : "var(--red)", marginTop: 2 }}>
                        {upside >= 0 ? "+" : ""}{upside.toFixed(1)}% vs current
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
                      Range: ${consensus.targetLow.toFixed(2)} – ${consensus.targetHigh.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>Analyst Ratings ({totalRatings} analysts)</div>
                    {consensusLabel && (
                      <div style={{ fontSize: 16, fontWeight: 700, color: consensusLabel.includes("Buy") ? "var(--teal2)" : consensusLabel === "Hold" ? "var(--amber)" : "var(--red)", marginBottom: 8 }}>
                        {consensusLabel}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8 }}>
                      {[
                        { label: "Buy", value: totalBuy, color: "var(--teal2)" },
                        { label: "Hold", value: totalHold, color: "var(--amber)" },
                        { label: "Sell", value: totalSell, color: "var(--red)" },
                      ].map((r) => (
                        <div key={r.label} style={{ textAlign: "center", flex: 1, padding: "8px 4px", background: "var(--panel2)", borderRadius: 8 }}>
                          <div style={{ fontSize: 20, fontWeight: 700, color: r.color }}>{r.value}</div>
                          <div style={{ fontSize: 11, color: "var(--muted)" }}>{r.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                {totalRatings > 0 && (
                  <div style={{ height: 6, background: "var(--panel2)", borderRadius: 3, overflow: "hidden", display: "flex" }}>
                    {totalBuy > 0 && <div style={{ flex: totalBuy, background: "var(--teal2)" }} />}
                    {totalHold > 0 && <div style={{ flex: totalHold, background: "var(--amber)" }} />}
                    {totalSell > 0 && <div style={{ flex: totalSell, background: "var(--red)" }} />}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Analyst consensus data unavailable (API quota or unsupported symbol).</div>
            )}
          </div>
        ) : (
          <div style={{ ...card({ display: "flex", alignItems: "center", gap: 14 }), marginBottom: 18 }}>
            <div style={{ fontSize: 28 }}>🔒</div>
            <div>
              <div style={{ fontWeight: 600 }}>Analyst Consensus & Price Targets</div>
              <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 3 }}>Switch to <strong>Pro</strong> tier for analyst ratings and price targets.</div>
            </div>
          </div>
        )}

        {/* ── AI ANALYSIS ── */}
        <div style={{ ...card(), borderLeft: "3px solid var(--blue)", marginBottom: 18 }}>
          {sectionLabel("AI Analysis (Atlas Agent)")}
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
                style={{ padding: "9px 20px", background: agent.loading ? "var(--panel2)" : "var(--teal)", color: agent.loading ? "var(--muted)" : "var(--bg)", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: agent.loading ? "not-allowed" : "pointer" }}
              >
                {agent.loading ? "Analysing…" : "Run AI Analysis"}
              </button>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>Uses Claude + FMP data · Educational only</span>
            </div>
          )}
        </div>

        <Disclaimer variant="standing" style={{ marginTop: 4 }} />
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
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [financials, setFinancials] = useState<Financials | null>(null);
  const [holders, setHolders] = useState<InstitutionalHolder[]>([]);
  const [consensus, setConsensus] = useState<AnalystConsensus | null>(null);
  const [loading, setLoading] = useState(false);
  const [notConfigured, setNotConfigured] = useState(false);

  useEffect(() => {
    if (!ticker) return;
    let active = true;
    setLoading(true);
    setQuote(null); setScore(null); setCloses([]); setScoreHistory([]);
    setProfile(null); setFinancials(null); setHolders([]); setConsensus(null);

    const get = (url: string) => fetch(url).then((r) => r.ok ? r.json() : null).catch(() => null);

    // Quote first (primary data)
    fetch(`/api/quote/${ticker}`)
      .then(async (r) => {
        if (!r.ok) {
          const b = await r.json().catch(() => ({}));
          if (b.error?.includes("FMP_API_KEY")) { if (active) setNotConfigured(true); }
          return null;
        }
        return r.json();
      })
      .then((d) => { if (active) { if (d) setQuote(d); setLoading(false); } })
      .catch(() => { if (active) setLoading(false); });

    // All other data in parallel
    Promise.all([
      get(`/api/score/${ticker}`),
      get(`/api/closes/${ticker}`),
      get(`/api/profile/${ticker}`),
      get(`/api/financials/${ticker}`),
      get(`/api/holders/${ticker}`),
    ]).then(([scoreData, closesData, profileData, financialsData, holdersData]) => {
      if (!active) return;
      if (scoreData) { setScore(scoreData.score); setScoreHistory(scoreData.history ?? []); }
      if (closesData?.closes) setCloses(closesData.closes);
      if (profileData) setProfile(profileData);
      if (financialsData) setFinancials(financialsData);
      if (holdersData) { setHolders(holdersData.holders ?? []); setConsensus(holdersData.consensus ?? null); }
    });

    return () => { active = false; };
  }, [ticker]);

  if (!ticker) {
    return (
      <>
        <Topbar title="Asset Analysis" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={card()}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Search for a ticker</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Use the search bar above and press Enter to look up any stock symbol (e.g. AAPL, NVDA, MSFT).</p>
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
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>Add <code>FMP_API_KEY</code> to your environment to load real market data.</p>
          </div>
        </main>
      </>
    );
  }

  return (
    <AssetPageInner
      ticker={ticker} quote={quote} score={score} closes={closes} scoreHistory={scoreHistory}
      profile={profile} financials={financials} holders={holders} consensus={consensus}
    />
  );
}
