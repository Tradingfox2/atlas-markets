import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import { useState, useEffect } from "react";

interface EarningsEvent {
  symbol: string;
  date: string;
  epsEstimated: number | null;
  revenueEstimated: number | null;
}

interface IpoEvent {
  symbol: string;
  company: string;
  date: string;
  priceRange: string | null;
  exchange: string | null;
}

interface CalendarData {
  configured: boolean;
  rangeFrom: string;
  rangeTo: string;
  earnings: EarningsEvent[];
  ipos: IpoEvent[];
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", ...style };
}

function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function fmtRevenue(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${v.toLocaleString()}`;
}

type Row =
  | { kind: "earnings"; symbol: string; date: string; eps: number | null; rev: number | null }
  | { kind: "ipo"; symbol: string; date: string; company: string; range: string | null; exchange: string | null };

export default function CalendarPage() {
  const { tier } = useTier();
  const [data, setData] = useState<CalendarData | null>(null);

  useEffect(() => {
    fetch("/api/calendar")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); else setData({ configured: false, rangeFrom: "", rangeTo: "", earnings: [], ipos: [] }); })
      .catch(() => setData({ configured: false, rangeFrom: "", rangeTo: "", earnings: [], ipos: [] }));
  }, []);

  if (!data) {
    return (
      <>
        <Topbar title="Calendar" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  if (!data.configured) {
    return (
      <>
        <Topbar title="Calendar" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card({ padding: 18 }), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to your environment to load the live earnings and IPO calendar.
            </p>
          </div>
        </main>
      </>
    );
  }

  const earningsCount = data.earnings.length;
  const ipoCount = data.ipos.length;
  const withEstimate = data.earnings.filter((e) => e.epsEstimated != null || e.revenueEstimated != null).length;

  const rows: Row[] = [
    ...data.earnings.map((e): Row => ({ kind: "earnings", symbol: e.symbol, date: e.date, eps: e.epsEstimated, rev: e.revenueEstimated })),
    ...data.ipos.map((i): Row => ({ kind: "ipo", symbol: i.symbol, date: i.date, company: i.company, range: i.priceRange, exchange: i.exchange })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <Topbar title="Calendar" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>
          {fmtDate(data.rangeFrom)} – {fmtDate(data.rangeTo)} — upcoming earnings &amp; IPOs
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 22 }}>
          {[{ label: "Earnings", value: earningsCount }, { label: "IPOs", value: ipoCount }, { label: "With estimates", value: withEstimate }].map((t) => (
            <div key={t.label} style={{ ...card({ padding: 16 }), textAlign: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{t.value}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>{t.label}</div>
            </div>
          ))}
        </div>

        {rows.length === 0 ? (
          <div style={{ ...card({ padding: 18 }), fontSize: 13, color: "var(--muted)" }}>No earnings or IPO events in this window.</div>
        ) : (
          <div style={card()}>
            {rows.map((ev, i) => {
              const linkTicker = ev.symbol && !ev.symbol.startsWith("^") ? ev.symbol : null;
              const inner = (
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 18px", borderBottom: i < rows.length - 1 ? "1px solid var(--line)" : "none", cursor: linkTicker ? "pointer" : "default" }}>
                  <div style={{ width: 52, textAlign: "center", fontSize: 12, fontWeight: 600, color: "var(--muted)", flexShrink: 0 }}>{fmtDate(ev.date)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {ev.kind === "ipo" ? ev.company : ev.symbol}
                      {ev.kind === "ipo" && ev.symbol && <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 400, marginLeft: 8 }}>{ev.symbol}</span>}
                    </div>
                    {tier >= 2 && (
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                        {ev.kind === "earnings" ? (
                          ev.eps != null || ev.rev != null ? (
                            <>
                              {ev.eps != null && <>Est. EPS {ev.eps.toFixed(2)}</>}
                              {ev.eps != null && ev.rev != null && " · "}
                              {ev.rev != null && <>Est. revenue {fmtRevenue(ev.rev)}</>}
                            </>
                          ) : "No analyst estimates available"
                        ) : (
                          <>{ev.range ? `Price range ${ev.range}` : "Price range TBD"}{ev.exchange ? ` · ${ev.exchange}` : ""}</>
                        )}
                      </div>
                    )}
                  </div>
                  <Pill color={ev.kind === "ipo" ? "purple" : "blue"}>{ev.kind === "ipo" ? "IPO" : "Earnings"}</Pill>
                </div>
              );
              return linkTicker
                ? <a key={`${ev.kind}-${ev.symbol}-${i}`} href={`/asset?ticker=${linkTicker}`} style={{ textDecoration: "none", color: "inherit", display: "block" }}>{inner}</a>
                : <div key={`${ev.kind}-${ev.symbol}-${i}`}>{inner}</div>;
            })}
          </div>
        )}

        {tier >= 3 && (
          <div style={{ marginTop: 18, ...card(), borderLeft: "3px solid var(--purple)", padding: 18 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 10 }}>Pro — Calendar Breadth</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              {earningsCount} companies report earnings and {ipoCount} IPOs price in this window.
              {earningsCount > 0 && ` Earnings clusters can drive single-name and sector volatility; size positions accordingly around report dates.`}
            </p>
          </div>
        )}

        <Disclaimer style={{ marginTop: 16 }} />
      </main>
    </>
  );
}
