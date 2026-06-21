import { Link } from "wouter";
import Topbar from "@/components/layout/Topbar";
import Pill from "@/components/ui/Pill";
import TickerAvatar from "@/components/ui/TickerAvatar";
import { useTier } from "@/context/TierContext";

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

const card = (style?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 18, ...style,
});
const sectionHeader: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, marginBottom: 14, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px",
};
const row: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 12, padding: "10px 4px",
  borderBottom: "1px solid var(--line)", borderRadius: 8, transition: "background 0.1s", cursor: "pointer",
};
const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (q: Quote) => (q.price >= 1000 ? q.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : q.price.toFixed(2));

export default function DashboardPage({ data }: { data: DashboardData }) {
  const { tier } = useTier();

  if (!data.configured) {
    return (
      <>
        <Topbar title="Dashboard" />
        <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>
          <div style={{ ...card(), borderLeft: "3px solid var(--amber)" }}>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>Live data not configured</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Add <code>FMP_API_KEY</code> to your environment to load real market data.
            </p>
          </div>
        </main>
      </>
    );
  }

  const rightLabel =
    data.watchlistSource === "user" ? "My Watchlist" :
    data.watchlistSource === "losers" ? "Top Losers" : "Most Active";

  const rightColor = data.watchlistSource === "losers" ? "var(--red)" : "var(--blue)";

  const vix = data.indices.find((i) => i.symbol.includes("VIX"));
  const sp = data.indices.find((i) => i.symbol.includes("GSPC"));
  const nasdaq = data.indices.find((i) => i.symbol.includes("IXIC"));

  return (
    <>
      <Topbar title="Dashboard" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>

        {data.indices.length > 0 && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
            {data.indices.map((idx) => (
              <div key={idx.symbol} style={{ flex: "1 1 150px", ...card() }}>
                <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 6 }}>{idx.name}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{priceStr(idx)}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: idx.changePct >= 0 ? "var(--teal2)" : "var(--red)", marginTop: 3 }}>
                  {pctStr(idx.changePct)}
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          <div style={card()}>
            <div style={sectionHeader}>Top Gainers</div>
            {data.hot.length === 0 && <div style={{ fontSize: 13, color: "var(--muted)" }}>Unavailable.</div>}
            {data.hot.map((a) => (
              <Link key={a.symbol} href={`/asset?ticker=${a.symbol}`} style={{ ...row, textDecoration: "none", color: "inherit" }}>
                <TickerAvatar ticker={a.symbol} iconColor="var(--teal)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.symbol}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>${priceStr(a)}</div>
                  <Pill color={a.changePct >= 0 ? "teal" : "red"}>{pctStr(a.changePct)}</Pill>
                </div>
              </Link>
            ))}
          </div>

          <div style={card()}>
            <div style={{ ...sectionHeader, color: data.watchlistSource === "user" ? "var(--teal)" : "var(--muted)" }}>{rightLabel}</div>
            {data.watchlist.length === 0 && <div style={{ fontSize: 13, color: "var(--muted)" }}>No data available.</div>}
            {data.watchlist.map((a) => (
              <Link key={a.symbol} href={`/asset?ticker=${a.symbol}`} style={{ ...row, textDecoration: "none", color: "inherit" }}>
                <TickerAvatar ticker={a.symbol} iconColor={rightColor} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{a.symbol}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>${priceStr(a)}</div>
                  <Pill color={a.changePct >= 0 ? "teal" : "red"}>{pctStr(a.changePct)}</Pill>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {tier >= 2 && data.hot.length > 0 && (
          <div style={{ ...card({ marginTop: 18 }), borderLeft: "3px solid var(--teal)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--teal)", marginBottom: 6 }}>INFORM INSIGHT</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              Today's top gainer is <strong style={{ color: "var(--txt)" }}>{data.hot[0].symbol}</strong> at {pctStr(data.hot[0].changePct)}.
              {data.losers && data.losers.length > 0 && <> Largest decliner: <strong style={{ color: "var(--txt)" }}>{data.losers[0].symbol}</strong> {pctStr(data.losers[0].changePct)}.</>}
            </p>
          </div>
        )}

        {tier >= 3 && (sp || vix) && (
          <div style={{ ...card({ marginTop: 12 }), borderLeft: "3px solid var(--purple)" }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--purple)", marginBottom: 6 }}>PRO SIGNAL</div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
              {sp && <>S&amp;P 500 {pctStr(sp.changePct)} today. </>}
              {nasdaq && <>Nasdaq {pctStr(nasdaq.changePct)}. </>}
              {vix && <>VIX at {vix.price.toFixed(1)} — {vix.price < 15 ? "low volatility" : vix.price > 25 ? "elevated fear" : "moderate volatility"}.</>}
            </p>
          </div>
        )}
      </main>
    </>
  );
}
