import { useMemo, useState, useEffect } from "react";
import { Link } from "wouter";
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from "recharts";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import TickerAvatar from "@/components/ui/TickerAvatar";
import { useTier } from "@/context/TierContext";
import { getPositions, calcSummary } from "@/lib/portfolio";

export interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  exchange?: string;
}

export interface DashboardData {
  configured: boolean;
  indices: Quote[];
  hot: Quote[];
  losers: Quote[];
  active: Quote[];
  watchlist: Quote[];
  watchlistSource: "user" | "losers" | "default";
}

// ─── helpers ─────────────────────────────────────────────────────────────────

const pctStr = (x: number, sign = true) =>
  `${sign && x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (p: number) =>
  p >= 1000
    ? p.toLocaleString(undefined, { maximumFractionDigits: 0 })
    : p.toFixed(2);
const mean = (arr: number[]) =>
  arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

// ─── sub-components ──────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  accent,
  note,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  note?: string;
}) {
  return (
    <div
      style={{
        flex: "1 1 140px",
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: "var(--radius)",
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 4,
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, color: accent ?? "var(--txt)", lineHeight: 1.2, letterSpacing: "-0.5px" }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 11, color: "var(--muted)" }}>{sub}</div>
      )}
      {note && (
        <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2, fontStyle: "italic" }}>{note}</div>
      )}
    </div>
  );
}

function ExchangeBadge({ exchange }: { exchange?: string }) {
  if (!exchange) return null;
  const short = exchange.replace("NYSE", "NYSE").replace("NASDAQ", "NQ").slice(0, 6);
  return (
    <span
      style={{
        fontSize: 9,
        fontWeight: 700,
        color: "var(--muted)",
        background: "var(--panel2)",
        border: "1px solid var(--line)",
        borderRadius: 4,
        padding: "1px 4px",
        letterSpacing: "0.3px",
        marginLeft: 4,
        verticalAlign: "middle",
      }}
    >
      {short}
    </span>
  );
}

interface MoverRowProps {
  q: Quote;
  accent: string;
}

function MoverRow({ q, accent }: MoverRowProps) {
  return (
    <Link
      href={`/asset?ticker=${q.symbol}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 4px",
        borderBottom: "1px solid var(--line)",
        textDecoration: "none",
        color: "inherit",
        cursor: "pointer",
      }}
    >
      <TickerAvatar ticker={q.symbol} iconColor={accent} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13, display: "flex", alignItems: "center" }}>
          {q.symbol}
          <ExchangeBadge exchange={q.exchange} />
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--muted)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: 175,
          }}
        >
          {q.name}
        </div>
      </div>
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--txt)" }}>${priceStr(q.price)}</div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: q.changePct >= 0 ? "var(--teal2)" : "var(--red)",
            marginTop: 1,
          }}
        >
          {pctStr(q.changePct)}
        </div>
      </div>
    </Link>
  );
}

// Custom tooltip for the bar chart
function MoverTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { symbol: string; name: string; changePct: number; price: number } }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const color = d.changePct >= 0 ? "var(--teal2)" : "var(--red)";
  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 8,
        padding: "10px 14px",
        fontSize: 12,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{d.symbol}</div>
      <div style={{ color: "var(--muted)", marginBottom: 4, maxWidth: 180 }}>{d.name}</div>
      <div style={{ fontWeight: 700, color }}>
        {pctStr(d.changePct)} · ${priceStr(d.price)}
      </div>
    </div>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

