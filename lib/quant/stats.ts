/**
 * Core statistics for the quant toolkit. Pure functions, no dependencies.
 * Inputs are arrays of per-period (e.g. monthly) simple returns unless noted.
 */

export function mean(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Sample variance (n-1 denominator). */
export function variance(xs: number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  const m = mean(xs);
  return xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1);
}

export function stdDev(xs: number[]): number {
  return Math.sqrt(variance(xs));
}

/** Sample covariance over the overlapping range of the two series. */
export function covariance(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const ax = xs.slice(0, n);
  const ay = ys.slice(0, n);
  const mx = mean(ax);
  const my = mean(ay);
  let s = 0;
  for (let i = 0; i < n; i++) s += (ax[i] - mx) * (ay[i] - my);
  return s / (n - 1);
}

export function correlation(xs: number[], ys: number[]): number {
  const sx = stdDev(xs);
  const sy = stdDev(ys);
  if (sx === 0 || sy === 0) return 0;
  return covariance(xs, ys) / (sx * sy);
}

/** Symmetric covariance matrix for a list of return series. */
export function covarianceMatrix(series: number[][]): number[][] {
  const k = series.length;
  const m: number[][] = Array.from({ length: k }, () => new Array(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      const c = covariance(series[i], series[j]);
      m[i][j] = c;
      m[j][i] = c;
    }
  }
  return m;
}

/** Symmetric correlation matrix for a list of return series. */
export function correlationMatrix(series: number[][]): number[][] {
  const k = series.length;
  const m: number[][] = Array.from({ length: k }, () => new Array(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      const c = i === j ? 1 : correlation(series[i], series[j]);
      m[i][j] = c;
      m[j][i] = c;
    }
  }
  return m;
}
