import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import Disclaimer from "@/components/ui/Disclaimer";
import { useTier } from "@/context/TierContext";
import { useState, useEffect } from "react";

interface IpoEntry {
  symbol: string;
  company: string;
  date: string;
  priceRange: string | null;
  exchange: string | null;
}

interface IpoData {
  configured: boolean;
  ipos: IpoEntry[];
}

function card(style?: React.CSSProperties): React.CSSProperties {
  return { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 20, ...style };
}

function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function IpoPage() {
  const { tier } = useTier();
  const [data, setData] = useState<IpoData | null>(null);

  useEffect(() => {
    fetch("/api/ipos")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setData(d); else setData({ configured: false, ipos: [] }); })
      .catch(() => setData({ configured: false, ipos: [] }));
  }, []);

  if (!data) {
    return (
      <>
        <Topbar title="IPO Center" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Loading…</div>
        </main>
      </>
    );
  }

  if (!data.configured) {
    return (
      <>
        <Topbar title="IPO Center" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to your environment to load the live IPO calendar.
            </p>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Topbar title="IPO Center" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
        <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>
          Upcoming IPOs over the next 60 days. Educational analysis only — IPOs carry elevated risk.
        </div>

        {data.ipos.length === 0 ? (
          <div style={{ ...card(), fontSize: 13, color: "var(--muted)" }}>No upcoming IPOs in this window.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {data.ipos.map((ipo, idx) => {
              const hasSymbol = Boolean(ipo.symbol?.trim());
              const inner = (
                <div style={{ ...card(), cursor: hasSymbol ? "pointer" : "default" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: "var(--panel2)", border: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "var(--purple)" }}>
                      {(ipo.symbol || ipo.company).slice(0, 3).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 15 }}>{ipo.company}</span>
                        {ipo.symbol && <span style={{ fontSize: 12, color: "var(--muted)" }}>{ipo.symbol}</span>}
                        <Pill color="purple">Upcoming</Pill>
                      </div>
                      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", fontSize: 13 }}>
                        <div><span style={{ color: "var(--muted)" }}>Price range </span><span style={{ fontWeight: 600 }}>{ipo.priceRange ?? "TBD"}</span></div>
                        <div><span style={{ color: "var(--muted)" }}>Exchange </span><span style={{ fontWeight: 600 }}>{ipo.exchange ?? "—"}</span></div>
                        <div><span style={{ color: "var(--muted)" }}>Date </span><span style={{ fontWeight: 600 }}>{fmtDate(ipo.date)}</span></div>
                      </div>
                      {tier >= 2 && (
                        <div style={{ marginTop: 10, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
                          {ipo.company} ({ipo.symbol || "ticker pending"}) is expected to list{ipo.exchange ? ` on ${ipo.exchange}` : ""} on {fmtDate(ipo.date)}{ipo.priceRange ? ` at an indicative price range of ${ipo.priceRange}` : ", with pricing not yet disclosed"}.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
              return hasSymbol
                ? <a key={`${ipo.symbol}-${ipo.date}-${idx}`} href={`/asset?ticker=${ipo.symbol}`} style={{ textDecoration: "none", color: "inherit", display: "block" }}>{inner}</a>
                : <div key={`${ipo.symbol}-${ipo.date}-${idx}`}>{inner}</div>;
            })}
          </div>
        )}

        {tier >= 3 && (
          <div style={{ marginTop: 22, ...card({ padding: 18 }), borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--purple)", textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 10 }}>Pro — IPO Allocation Note</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Historical data: the median IPO underperforms the S&amp;P 500 by ~15% over the first 3 years post-listing. Lock-up expiry (90–180 days) frequently creates a secondary sell-off. Weight IPO exposure conservatively.
            </p>
          </div>
        )}

        <Disclaimer style={{ marginTop: 16 }} />
      </main>
    </>
  );
}
