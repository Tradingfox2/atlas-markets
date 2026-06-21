export interface Position {
  id: string;
  ticker: string;
  name: string;
  shares: number;
  avgCost: number;
  sector: string;
  addedAt: string;
  notes?: string;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  totalPnL: number;
  totalPnLPct: number;
  positionCount: number;
  topHolding: string | null;
  topHoldingPct: number;
  diversificationScore: number;
  sectorCount: number;
}

export interface SectorSlice {
  name: string;
  value: number;
  pct: number;
}

const STORAGE_KEY = "atlas_portfolio_v1";

export function getPositions(): Position[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Position[]) : [];
  } catch {
    return [];
  }
}

export function savePositions(positions: Position[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
}

export function addPosition(pos: Omit<Position, "id">): Position {
  const positions = getPositions();
  const newPos: Position = { ...pos, id: crypto.randomUUID() };
  positions.push(newPos);
  savePositions(positions);
  return newPos;
}

export function removePosition(id: string): void {
  savePositions(getPositions().filter((p) => p.id !== id));
}

export function updatePosition(id: string, updates: Partial<Omit<Position, "id">>): void {
  savePositions(getPositions().map((p) => (p.id === id ? { ...p, ...updates } : p)));
}

export function calcSummary(positions: Position[], prices: Record<string, number>): PortfolioSummary {
  if (positions.length === 0) {
    return { totalValue: 0, totalCost: 0, totalPnL: 0, totalPnLPct: 0, positionCount: 0, topHolding: null, topHoldingPct: 0, diversificationScore: 0, sectorCount: 0 };
  }

  let totalValue = 0;
  let totalCost = 0;
  const vals: { ticker: string; val: number }[] = [];

  for (const p of positions) {
    const price = prices[p.ticker] ?? p.avgCost;
    const val = price * p.shares;
    totalValue += val;
    totalCost += p.avgCost * p.shares;
    vals.push({ ticker: p.ticker, val });
  }

  vals.sort((a, b) => b.val - a.val);
  const topHolding = vals[0]?.ticker ?? null;
  const topHoldingPct = totalValue > 0 ? (vals[0]?.val ?? 0) / totalValue * 100 : 0;

  const weights = vals.map((v) => v.val / totalValue);
  const hhi = weights.reduce((s, w) => s + w * w, 0);
  const n = positions.length;
  const minHHI = 1 / n;
  const normalizedConc = n > 1 ? (hhi - minHHI) / (1 - minHHI) : 1;
  const sectorCount = new Set(positions.map((p) => p.sector)).size;
  const sectorFactor = Math.min(1, sectorCount / 5);
  const posFactor = Math.min(1, n / 10);
  const diversificationScore = Math.round(Math.max(0, Math.min(100, (1 - normalizedConc) * 60 + sectorFactor * 25 + posFactor * 15)));

  const totalPnL = totalValue - totalCost;
  const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

  return { totalValue, totalCost, totalPnL, totalPnLPct, positionCount: n, topHolding, topHoldingPct, diversificationScore, sectorCount };
}

export function calcSectorAllocation(positions: Position[], prices: Record<string, number>): SectorSlice[] {
  const sectorMap: Record<string, number> = {};
  let total = 0;
  for (const p of positions) {
    const price = prices[p.ticker] ?? p.avgCost;
    const val = price * p.shares;
    sectorMap[p.sector] = (sectorMap[p.sector] ?? 0) + val;
    total += val;
  }
  return Object.entries(sectorMap)
    .map(([name, value]) => ({ name, value, pct: total > 0 ? (value / total) * 100 : 0 }))
    .sort((a, b) => b.value - a.value);
}

export function growthProjection(value: number, rateAnnual: number, years: number): number {
  return value * Math.pow(1 + rateAnnual, years);
}
