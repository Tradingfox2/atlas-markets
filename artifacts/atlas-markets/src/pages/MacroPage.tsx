import { useState, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, ReferenceLine, AreaChart, Area,
} from "recharts";
import Topbar from "@/components/layout/Topbar";
import Disclaimer from "@/components/ui/Disclaimer";

// ─── types ───────────────────────────────────────────────────────────────────

interface MacroData {
  updatedAt: string;
  fedFundsRate: number;
  yields: { label: string; maturity: number; rate: number }[];
  inflation: { cpiYoY: number; corePCE: number; ppiYoY: number };
  labor: { unemploymentRate: number; nfpLastMonth: number; participationRate: number };
  growth: { gdpGrowthAnnualized: number; gdpYoY: number };
  sentiment: { vix: number; dxy: number; wtiCrude: number; goldUsd: number };
  regime: { label: string; description: string; cyclePct: number };
  assetClassOutlook: { name: string; signal: "bullish" | "neutral" | "bearish"; note: string }[];
}

// ─── helpers ─────────────────────────────────────────────────────────────────

const card = (s?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)", border: "1px solid var(--line)",
  borderRadius: "var(--radius)", padding: 18, ...s,
});

const secTitle = (s?: React.CSSProperties): React.CSSProperties => ({
  fontSize: 11, fontWeight: 700, color: "var(--muted)",
  textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14, ...s,
});

function signal(s: "bullish" | "neutral" | "bearish") {
  if (s === "bullish") return { label: "Bullish", color: "var(--teal2)", bg: "rgba(74,222,128,.12)" };
  if (s === "bearish") return { label: "Bearish", color: "var(--red)", bg: "rgba(240,106,106,.12)" };
  return { label: "Neutral", color: "var(--amber)", bg: "rgba(246,183,60,.12)" };
}

function MacroStat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div style={{ flex: "1 1 130px", ...card(), display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: accent ?? "var(--txt)", letterSpacing: "-0.3px", lineHeight: 1.2 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.4 }}>{sub}</div>}
    </div>
  );
}

// ─── yield curve custom tooltip ──────────────────────────────────────────────