export default function DashboardPage({ data }: { data: DashboardData }) {
  const { tier } = useTier();
  const hasData = data.configured && (data.hot.length > 0 || data.losers.length > 0);

  const [portfolioSummary, setPortfolioSummary] = useState<ReturnType<typeof calcSummary> | null>(null);
  useEffect(() => {
    const pos = getPositions();
    if (pos.length > 0) setPortfolioSummary(calcSummary(pos, {}));
  }, []);

  // ── computed metrics ────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const gainers = data.hot ?? [];
    const losers = data.losers ?? [];
    const all = [...gainers, ...losers];
    if (all.length === 0) return null;

    const gainPcts = gainers.map((q) => q.changePct);
    const lossPcts = losers.map((q) => Math.abs(q.changePct));
    const avgGain = mean(gainPcts);
    const avgLoss = mean(lossPcts);
    const maxGain = gainers.length ? Math.max(...gainPcts) : 0;
    const maxLoss = losers.length ? Math.max(...lossPcts) : 0;
    const volatility = mean(all.map((q) => Math.abs(q.changePct)));

    // Sentiment score 0-100: 50 = neutral, >50 = bullish lean
    const totalSwing = avgGain + avgLoss;
    const sentimentScore =
      totalSwing > 0
        ? Math.round(50 + ((avgGain - avgLoss) / totalSwing) * 50)
        : 50;

    const sentimentLabel =
      sentimentScore >= 65 ? "Bullish" :
      sentimentScore >= 55 ? "Mild Bullish" :
      sentimentScore <= 35 ? "Bearish" :
      sentimentScore <= 45 ? "Mild Bearish" : "Neutral";

    const sentimentColor =
      sentimentScore >= 60 ? "var(--teal2)" :
      sentimentScore <= 40 ? "var(--red)" : "var(--amber)";

    // Chart data: gainers sorted desc then losers sorted asc (biggest moves on outside)
    const chartData = [
      ...gainers
        .slice()
        .sort((a, b) => b.changePct - a.changePct)
        .map((q) => ({ ...q })),
      ...losers
        .slice()
        .sort((a, b) => a.changePct - b.changePct)
        .map((q) => ({ ...q })),
    ];

    return {
      avgGain, avgLoss, maxGain, maxLoss, volatility,
      sentimentScore, sentimentLabel, sentimentColor, chartData,
      gainCount: gainers.length, lossCount: losers.length,
    };
  }, [data.hot, data.losers]);

  // ── empty / not configured ──────────────────────────────────────────────────
  if (!data.configured) {
    return (
      <>
        <Topbar title="Dashboard" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderLeft: "3px solid var(--amber)",
              borderRadius: "var(--radius)",
              padding: 20,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to your environment to load real market data.
            </p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar title="Dashboard" />
      <main style={{ padding: "18px 22px", flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── Indices bar (when available) ─────────────────────────────────── */}
        {data.indices.length > 0 && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {data.indices.map((idx) => (
              <div
                key={idx.symbol}
                style={{
                  flex: "1 1 150px",
                  background: "var(--panel)",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius)",
                  padding: "12px 16px",
                }}
              >
                <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>{idx.name}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{priceStr(idx.price)}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: idx.changePct >= 0 ? "var(--teal2)" : "var(--red)", marginTop: 2 }}>
                  {pctStr(idx.changePct)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Portfolio snapshot ──────────────────────────────────────────── */}
        {portfolioSummary && portfolioSummary.positionCount > 0 && (
          <Link href="/portfolio" style={{ textDecoration: "none", color: "inherit" }}>
            <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderLeft: "3px solid var(--teal)", borderRadius: "var(--radius)", padding: "12px 16px", display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center", cursor: "pointer" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--teal)", textTransform: "uppercase", letterSpacing: "0.6px", whiteSpace: "nowrap" }}>My Portfolio</div>
              {[
                { label: "Value", value: portfolioSummary.totalValue >= 1000 ? `$${(portfolioSummary.totalValue / 1000).toFixed(1)}k` : `$${portfolioSummary.totalValue.toFixed(0)}` },
                { label: "P&L", value: `${portfolioSummary.totalPnL >= 0 ? "+" : ""}${portfolioSummary.totalPnLPct.toFixed(2)}%`, color: portfolioSummary.totalPnL >= 0 ? "var(--teal2)" : "var(--red)" },
                { label: "Positions", value: String(portfolioSummary.positionCount) },
                { label: "Diversification", value: `${portfolioSummary.diversificationScore}/100` },
              ].map((s) => (
                <div key={s.label} style={{ display: "flex", gap: 6, alignItems: "baseline" }}>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>{s.label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: s.color ?? "var(--txt)" }}>{s.value}</span>
                </div>
              ))}
              <span style={{ fontSize: 11, color: "var(--muted)", marginLeft: "auto" }}>View portfolio →</span>
            </div>
          </Link>
        )}

        {/* ── No data state ───────────────────────────────────────────────── */}
        {!hasData && (
          <div
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderRadius: "var(--radius)",
              padding: 28,
              textAlign: "center",
              color: "var(--muted)",
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 10 }}>📊</div>
            <div style={{ fontWeight: 600, marginBottom: 6, color: "var(--txt)" }}>Market data temporarily unavailable</div>
            <div style={{ fontSize: 13, lineHeight: 1.6, maxWidth: 440, margin: "0 auto" }}>
              The FMP free tier has a daily request quota. Data will refresh automatically when the quota resets at midnight UTC.
            </div>
          </div>
        )}

        {/* ── Stat cards ──────────────────────────────────────────────────── */}
        {metrics && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <StatCard
              label="Sentiment"
              value={metrics.sentimentLabel}
              sub={`Score: ${metrics.sentimentScore}/100`}
              accent={metrics.sentimentColor}
              note="Based on gain/loss magnitude ratio"
            />
            <StatCard
              label="Avg Gain"
              value={`+${metrics.avgGain.toFixed(1)}%`}
              sub={`Max: +${metrics.maxGain.toFixed(1)}%`}
              accent="var(--teal2)"
              note={`${metrics.gainCount} advancing`}
            />
            <StatCard
              label="Avg Loss"
              value={`-${metrics.avgLoss.toFixed(1)}%`}
              sub={`Max: -${metrics.maxLoss.toFixed(1)}%`}
              accent="var(--red)"
              note={`${metrics.lossCount} declining`}
            />
            <StatCard
              label="Volatility Signal"
              value={`${metrics.volatility.toFixed(1)}%`}
              sub="Mean absolute move"
              accent={metrics.volatility > 30 ? "var(--amber)" : "var(--muted)"}
              note="Across top movers"
            />
          </div>
        )}

        {/* ── Movers bar chart ─────────────────────────────────────────────── */}
        {metrics && metrics.chartData.length > 0 && (
          <div
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderRadius: "var(--radius)",
              padding: "16px 16px 8px",
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--muted)",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: 14,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>Today's Movers — % Change</span>
              <span style={{ fontWeight: 400, fontStyle: "italic", textTransform: "none", letterSpacing: 0 }}>
                {metrics.gainCount} gainers · {metrics.lossCount} decliners
              </span>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart
                data={metrics.chartData}
                margin={{ top: 0, right: 0, left: -18, bottom: 0 }}
                barSize={28}
              >
                <XAxis
                  dataKey="symbol"
                  tick={{ fill: "var(--muted)", fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--muted)", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}%`}
                />
                <ReferenceLine y={0} stroke="var(--line)" strokeWidth={1.5} />
                <Tooltip
                  content={<MoverTooltip />}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar dataKey="changePct" radius={[4, 4, 0, 0]}>
                  {metrics.chartData.map((entry) => (
                    <Cell
                      key={entry.symbol}
                      fill={entry.changePct >= 0 ? "var(--teal)" : "var(--red)"}
                      fillOpacity={0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* ── Mover lists ──────────────────────────────────────────────────── */}
        {hasData && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {/* Gainers */}
            <div
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
                borderRadius: "var(--radius)",
                padding: "14px 14px 6px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--teal)",
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 8,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--teal2)",
                  }}
                />
                Top Gainers
              </div>
              {data.hot.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--muted)", padding: "8px 0" }}>Unavailable.</div>
              ) : (
                data.hot.map((q) => (
                  <MoverRow key={q.symbol} q={q} accent="var(--teal)" />
                ))
              )}
            </div>

            {/* Losers / Watchlist */}
            <div
              style={{
                background: "var(--panel)",
                border: "1px solid var(--line)",
                borderRadius: "var(--radius)",
                padding: "14px 14px 6px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color:
                    data.watchlistSource === "user"
                      ? "var(--teal)"
                      : "var(--red)",
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 8,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background:
                      data.watchlistSource === "user"
                        ? "var(--teal2)"
                        : "var(--red)",
                  }}
                />
                {data.watchlistSource === "user" ? "My Watchlist" : "Top Losers"}
              </div>
              {data.watchlist.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--muted)", padding: "8px 0" }}>No data available.</div>
              ) : (
                data.watchlist.map((q) => (
                  <MoverRow
                    key={q.symbol}
                    q={q}
                    accent={data.watchlistSource === "user" ? "var(--teal)" : "var(--red)"}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* ── Inform insight ───────────────────────────────────────────────── */}
        {tier >= 2 && metrics && (
          <div
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderLeft: "3px solid var(--teal)",
              borderRadius: "var(--radius)",
              padding: "14px 18px",
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "var(--teal)",
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: 8,
              }}
            >
              Inform Insight — Session Analysis
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
              {data.hot.length > 0 && (
                <>
                  Today's leading gainer is{" "}
                  <strong style={{ color: "var(--txt)" }}>{data.hot[0].symbol}</strong> ({data.hot[0].name}) at{" "}
                  <span style={{ color: "var(--teal2)" }}>{pctStr(data.hot[0].changePct)}</span>.
                  {" "}
                </>
              )}
              {data.losers.length > 0 && (
                <>
                  The sharpest decliner is{" "}
                  <strong style={{ color: "var(--txt)" }}>{data.losers[0].symbol}</strong> at{" "}
                  <span style={{ color: "var(--red)" }}>{pctStr(data.losers[0].changePct)}</span>.
                  {" "}
                </>
              )}
              The spread between the top gainer and top decliner is{" "}
              <strong style={{ color: "var(--txt)" }}>
                {(metrics.maxGain + metrics.maxLoss).toFixed(1)} percentage points
              </strong>
              , indicating{" "}
              {metrics.maxGain + metrics.maxLoss > 100
                ? "extreme intraday dispersion — a high-volatility session."
                : metrics.maxGain + metrics.maxLoss > 50
                ? "elevated dispersion — above-average volatility among individual names."
                : "moderate dispersion typical of a normal session."}
              {" "}Sentiment score of {metrics.sentimentScore}/100 classifies today as{" "}
              <strong style={{ color: metrics.sentimentColor }}>{metrics.sentimentLabel}</strong> based on relative gain and loss magnitudes.
            </p>
          </div>
        )}

        {/* ── Pro signal ───────────────────────────────────────────────────── */}
        {tier >= 3 && metrics && data.hot.length >= 3 && (
          <div
            style={{
              background: "var(--panel)",
              border: "1px solid var(--line)",
              borderLeft: "3px solid var(--purple)",
              borderRadius: "var(--radius)",
              padding: "14px 18px",
            }}
          >
            <div
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "var(--purple)",
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: 8,
              }}
            >
              Pro Signal — Momentum Distribution
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
              Average gain magnitude ({metrics.avgGain.toFixed(1)}%) vs average loss magnitude ({metrics.avgLoss.toFixed(1)}%) yields a{" "}
              gain/loss ratio of{" "}
              <strong style={{ color: "var(--txt)" }}>
                {(metrics.avgGain / Math.max(metrics.avgLoss, 0.01)).toFixed(2)}×
              </strong>.
              {" "}A ratio above 1.0× means today's advancing names are moving more sharply than declining names,
              which historically correlates with positive short-term momentum continuation.{" "}
              Mean absolute move across all tracked names: <strong style={{ color: "var(--txt)" }}>
                {metrics.volatility.toFixed(1)}%
              </strong>.
            </p>
          </div>
        )}

      </main>
    </>
  );
}
