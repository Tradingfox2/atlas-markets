import { useState, useEffect, useCallback } from "react";
import {
  PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine,
} from "recharts";
import Topbar from "@/components/layout/Topbar";
import Disclaimer from "@/components/ui/Disclaimer";
import {
  getPositions, addPosition, removePosition, updatePosition,
  calcSummary, calcSectorAllocation, growthProjection,
  type Position,
} from "@/lib/portfolio";

// ─── colors ──────────────────────────────────────────────────────────────────

const SECTOR_COLORS: Record<string, string> = {
  Technology: "#2dd4bf",
  Healthcare: "#4f9cf9",
  Financials: "#a78bfa",
  Energy: "#f6b73c",
  "Consumer Discretionary": "#4ade80",
  "Consumer Staples": "#fb923c",
  Industrials: "#60a5fa",
  Materials: "#e879f9",
  Utilities: "#34d399",
  "Real Estate": "#f87171",
  "Communication Services": "#818cf8",
  Other: "#6b7280",
};

const PALETTE = Object.values(SECTOR_COLORS);

function sectorColor(sector: string): string {
  return SECTOR_COLORS[sector] ?? "#6b7280";
}

const SECTORS = Object.keys(SECTOR_COLORS);

// ─── helpers ─────────────────────────────────────────────────────────────────

const card = (s?: React.CSSProperties): React.CSSProperties => ({
  background: "var(--panel)", border: "1px solid var(--line)",
  borderRadius: "var(--radius)", padding: 18, ...s,
});

const secTitle = (s?: React.CSSProperties): React.CSSProperties => ({
  fontSize: 11, fontWeight: 700, color: "var(--muted)",
  textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 14, ...s,
});

const inputSt: React.CSSProperties = {
  background: "var(--panel2)", border: "1px solid var(--line)",
  borderRadius: 8, color: "var(--txt)", fontSize: 13, padding: "8px 10px",
  width: "100%",
};

