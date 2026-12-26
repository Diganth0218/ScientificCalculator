import { comb } from './mathEngine.js';

export function parseData(text) {
  if (!text || !text.trim()) throw new Error('No data entered');
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  const bad = parts.filter((p, i) => Number.isNaN(nums[i]));
  if (bad.length) throw new Error(`Invalid value(s): ${bad.slice(0, 5).join(', ')}`);
  return nums;
}

export function descriptiveStats(data, { sample = false } = {}) {
  if (!data.length) throw new Error('No data');
  const sorted = [...data].sort((a, b) => a - b);
  const n = data.length;
  const sum = data.reduce((s, v) => s + v, 0);
  const mean = sum / n;
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const freq = {};
  for (const v of data) freq[v] = (freq[v] || 0) + 1;
  const maxFreq = Math.max(...Object.values(freq));
  const modes = Object.keys(freq).filter((k) => freq[k] === maxFreq).map(Number);
  const mode = modes.length === n ? null : modes;
  const sq = data.reduce((s, v) => s + (v - mean) ** 2, 0);
  const variance = sample ? (n > 1 ? sq / (n - 1) : 0) : sq / n;
  const quantile = (q) => {
    const pos = (n - 1) * q; const lo = Math.floor(pos), hi = Math.ceil(pos);
    return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  };
  const q1 = quantile(0.25), q3 = quantile(0.75);
  return {
    count: n, sum, mean, median, mode,
    min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0],
    variance, stdDev: Math.sqrt(variance),
    q1, q3, iqr: q3 - q1,
    q2: median,
  };
}

export function linearRegression(xs, ys) {
  if (xs.length !== ys.length || xs.length < 2) throw new Error('Regression needs two paired data sets with at least 2 points');
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  if (sxx === 0) throw new Error('Regression undefined: all x values are identical');
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const r = syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
  return { slope, intercept, r, r2: r * r };
}

export function binomialPMF(n, k, p) {
  if (!Number.isInteger(n) || n < 0 || k < 0 || k > n || p < 0 || p > 1) throw new Error('Binomial requires integers 0 ≤ k ≤ n and 0 ≤ p ≤ 1');
  return comb(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}
export function binomialCDF(n, k, p) {
  let s = 0; for (let i = 0; i <= Math.min(k, n); i++) s += binomialPMF(n, i, p); return s;
}
// Standard normal CDF (Abramowitz-Stegun approximation).
export function normalCDF(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const poly = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const pdf = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const cdf = 1 - pdf * poly;
  return z >= 0 ? cdf : 1 - cdf;
}
export const zScore = (x, mean, std) => { if (!std) throw new Error('Standard deviation must be non-zero'); return (x - mean) / std; };
