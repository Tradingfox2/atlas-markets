"use client";

import { useMemo } from "react";
import Link from "next/link";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import type { ResearchDataset } from "@/lib/quant/types";
import { correlationMatrix } from "@/lib/quant/stats";
import {
  annualizedReturn,
  annualizedVolatility,
  sharpeRatio,
  sortinoRatio,
  maxDrawdown,
  beta,
} from "@/lib/quant/metrics";
import {
  annualizedMeanVector,
  annualizedCovMatrix,
  simulatePortfolios,
  maxSharpe,
  minVariance,
  type PortfolioPoint,
} from "@/lib/quant/optimize";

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

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const ratio = (x: number) => x.toFixed(2);

function corrColor(c: number): string {
  const a = Math.min(1, Math.abs(c)) * 0.5;
  return c >= 0 ? `rgba(45,212,191,${a})` : `rgba(240,106,106,${a})`;
}

export default function ResearchPage({ data }: { data: ResearchDataset }) {
  const { tier } = useTier();
  const assets = data.assets;

  const model = useMemo(() => {
    const series = assets.map((a) => a.monthlyReturns);
    const ppy = data.periodsPerYear;
    const rf = data.riskFreeAnnual;
    const benchIdx = assets.findIndex((a) => a.benchmark);
    const bench = assets[benchIdx]?.monthlyReturns ?? series[0];

    const perAsset = assets.map((a) => ({
      ticker: a.ticker,
      name: a.name,
      ret: annualizedReturn(a.monthlyReturns, ppy),
      vol: annualizedVolatility(a.monthlyReturns, ppy),
      sharpe: sharpeRatio(a.monthlyReturns, rf, ppy),
      sortino: sortinoRatio(a.monthlyReturns, rf, ppy),
      mdd: maxDrawdown(a.monthlyReturns),
      beta: beta(a.monthlyReturns, bench),
    }));

    const corr = correlationMatrix(series);
    const meanVec = annualizedMeanVector(series, ppy);
    const cov = annualizedCovMatrix(series, ppy);
    const points = simulatePortfolios(meanVec, cov, rf, 4000, 42);
    const best = maxSharpe(points);
    const minVar = minVariance(points);
    const assetPoints = meanVec.map((r, i) => ({ ret: r, vol: Math.sqrt(cov[i][i]) }));

    return { perAsset, corr, points, best, minVar, assetPoints };
  }, [assets, data.periodsPerYear, data.riskFreeAnnual]);

  if (tier < 3) {
    return (
      <>
        <Topbar title="Quant Research" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div
            style={{
              ...card(),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              gap: 12,
              minHeight: 320,
            }}
          >
            <div style={{ fontSize: 34 }}>🔒</div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Quant Research is a Pro feature</div>
            <div style={{ fontSize: 13, color: "var(--muted)", maxWidth: 420, lineHeight: 1.6 }}>
              Risk metrics, correlation analysis, and Markowitz portfolio optimisation
              (efficient frontier, max-Sharpe & min-variance portfolios).
            </div>
            <Link
              href="/pricing"
              style={{
                marginTop: 6,
                padding: "9px 18px",
                background: "var(--purple)",
                color: "var(--bg)",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Upgrade to Pro
            </Link>
          </div>
        </main>
      </>
    );
  }

  const isLive = data.source === "fmp";

  return (
    <>
      <Topbar title="Quant Research" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
          <Pill color="purple">Pro</Pill>
          <Pill color={isLive ? "teal" : "amber"}>{isLive ? "Live · FMP" : "Sample data"}</Pill>
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            {isLive
              ? `Real prices · 36-month returns · as of ${data.asOf}`
              : "Synthetic data — add FMP_API_KEY to .env.local for live prices."}
          </span>
        </div>

        {/* Live price strip */}
        {assets.some((a) => typeof a.price === "number") && (
          <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
            {assets.map((a) => (
              <div key={a.ticker} style={{ ...card({ padding: "10px 14px" }), minWidth: 120 }}>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{a.ticker}</div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>
                  {typeof a.price === "number" ? `$${a.price.toFixed(2)}` : "—"}
                </div>
                {typeof a.changePct === "number" && (
                  <div style={{ fontSize: 12, color: a.changePct >= 0 ? "var(--teal2)" : "var(--red)" }}>
                    {a.changePct >= 0 ? "+" : ""}
                    {a.changePct.toFixed(2)}%
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Per-asset risk metrics */}
        <div style={{ ...card(), marginBottom: 18 }}>
          <div style={sectionTitle}>Risk &amp; Performance Metrics (annualised)</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ color: "var(--muted)", textAlign: "right" }}>
                  <th style={{ textAlign: "left", padding: "6px 8px" }}>Asset</th>
                  <th style={{ padding: "6px 8px" }}>Return</th>
                  <th style={{ padding: "6px 8px" }}>Volatility</th>
                  <th style={{ padding: "6px 8px" }}>Sharpe</th>
                  <th style={{ padding: "6px 8px" }}>Sortino</th>
                  <th style={{ padding: "6px 8px" }}>Max DD</th>
                  <th style={{ padding: "6px 8px" }}>Beta</th>
                </tr>
              </thead>
              <tbody>
                {model.perAsset.map((a) => (
                  <tr key={a.ticker} style={{ borderTop: "1px solid var(--line)", textAlign: "right" }}>
                    <td style={{ textAlign: "left", padding: "8px", fontWeight: 600 }}>
                      {a.ticker}
                      <span style={{ color: "var(--muted)", fontWeight: 400 }}> · {a.name}</span>
                    </td>
                    <td style={{ padding: "8px", color: a.ret >= 0 ? "var(--teal2)" : "var(--red)" }}>{pct(a.ret)}</td>
                    <td style={{ padding: "8px" }}>{pct(a.vol)}</td>
                    <td style={{ padding: "8px" }}>{ratio(a.sharpe)}</td>
                    <td style={{ padding: "8px" }}>{ratio(a.sortino)}</td>
                    <td style={{ padding: "8px", color: "var(--red)" }}>{pct(a.mdd)}</td>
                    <td style={{ padding: "8px" }}>{ratio(a.beta)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
          {/* Correlation matrix */}
          <div style={card()}>
            <div style={sectionTitle}>Correlation Matrix</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr>
                  <th></th>
                  {assets.map((a) => (
                    <th key={a.ticker} style={{ padding: 5, color: "var(--muted)", fontWeight: 500 }}>
                      {a.ticker}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {model.corr.map((row, i) => (
                  <tr key={i}>
                    <td style={{ padding: 5, color: "var(--muted)", fontWeight: 600 }}>{assets[i].ticker}</td>
                    {row.map((c, j) => (
                      <td
                        key={j}
                        style={{
                          padding: 5,
                          textAlign: "center",
                          background: corrColor(c),
                          borderRadius: 4,
                          color: "var(--txt)",
                        }}
                      >
                        {c.toFixed(2)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Efficient frontier */}
          <div style={card()}>
            <div style={sectionTitle}>Efficient Frontier</div>
            <Frontier points={model.points} best={model.best} minVar={model.minVar} assets={model.assetPoints} />
            <div style={{ display: "flex", gap: 14, marginTop: 8, fontSize: 11, color: "var(--muted)" }}>
              <span><span style={{ color: "var(--teal)" }}>●</span> Max Sharpe</span>
              <span><span style={{ color: "var(--blue)" }}>●</span> Min Variance</span>
              <span><span style={{ color: "var(--amber)" }}>●</span> Single asset</span>
            </div>
          </div>
        </div>

        {/* Optimised portfolios */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
          <PortfolioCard title="Max-Sharpe Portfolio" accent="var(--teal)" point={model.best} rf={data.riskFreeAnnual} tickers={assets.map((a) => a.ticker)} />
          <PortfolioCard title="Min-Variance Portfolio" accent="var(--blue)" point={model.minVar} rf={data.riskFreeAnnual} tickers={assets.map((a) => a.ticker)} />
        </div>

        {/* AI decision support framing */}
        <div style={{ ...card({ borderLeft: "3px solid var(--purple)" }), marginBottom: 18 }}>
          <div style={sectionTitle}>AI Decision Support</div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>
            These optimisations are computed deterministically from the return data — Atlas&apos;s AI
            explains <em>why</em> a portfolio sits where it does (diversification, the volatility
            drag of concentrated positions, how correlation lowers portfolio risk below the weighted
            average of its parts) so you can make a performance-based decision. The AI never tells you
            what to buy; it makes the maths legible.
          </p>
        </div>

        <Disclaimer variant="standing" />
      </main>
    </>
  );
}

function Frontier({
  points,
  best,
  minVar,
  assets,
}: {
  points: PortfolioPoint[];
  best: PortfolioPoint;
  minVar: PortfolioPoint;
  assets: { ret: number; vol: number }[];
}) {
  const W = 460;
  const H = 280;
  const pad = 36;

  const vols = [...points.map((p) => p.vol), ...assets.map((a) => a.vol)];
  const rets = [...points.map((p) => p.ret), ...assets.map((a) => a.ret)];
  const minV = Math.min(...vols);
  const maxV = Math.max(...vols);
  const minR = Math.min(...rets);
  const maxR = Math.max(...rets);

  const x = (v: number) => pad + ((v - minV) / (maxV - minV || 1)) * (W - 2 * pad);
  const y = (r: number) => H - pad - ((r - minR) / (maxR - minR || 1)) * (H - 2 * pad);

  const cloud = points.filter((_, i) => i % 8 === 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }}>
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="var(--line)" />
      <line x1={pad} y1={pad} x2={pad} y2={H - pad} stroke="var(--line)" />
      <text x={W / 2} y={H - 6} fill="var(--muted)" fontSize="10" textAnchor="middle">Volatility →</text>
      <text x={12} y={H / 2} fill="var(--muted)" fontSize="10" textAnchor="middle" transform={`rotate(-90 12 ${H / 2})`}>Return →</text>

      {cloud.map((p, i) => (
        <circle key={i} cx={x(p.vol)} cy={y(p.ret)} r={1.6} fill="rgba(138,152,172,0.35)" />
      ))}
      {assets.map((a, i) => (
        <circle key={i} cx={x(a.vol)} cy={y(a.ret)} r={3.5} fill="var(--amber)" />
      ))}
      <circle cx={x(minVar.vol)} cy={y(minVar.ret)} r={5} fill="var(--blue)" stroke="#0c1118" strokeWidth={1} />
      <circle cx={x(best.vol)} cy={y(best.ret)} r={5} fill="var(--teal)" stroke="#0c1118" strokeWidth={1} />
    </svg>
  );
}

function PortfolioCard({
  title,
  accent,
  point,
  rf,
  tickers,
}: {
  title: string;
  accent: string;
  point: PortfolioPoint;
  rf: number;
  tickers: string[];
}) {
  const weights = tickers
    .map((ticker, i) => ({ ticker, w: point.weights[i] }))
    .sort((a, b) => b.w - a.w);

  return (
    <div style={card({ borderLeft: `3px solid ${accent}` })}>
      <div style={sectionTitle}>{title}</div>
      <div style={{ display: "flex", gap: 18, marginBottom: 12, fontSize: 13 }}>
        <div>
          <div style={{ color: "var(--muted)", fontSize: 11 }}>Return</div>
          <div style={{ fontWeight: 700, color: "var(--teal2)" }}>{pct(point.ret)}</div>
        </div>
        <div>
          <div style={{ color: "var(--muted)", fontSize: 11 }}>Volatility</div>
          <div style={{ fontWeight: 700 }}>{pct(point.vol)}</div>
        </div>
        <div>
          <div style={{ color: "var(--muted)", fontSize: 11 }}>Sharpe (rf {pct(rf)})</div>
          <div style={{ fontWeight: 700 }}>{ratio(point.sharpe)}</div>
        </div>
      </div>
      {weights.map((x) => (
        <div key={x.ticker} style={{ display: "flex", alignItems: "center", gap: 8, margin: "5px 0" }}>
          <span style={{ width: 46, fontSize: 12, color: "var(--muted)" }}>{x.ticker}</span>
          <div style={{ flex: 1, height: 7, background: "var(--panel2)", borderRadius: 4, overflow: "hidden" }}>
            <div style={{ width: `${Math.max(0, x.w) * 100}%`, height: "100%", background: accent }} />
          </div>
          <span style={{ width: 44, textAlign: "right", fontSize: 12 }}>{pct(x.w)}</span>
        </div>
      ))}
    </div>
  );
}
