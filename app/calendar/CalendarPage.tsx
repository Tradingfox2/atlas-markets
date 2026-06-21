"use client";

import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import type { CalendarData } from "./page";

function card(style?: React.CSSProperties): React.CSSProperties {
  return {
    background: "var(--panel)",
    border: "1px solid var(--line)",
    borderRadius: "var(--radius)",
    ...style,
  };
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

export default function CalendarPage({ data }: { data: CalendarData }) {
  const { tier } = useTier();

  if (!data.configured) {
    return (
      <>
        <Topbar title="Calendar" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card({ padding: 18 }), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to <code>.env.local</code> and restart the dev server to
              load the live earnings and IPO calendar.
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
    ...data.earnings.map(
      (e): Row => ({ kind: "earnings", symbol: e.symbol, date: e.date, eps: e.epsEstimated, rev: e.revenueEstimated })
    ),
    ...data.ipos.map(
      (i): Row => ({ kind: "ipo", symbol: i.symbol, date: i.date, company: i.company, range: i.priceRange, exchange: i.exchange })
    ),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const summaryTiles: { label: string; value: number }[] = [
    { label: "Earnings", value: earningsCount },
    { label: "IPOs", value: ipoCount },
    { label: "With estimates", value: withEstimate },
  ];

  return (
    <>
      <Topbar title="Calendar" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>
          {fmtDate(data.rangeFrom)} – {fmtDate(data.rangeTo)} — upcoming earnings &amp; IPOs
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 22 }}>
          {summaryTiles.map((t) => (
            <div key={t.label} style={{ ...card({ padding: 16 }), textAlign: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{t.value}</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>{t.label}</div>
            </div>
          ))}
        </div>

        {rows.length === 0 ? (
          <div style={{ ...card({ padding: 18 }), fontSize: 13, color: "var(--muted)" }}>
            No earnings or IPO events in this window.
          </div>
        ) : (
          <div style={card()}>
            {rows.map((ev, i) => (
              <div
                key={`${ev.kind}-${ev.symbol}-${i}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: "13px 18px",
                  borderBottom: i < rows.length - 1 ? "1px solid var(--line)" : "none",
                }}
              >
                <div
                  style={{
                    width: 52,
                    textAlign: "center",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--muted)",
                    flexShrink: 0,
                  }}
                >
                  {fmtDate(ev.date)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {ev.kind === "ipo" ? ev.company : ev.symbol}
                    {ev.kind === "ipo" && (
                      <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 400, marginLeft: 8 }}>
                        {ev.symbol}
                      </span>
                    )}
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
                        ) : (
                          "No analyst estimates available"
                        )
                      ) : (
                        <>
                          {ev.range ? `Price range ${ev.range}` : "Price range TBD"}
                          {ev.exchange ? ` · ${ev.exchange}` : ""}
                        </>
                      )}
                    </div>
                  )}
                </div>
                <Pill color={ev.kind === "ipo" ? "purple" : "blue"}>
                  {ev.kind === "ipo" ? "IPO" : "Earnings"}
                </Pill>
              </div>
            ))}
          </div>
        )}

        {tier >= 3 && (
          <div
            style={{
              marginTop: 18,
              ...card(),
              borderLeft: "3px solid var(--purple)",
              padding: 18,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "var(--purple)",
                textTransform: "uppercase",
                letterSpacing: "0.8px",
                marginBottom: 10,
              }}
            >
              Pro — Calendar Breadth
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              {earningsCount} companies report earnings and {ipoCount} IPOs price between{" "}
              {fmtDate(data.rangeFrom)} and {fmtDate(data.rangeTo)}.{" "}
              {withEstimate} of the {earningsCount} earnings events carry published analyst estimates.
              {earningsCount > 0 &&
                ` Earnings clusters can drive single-name and sector volatility; size positions accordingly around report dates.`}
            </p>
          </div>
        )}

        <Disclaimer style={{ marginTop: 16 }} />
      </main>
    </>
  );
}