function fmt$(n: number, dec = 2): string {
  if (!Number.isFinite(n)) return "—";
  const s = Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return `${n < 0 ? "-" : ""}$${s}`;
}
function fmtPct(n: number, sign = true): string {
  if (!Number.isFinite(n)) return "—";
  return `${sign && n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
}
function pnlColor(n: number): string {
  return n > 0 ? "var(--teal2)" : n < 0 ? "var(--red)" : "var(--muted)";
}

// ─── stat card ───────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div style={{ flex: "1 1 140px", ...card(), display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: accent ?? "var(--txt)", letterSpacing: "-0.5px", lineHeight: 1.15 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--muted)" }}>{sub}</div>}
    </div>
  );
}

// ─── add position form ───────────────────────────────────────────────────────

const EMPTY_FORM = { ticker: "", name: "", shares: "", avgCost: "", sector: "Technology", addedAt: new Date().toISOString().split("T")[0], notes: "" };

function AddForm({ onAdd }: { onAdd: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(EMPTY_FORM);
  const [err, setErr] = useState<string | null>(null);

  function set(k: keyof typeof EMPTY_FORM, v: string) { setF((p) => ({ ...p, [k]: v })); }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const shares = parseFloat(f.shares);
    const avgCost = parseFloat(f.avgCost);
    if (!f.ticker.trim()) { setErr("Ticker is required."); return; }
    if (!Number.isFinite(shares) || shares <= 0) { setErr("Shares must be a positive number."); return; }
    if (!Number.isFinite(avgCost) || avgCost <= 0) { setErr("Buy price must be a positive number."); return; }
    addPosition({ ticker: f.ticker.trim().toUpperCase(), name: f.name.trim() || f.ticker.trim().toUpperCase(), shares, avgCost, sector: f.sector, addedAt: f.addedAt, notes: f.notes.trim() || undefined });
    setF(EMPTY_FORM);
    setErr(null);
    onAdd();
  }

  const row: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 4, flex: "1 1 130px", minWidth: 0 };
  const label: React.CSSProperties = { fontSize: 11, color: "var(--muted)" };

  return (
    <div style={card({ marginBottom: 18 })}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: open ? 18 : 0, cursor: "pointer" }} onClick={() => setOpen((o) => !o)}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>+ Add Position</div>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>{open ? "▲ collapse" : "▼ expand"}</span>
      </div>
      {open && (
        <form onSubmit={submit}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
            <div style={row}><label style={label}>Ticker *</label><input style={inputSt} placeholder="AAPL" value={f.ticker} onChange={(e) => set("ticker", e.target.value.toUpperCase())} /></div>
            <div style={{ ...row, flex: "2 1 200px" }}><label style={label}>Company name</label><input style={inputSt} placeholder="Apple Inc." value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div style={row}><label style={label}>Shares *</label><input style={inputSt} type="number" min="0.0001" step="any" placeholder="10" value={f.shares} onChange={(e) => set("shares", e.target.value)} /></div>
            <div style={row}><label style={label}>Avg buy price *</label><input style={inputSt} type="number" min="0.0001" step="any" placeholder="150.00" value={f.avgCost} onChange={(e) => set("avgCost", e.target.value)} /></div>
            <div style={row}>
              <label style={label}>Sector</label>
              <select style={{ ...inputSt, cursor: "pointer" }} value={f.sector} onChange={(e) => set("sector", e.target.value)}>
                {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={row}><label style={label}>Date added</label><input style={inputSt} type="date" value={f.addedAt} onChange={(e) => set("addedAt", e.target.value)} /></div>
            <div style={{ ...row, flex: "3 1 300px" }}><label style={label}>Notes (optional)</label><input style={inputSt} placeholder="e.g. Long-term hold, DRIP" value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
          </div>
          {err && <div style={{ fontSize: 12, color: "var(--red)", marginBottom: 10 }}>{err}</div>}
          <button type="submit" style={{ padding: "9px 22px", background: "var(--teal)", color: "var(--bg)", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            Add to Portfolio
          </button>
        </form>
      )}
    </div>
  );
}

// ─── custom pie tooltip ──────────────────────────────────────────────────────

function PieTooltipContent({ active, payload }: { active?: boolean; payload?: { name: string; value: number; payload: { pct: number } }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
      <div style={{ fontWeight: 600, color: sectorColor(d.name) }}>{d.name}</div>
      <div style={{ color: "var(--muted)" }}>{fmt$(d.value)} · {d.payload.pct.toFixed(1)}%</div>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function PortfolioPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [pricesFetching, setPricesFetching] = useState(false);
  const [pricesStale, setPricesStale] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState("");

  const reload = useCallback(() => {
    setPositions(getPositions());
  }, []);

  useEffect(() => { reload(); }, [reload]);

  useEffect(() => {
    if (positions.length === 0) return;
    const tickers = [...new Set(positions.map((p) => p.ticker))];
    setPricesFetching(true);
    Promise.all(
      tickers.map((t) =>
        fetch(`/api/quote/${t}`)
          .then((r) => r.ok ? r.json() : null)
          .then((d) => d ? { ticker: t, price: d.price as number } : null)
          .catch(() => null)
      )
    ).then((results) => {
      const map: Record<string, number> = {};
      let anyFailed = false;
      for (const r of results) {
        if (r && Number.isFinite(r.price)) map[r.ticker] = r.price;
        else anyFailed = true;
      }
      setPrices(map);
      setPricesStale(anyFailed);
      setPricesFetching(false);
    });
  }, [positions]);

  const summary = calcSummary(positions, prices);
  const sectors = calcSectorAllocation(positions, prices);

  const pnlByPos = positions.map((p) => {
    const price = prices[p.ticker] ?? p.avgCost;
    const cost = p.avgCost * p.shares;
    const val = price * p.shares;
    const pnl = val - cost;
    const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
    const allocation = summary.totalValue > 0 ? (val / summary.totalValue) * 100 : 0;
    return { ...p, price, cost, val, pnl, pnlPct, allocation };
  }).sort((a, b) => b.val - a.val);

  const projections = [
    { label: "Conservative", rate: 0.06, color: "var(--blue)" },
    { label: "Moderate", rate: 0.08, color: "var(--teal)" },
    { label: "Growth", rate: 0.12, color: "var(--teal2)" },
  ];

  function saveNotes(id: string) {
    updatePosition(id, { notes: editNotes });
    setEditId(null);
    reload();
  }

  return (
    <>
      <Topbar title="Portfolio" />
      <main style={{ padding: "22px 26px", flex: 1, overflowY: "auto" }}>

        {/* ── summary cards ── */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
          <StatCard label="Portfolio Value" value={fmt$(summary.totalValue)} sub={`Cost basis: ${fmt$(summary.totalCost)}`} accent="var(--txt)" />
          <StatCard
            label="Total P&L"
            value={fmt$(summary.totalPnL)}
            sub={`${fmtPct(summary.totalPnLPct)} unrealized`}
            accent={pnlColor(summary.totalPnL)}
          />
          <StatCard label="Positions" value={String(summary.positionCount)} sub={`${summary.sectorCount} sector${summary.sectorCount !== 1 ? "s" : ""}`} />
          <StatCard label="Diversification" value={`${summary.diversificationScore}/100`} sub={summary.topHolding ? `Largest: ${summary.topHolding} (${summary.topHoldingPct.toFixed(1)}%)` : "—"} accent={summary.diversificationScore >= 70 ? "var(--teal)" : summary.diversificationScore >= 45 ? "var(--amber)" : "var(--red)"} />
        </div>

        {pricesFetching && (
          <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>Fetching live prices…</div>
        )}
        {!pricesFetching && pricesStale && positions.length > 0 && (
          <div style={{ fontSize: 12, color: "var(--amber)", marginBottom: 12, background: "rgba(246,183,60,.08)", border: "1px solid rgba(246,183,60,.25)", borderRadius: 8, padding: "8px 12px" }}>
            ⚠ Some live prices unavailable (FMP quota). P&L shown at cost basis for missing tickers.
          </div>
        )}

        {positions.length === 0 ? (
          <>
            <div style={{ ...card({ marginBottom: 18, borderLeft: "3px solid var(--teal)", textAlign: "center", padding: "40px 24px" }) }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>📊</div>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Start building your portfolio</div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7, maxWidth: 480, marginLeft: "auto", marginRight: "auto" }}>
                Add your stock positions below. Atlas will track P&L, sector allocation, concentration risk, and project your long-term growth — all saved locally in your browser.
              </p>
            </div>
            <AddForm onAdd={reload} />
          </>
        ) : (
          <>
            {/* ── charts row ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 18, marginBottom: 18 }}>
              {/* sector allocation */}
              <div style={card()}>
                <div style={secTitle()}>Sector Allocation</div>
                <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie data={sectors} dataKey="value" innerRadius={52} outerRadius={80} paddingAngle={2} strokeWidth={0}>
                        {sectors.map((s, i) => (
                          <Cell key={s.name} fill={sectorColor(s.name) || PALETTE[i % PALETTE.length]} />
                        ))}
                      </Pie>
                      <ReTooltip content={<PieTooltipContent />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1 }}>
                    {sectors.map((s) => (
                      <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                        <div style={{ width: 10, height: 10, borderRadius: 2, background: sectorColor(s.name), flexShrink: 0 }} />
                        <span style={{ fontSize: 12, flex: 1, color: "var(--txt)" }}>{s.name}</span>
                        <span style={{ fontSize: 12, color: "var(--muted)", minWidth: 38, textAlign: "right" }}>{s.pct.toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* risk + projections */}
              <div style={card()}>
                <div style={secTitle()}>Risk Profile &amp; Projections</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
                  {[
                    { label: "Concentration", value: summary.topHolding ? `${summary.topHoldingPct.toFixed(1)}% ${summary.topHolding}` : "—" },
                    { label: "Sectors", value: String(summary.sectorCount) },
                    { label: "Positions", value: String(summary.positionCount) },
                    { label: "Avg position", value: summary.positionCount > 0 ? fmt$(summary.totalValue / summary.positionCount, 0) : "—" },
                  ].map((m) => (
                    <div key={m.label} style={{ background: "var(--panel2)", borderRadius: 8, padding: "9px 12px" }}>
                      <div style={{ fontSize: 10, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{m.label}</div>
                      <div style={{ fontSize: 14, fontWeight: 700, marginTop: 3 }}>{m.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>Growth projections (compounded)</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "4px 6px", color: "var(--muted)", fontWeight: 500 }}>Scenario</th>
                      <th style={{ textAlign: "right", padding: "4px 6px", color: "var(--muted)", fontWeight: 500 }}>5 yr</th>
                      <th style={{ textAlign: "right", padding: "4px 6px", color: "var(--muted)", fontWeight: 500 }}>10 yr</th>
                      <th style={{ textAlign: "right", padding: "4px 6px", color: "var(--muted)", fontWeight: 500 }}>20 yr</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projections.map((pr) => (
                      <tr key={pr.label} style={{ borderTop: "1px solid var(--line)" }}>
                        <td style={{ padding: "5px 6px", color: pr.color, fontWeight: 600 }}>{pr.label} ({(pr.rate * 100).toFixed(0)}%)</td>
                        <td style={{ padding: "5px 6px", textAlign: "right" }}>{fmt$(growthProjection(summary.totalValue, pr.rate, 5), 0)}</td>
                        <td style={{ padding: "5px 6px", textAlign: "right" }}>{fmt$(growthProjection(summary.totalValue, pr.rate, 10), 0)}</td>
                        <td style={{ padding: "5px 6px", textAlign: "right" }}>{fmt$(growthProjection(summary.totalValue, pr.rate, 20), 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── P&L bar chart ── */}
            <div style={{ ...card(), marginBottom: 18 }}>
              <div style={secTitle()}>Unrealized P&L by Position</div>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={pnlByPos} margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.06)" />
                  <XAxis dataKey="ticker" tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(0)}%`} tick={{ fontSize: 11, fill: "var(--muted)" }} axisLine={false} tickLine={false} width={48} />
                  <ReTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as typeof pnlByPos[0];
                      return (
                        <div style={{ background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 8, padding: "8px 12px", fontSize: 12 }}>
                          <div style={{ fontWeight: 700, marginBottom: 4 }}>{d.ticker} · {d.name}</div>
                          <div>P&L: <span style={{ color: pnlColor(d.pnl), fontWeight: 600 }}>{fmt$(d.pnl)} ({fmtPct(d.pnlPct)})</span></div>
                          <div style={{ color: "var(--muted)" }}>Value: {fmt$(d.val)} · Cost: {fmt$(d.cost)}</div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine y={0} stroke="rgba(255,255,255,.15)" />
                  <Bar dataKey="pnlPct" radius={[3, 3, 0, 0]}>
                    {pnlByPos.map((p) => (
                      <Cell key={p.ticker} fill={p.pnl >= 0 ? "var(--teal)" : "var(--red)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* ── add form ── */}
            <AddForm onAdd={reload} />

            {/* ── positions table ── */}
            <div style={card({ padding: 0, overflow: "hidden", marginBottom: 18 })}>
              <div style={{ padding: "14px 18px 10px", ...secTitle({ marginBottom: 0 }) }}>Positions</div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      {["Ticker / Name", "Sector", "Shares", "Avg Cost", "Price", "Market Value", "P&L", "Alloc %", ""].map((h) => (
                        <th key={h} style={{ padding: "8px 12px", textAlign: h === "Ticker / Name" || h === "Sector" ? "left" : "right", fontSize: 11, fontWeight: 500, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.4px", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pnlByPos.map((p) => (
                      <>
                        <tr key={p.id} style={{ borderBottom: "1px solid var(--line)" }}>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ fontWeight: 700 }}>{p.ticker}</div>
                            <div style={{ fontSize: 11, color: "var(--muted)", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontSize: 11, background: `${sectorColor(p.sector)}22`, color: sectorColor(p.sector), border: `1px solid ${sectorColor(p.sector)}44`, borderRadius: 4, padding: "2px 7px", whiteSpace: "nowrap" }}>{p.sector}</span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>{p.shares.toLocaleString()}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "var(--muted)" }}>{fmt$(p.avgCost)}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            {prices[p.ticker] ? fmt$(p.price) : <span style={{ color: "var(--muted)" }}>—</span>}
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600 }}>{fmt$(p.val)}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <span style={{ color: pnlColor(p.pnl), fontWeight: 600 }}>{fmt$(p.pnl)}</span>
                            <br />
                            <span style={{ fontSize: 11, color: pnlColor(p.pnl) }}>{fmtPct(p.pnlPct)}</span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "var(--muted)" }}>{p.allocation.toFixed(1)}%</td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                              <button onClick={() => { setEditId(editId === p.id ? null : p.id); setEditNotes(p.notes ?? ""); }} style={{ background: "transparent", border: "1px solid var(--line)", color: "var(--muted)", borderRadius: 6, fontSize: 11, padding: "4px 8px", cursor: "pointer" }}>
                                {editId === p.id ? "close" : "notes"}
                              </button>
                              <button onClick={() => { removePosition(p.id); reload(); }} style={{ background: "transparent", border: "1px solid rgba(240,106,106,.3)", color: "var(--red)", borderRadius: 6, fontSize: 11, padding: "4px 8px", cursor: "pointer" }}>✕</button>
                            </div>
                          </td>
                        </tr>
                        {editId === p.id && (
                          <tr key={`notes-${p.id}`} style={{ background: "var(--panel2)", borderBottom: "1px solid var(--line)" }}>
                            <td colSpan={9} style={{ padding: "10px 12px" }}>
                              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Trade notes, thesis, target price…" style={{ ...inputSt, flex: 1 }} />
                                <button onClick={() => saveNotes(p.id)} style={{ padding: "8px 14px", background: "var(--teal)", color: "var(--bg)", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}>Save</button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <Disclaimer variant="standing" style={{ marginTop: 8 }} />
      </main>
    </>
  );
}
