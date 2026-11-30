/**
 * Display-only helpers for telemetry charts. Nothing here feeds the analyser.
 *
 * buildChartChannels() resamples each lap to N evenly spaced distances by
 * linear interpolation. That is correct for aligning laps, but with real
 * exports (60–100 Hz → thousands of rows) a short event between two grid
 * points disappears. A distance envelope keeps, for every grid point, the min
 * and max of all raw samples whose distance falls in that point's bin, so
 * every recorded sample value is represented in the drawn trace.
 */
import type { TelemetryRow } from "@/types/telemetry";

export interface Envelope {
  min: number[];
  max: number[];
  /** true when the min sample occurs before the max sample inside the bin (draw order). */
  minFirst: boolean[];
}

type Channel = "speed" | "throttle" | "brake";

export function distanceEnvelope(rows: TelemetryRow[], key: Channel, bins: number, centre: number[]): Envelope {
  const n = rows.length;
  const total = rows[n - 1]?.lapDist ?? 0;
  const min = centre.slice(), max = centre.slice();
  const minIdx = new Array<number>(bins).fill(-1), maxIdx = new Array<number>(bins).fill(-1);
  if (n === 0 || total <= 0 || bins < 2) return { min, max, minFirst: new Array(bins).fill(true) };
  const step = total / (bins - 1);
  for (let i = 0; i < n; i++) {
    const d = rows[i].lapDist ?? 0;
    const b = Math.min(bins - 1, Math.max(0, Math.round(d / step)));
    const v = rows[i][key] as number;
    if (!Number.isFinite(v)) continue;
    if (v < min[b] || minIdx[b] < 0 && v === min[b]) { min[b] = v; minIdx[b] = i; }
    if (v > max[b] || maxIdx[b] < 0 && v === max[b]) { max[b] = v; maxIdx[b] = i; }
  }
  const minFirst = minIdx.map((mi, b) => mi < 0 || maxIdx[b] < 0 || mi <= maxIdx[b]);
  return { min, max, minFirst };
}

/** Attach envelopes (physical units) to the chart channels built from the same laps. */
export function withEnvelopes<T extends { id: string; rawData?: number[]; rawRefData?: number[]; data: number[]; refData: number[] }>(
  channels: T[], user: TelemetryRow[], ref: TelemetryRow[] | null,
): (T & { env?: Envelope; refEnv?: Envelope })[] {
  return channels.map(ch => {
    if (ch.id !== "speed" && ch.id !== "throttle" && ch.id !== "brake") return ch;
    const key = ch.id as Channel;
    const toPhys = (norm: number[], raw?: number[]) => raw ?? norm.map(v => v * 100);
    const bins = ch.data.length;
    const env = distanceEnvelope(user, key, bins, toPhys(ch.data, ch.rawData));
    const refEnv = ref ? distanceEnvelope(ref, key, bins, toPhys(ch.refData, ch.rawRefData)) : undefined;
    return { ...ch, env, refEnv };
  });
}