function YieldTooltip({ active, payload }: { active?: boolean; payload?: { payload: { label: string; rate: number } }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ fontWeight: 600 }}>{d.label} Treasury</div>
      <div style={{ color: "var(--teal)" }}>{d.rate.toFixed(2)}%</div>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function MacroPage() {
  const [data, setData] = useState<MacroData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/macro")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <Topbar title="Macro Intelligence" />
        <main style={{ padding: "22px 26px", flex: 1 }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <Topbar title="Macro Intelligence" />
        <main style={{ padding: "22px 26px", flex: 1 }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Macro data unavailable</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Could not load macro indicators. Check the API server.</p>
          </div>
        </main>
      </>
    );
  }

  const spread10y2y = data.yields.find((y) => y.maturity === 10)!.rate - data.yields.find((y) => y.maturity === 2)!.rate;
  const curveColor = spread10y2y >= 0.25 ? "var(--teal)" : spread10y2y >= 0 ? "var(--amber)" : "var(--red)";
  const curveLabel = spread10y2y >= 0.25 ? "Normal (steepening)" : spread10y2y >= 0 ? "Flat" : "Inverted";

  return (
    <>
      <Topbar title="Macro Intelligence" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>

        {/* ── regime banner ── */}
        <div style={{ ...card({ marginBottom: 18, borderLeft: "3px solid var(--teal)", background: "linear-gradient(90deg, rgba(45,212,191,.07) 0%, var(--panel) 60%)" }) }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 4 }}>Market Regime</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, color: "var(--teal)" }}>{data.regime.label}</div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7, maxWidth: 700 }}>{data.regime.description}</p>
            </div>
            <div style={{ textAlign: "center", background: "var(--panel2)", borderRadius: 12, padding: "12px 18px", minWidth: 110 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 4 }}>Cycle position</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--teal)" }}>{data.regime.cyclePct}%</div>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>through expansion</div>
            </div>
          </div>
          <div style={{ marginTop: 14, height: 8, background: "var(--panel2)", borderRadius: 4, overflow: "hidden" }}>
            <div style={{ width: `${data.regime.cyclePct}%`, height: "100%", background: "linear-gradient(90deg, var(--teal), var(--blue))", borderRadius: 4 }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 10, color: "var(--muted)" }}>
            <span>Early Expansion</span><span>Mid Cycle</span><span>Late Expansion</span><span>Contraction</span>
          </div>
        </div>

        {/* ── rate + inflation row ── */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <MacroStat label="Fed Funds Rate" value={`${data.fedFundsRate.toFixed(2)}%`} sub="Target rate (upper bound)" accent="var(--blue)" />
          <MacroStat label="CPI Inflation" value={`${data.inflation.cpiYoY.toFixed(1)}%`} sub={`Core PCE: ${data.inflation.corePCE.toFixed(1)}%`} accent={data.inflation.cpiYoY > 3 ? "var(--red)" : data.inflation.cpiYoY > 2 ? "var(--amber)" : "var(--teal)"} />
          <MacroStat label="PPI YoY" value={`${data.inflation.ppiYoY.toFixed(1)}%`} sub="Producer prices" />
          <MacroStat label="Unemployment" value={`${data.labor.unemploymentRate.toFixed(1)}%`} sub={`NFP last month: +${data.labor.nfpLastMonth.toLocaleString()}k`} accent={data.labor.unemploymentRate > 5 ? "var(--red)" : "var(--teal2)"} />
          <MacroStat label="GDP Growth" value={`${data.growth.gdpGrowthAnnualized.toFixed(1)}%`} sub="Annualized QoQ" accent={data.growth.gdpGrowthAnnualized > 0 ? "var(--teal)" : "var(--red)"} />
          <MacroStat label="VIX" value={data.sentiment.vix.toFixed(1)} sub="Fear index" accent={data.sentiment.vix > 30 ? "var(--red)" : data.sentiment.vix > 20 ? "var(--amber)" : "var(--teal2)"} />
        </div>

        {/* ── commodity & dollar row ── */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <MacroStat label="DXY (Dollar)" value={data.sentiment.dxy.toFixed(1)} sub="U.S. Dollar Index" />
          <MacroStat label="WTI Crude Oil" value={`$${data.sentiment.wtiCrude.toFixed(2)}`} sub="Barrel" />
          <MacroStat label="Gold" value={`$${data.sentiment.goldUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} sub="Per troy ounce" accent="var(--amber)" />
          <MacroStat label="10Y–2Y Spread" value={`${spread10y2y >= 0 ? "+" : ""}${(spread10y2y * 100).toFixed(0)} bps`} sub={curveLabel} accent={curveColor} />
        </div>

        {/* ── yield curve ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18, marginBottom: 18 }}>
          <div style={card()}>
            <div style={secTitle()}>U.S. Treasury Yield Curve</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 14 }}>
              Spread: <span style={{ color: curveColor, fontWeight: 600 }}>{spread10y2y >= 0 ? "+" : ""}{(spread10y2y * 100).toFixed(0)} bps (10Y–2Y)</span> · {curveLabel}
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.yields} margin={{ top: 4, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="yieldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.05)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                <YAxis domain={["auto", "auto"]} tickFormatter={(v) => `${v.toFixed(1)}%`} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={42} />
                <ReTooltip content={<YieldTooltip />} />
                <ReferenceLine y={data.fedFundsRate} stroke="rgba(246,183,60,.5)" strokeDasharray="4 4" label={{ value: "Fed Rate", fill: "#f6b73c", fontSize: 10, position: "insideTopRight" }} />
                <Area type="monotone" dataKey="rate" stroke="#2dd4bf" strokeWidth={2} fill="url(#yieldGrad)" dot={{ fill: "#2dd4bf", r: 3 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* macro calendar / data points */}
          <div style={card()}>
            <div style={secTitle()}>Key Data Points</div>
            {[
              { label: "Core PCE Target", actual: `${data.inflation.corePCE.toFixed(1)}%`, target: "2.0%", beat: data.inflation.corePCE <= 2.5 },
              { label: "Full Employment", actual: `${data.labor.unemploymentRate.toFixed(1)}%`, target: "~4.0%", beat: data.labor.unemploymentRate <= 4.2 },
              { label: "Labor Participation", actual: `${data.labor.participationRate.toFixed(1)}%`, target: "~62.5%", beat: data.labor.participationRate >= 62 },
              { label: "GDP (annualized)", actual: `${data.growth.gdpGrowthAnnualized.toFixed(1)}%`, target: ">2.0%", beat: data.growth.gdpGrowthAnnualized >= 2 },
              { label: "Fed Neutral Rate", actual: `${data.fedFundsRate.toFixed(2)}%`, target: "est. ~3.0%", beat: false },
              { label: "VIX calm zone", actual: data.sentiment.vix.toFixed(1), target: "<20", beat: data.sentiment.vix < 20 },
            ].map((row) => (
              <div key={row.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--line)", fontSize: 12 }}>
                <span style={{ color: "var(--muted)", flex: 1 }}>{row.label}</span>
                <span style={{ fontWeight: 600, marginRight: 10 }}>{row.actual}</span>
                <span style={{ fontSize: 10, color: row.beat ? "var(--teal2)" : "var(--amber)", background: row.beat ? "rgba(74,222,128,.1)" : "rgba(246,183,60,.1)", borderRadius: 4, padding: "2px 7px", whiteSpace: "nowrap" }}>
                  {row.beat ? "✓" : "~"} {row.target}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── asset class outlook ── */}
        <div style={{ ...card(), marginBottom: 18 }}>
          <div style={secTitle()}>Asset Class Outlook (Macro-Driven)</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
            {data.assetClassOutlook.map((ac) => {
              const s = signal(ac.signal);
              return (
                <div key={ac.name} style={{ background: "var(--panel2)", borderRadius: 10, padding: "12px 14px", borderLeft: `3px solid ${s.color}` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{ac.name}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: s.color, background: s.bg, borderRadius: 4, padding: "2px 8px" }}>{s.label}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: "var(--muted)", lineHeight: 1.6 }}>{ac.note}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── fed rate context ── */}
        <div style={{ ...card({ borderLeft: "3px solid var(--blue)" }), marginBottom: 18 }}>
          <div style={secTitle()}>Fed Policy Context</div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.8 }}>
            The Federal Reserve holds the target rate at <strong style={{ color: "var(--txt)" }}>{data.fedFundsRate.toFixed(2)}%</strong> — above the estimated neutral rate of ~3.0% — maintaining a mildly restrictive stance while inflation continues its descent toward the 2% mandate. Core PCE at <strong style={{ color: "var(--txt)" }}>{data.inflation.corePCE.toFixed(1)}%</strong> confirms progress but warrants patience. The labor market, with unemployment at <strong style={{ color: "var(--txt)" }}>{data.labor.unemploymentRate.toFixed(1)}%</strong>, supports a "higher-for-longer" posture absent a sharp growth deterioration. Market pricing implies <strong style={{ color: "var(--teal)" }}>1–2 cuts</strong> in the next 12 months, contingent on continued disinflation. Duration risk is asymmetric: bonds benefit from cuts, equities remain supported so long as growth holds above stall speed (~1.5%).
          </p>
        </div>

        <div style={{ marginBottom: 8, fontSize: 11, color: "var(--muted)" }}>
          Data sourced from Federal Reserve, BLS, BEA, U.S. Treasury, EIA. Last updated: {new Date(data.updatedAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}.
        </div>
        <Disclaimer variant="standing" />
      </main>
    </>
  );
}
