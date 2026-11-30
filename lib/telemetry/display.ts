/**
 * Display-only helpers for telemetry charts. Nothing here feeds the analyser.
 *
 * Four kinds of data are kept distinct (see docs/design-system.md §8):
 *  - Raw recorded telemetry: the parsed rows, each at its recorded lap distance.
 *  - Interpolated telemetry: values *between* samples (cursor readout only).
 *  - Display aggregation: M4 reduction (first / min / max / last per pixel column),
 *    used only when a view holds more samples than it can draw.
 *  - Analytical data: analyser outputs (e.g. cumulative time delta), drawn as published.
 *
 * Laps are aligned by fraction of their own lap distance — the same convention
 * the analyser uses for the time delta — so x ∈ [0, 1] for every series.
 */
import type { TelemetryRow } from "@/types/telemetry";

export type DisplayKey = "speed" | "throttle" | "brake" | "gear";

export interface DisplayPoint {
  /** Lap fraction (recorded distance / lap distance). */
  x: number;
  /** Physical value in channel units (km/h, %, gear) — never normalised. */
  v: number;
  /** Index of the raw sample this point is (or, for analytical series, the array index). */
  i: number;
}

export interface VisibleSeries {
  points: DisplayPoint[];
  /** "raw": every recorded sample in range is drawn; "aggregated": M4 per pixel column. */
  mode: "raw" | "aggregated";
  /** Recorded samples inside the visible range. */
  samples: number;
}

/** Lap fraction of every row, from recorded lap distance (time as a fallback). */
export function lapFractions(rows: TelemetryRow[]): number[] {
  const n = rows.length;
  if (!n) return [];
  const total = rows[n - 1].lapDist ?? 0;
  if (total > 0) return rows.map(r => Math.max(0, Math.min(1, (r.lapDist ?? 0) / total)));
  const t0 = rows[0].time, t1 = rows[n - 1].time;
  return rows.map(r => (t1 > t0 ? (r.time - t0) / (t1 - t0) : 0));
}

/** Evenly spaced fractions for analytical series published on a fixed grid. */
export function gridFractions(length: number): number[] {
  return Array.from({ length }, (_, i) => (length > 1 ? i / (length - 1) : 0));
}

/** First index with x[i] > target (x non-decreasing). */
function upperBound(x: number[], target: number) {
  let lo = 0, hi = x.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (x[mid] <= target) lo = mid + 1; else hi = mid; }
  return lo;
}

/** First index with x[i] >= target (x non-decreasing). */
function lowerBound(x: number[], target: number) {
  let lo = 0, hi = x.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (x[mid] < target) lo = mid + 1; else hi = mid; }
  return lo;
}

/**
 * Points to draw for [start, end] at `columns` horizontal pixels.
 * Includes one sample beyond each edge so lines meet the plot edges truthfully.
 * - Sparse (≤ 2 samples per column): every recorded sample, in order, at its recorded x.
 * - Dense: M4 — for each pixel column the first, min, max and last samples, sorted by
 *   recorded order. Every extreme is kept and nothing is placed at a distance it was
 *   not recorded at; no value is invented.
 */
export function visibleSeries(x: number[], v: number[], start: number, end: number, columns: number): VisibleSeries {
  const n = Math.min(x.length, v.length);
  if (!n) return { points: [], mode: "raw", samples: 0 };
  const a = Math.max(0, lowerBound(x, start) - 1);
  const b = Math.min(n - 1, upperBound(x, end));
  const inside = Math.max(0, upperBound(x, end) - lowerBound(x, start));
  const cols = Math.max(1, Math.floor(columns));
  if (b - a + 1 <= cols * 2) {
    const points: DisplayPoint[] = [];
    for (let i = a; i <= b; i++) if (Number.isFinite(v[i])) points.push({ x: x[i], v: v[i], i });
    return { points, mode: "raw", samples: inside };
  }
  const points: DisplayPoint[] = [];
  const span = end - start || 1;
  let i = a;
  for (let c = 0; c < cols && i <= b; c++) {
    const colEnd = c === cols - 1 ? Infinity : start + ((c + 1) / cols) * span;
    let first = -1, last = -1, lo = -1, hi = -1;
    for (; i <= b && x[i] < colEnd; i++) {
      if (!Number.isFinite(v[i])) continue;
      if (first < 0) first = i;
      last = i;
      if (lo < 0 || v[i] < v[lo]) lo = i;
      if (hi < 0 || v[i] > v[hi]) hi = i;
    }
    if (first < 0) continue;
    const idx = Array.from(new Set([first, lo, hi, last])).sort((p, q) => p - q);
    for (const k of idx) points.push({ x: x[k], v: v[k], i: k });
  }
  return { points, mode: "aggregated", samples: inside };
}

/**
 * Interpolated value at lap fraction `f` (linear between the two neighbouring recorded
 * samples). Returns the neighbours so callers can state the source precisely.
 */
export function valueAt(x: number[], v: number[], f: number): { value: number; before: number; after: number } | null {
  const n = Math.min(x.length, v.length);
  if (!n) return null;
  const j = lowerBound(x, f);
  if (j <= 0) return { value: v[0], before: 0, after: 0 };
  if (j >= n) return { value: v[n - 1], before: n - 1, after: n - 1 };
  const x0 = x[j - 1], x1 = x[j];
  const t = x1 > x0 ? (f - x0) / (x1 - x0) : 0;
  return { value: v[j - 1] + (v[j] - v[j - 1]) * t, before: j - 1, after: j };
}

/** Column of a channel from rows (physical units). */
export function channel(rows: TelemetryRow[], key: DisplayKey): number[] {
  return rows.map(r => r[key] as number);
}
