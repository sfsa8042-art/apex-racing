"use client";
import { useCopy } from "../../shared/i18n/react";

import { useState, useCallback, useMemo, memo } from "react";
import { cn } from "@/lib/utils";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART, channelColor } from "@/lib/ui/chartTheme";
import type { TelemetryChannel } from "@/types";

/** Channel as produced by buildChartChannels: normalised `data` plus optional physical `rawData`. */
type Env = { min: number[]; max: number[]; minFirst: boolean[] };
/** Channel as produced by buildChartChannels (+ optional raw-sample envelopes from lib/telemetry/display). */
type ChartChannel = TelemetryChannel & { rawData?: number[]; rawRefData?: number[]; env?: Env; refEnv?: Env };

interface TelemetryChartProps {
  channels:         ChartChannel[];
  visibleChannels:  string[];
  height?:          number;
  className?:       string;
  /** When false the reference trace is hidden (diagnostic mode compares the lap with itself). */
  showReference?:   boolean;
  onCursorChange?:  (progress: number | null) => void;
}

const PAD_L = 44;
const PAD_R = 12;
const PAD_T = 4;
const PAD_B = 24;
const LANE_GAP = 6;

const LANE_H: Record<string, number> = { speed: 118, throttle: 64, brake: 64, gear: 44, delta: 76 };

/** Physical-unit metadata. Values are read from rawData when present so axes show true units. */
const META: Record<string, { label: string; unit: string; fmt: (v: number) => string; fixedMin?: number; fixedMax?: number; fromNorm: (v: number) => number }> = {
  speed:    { label: "ds.chart.speed",    unit: "km/h", fmt: v => v.toFixed(0), fixedMin: 0, fromNorm: v => v * 300 },
  throttle: { label: "ds.chart.throttle", unit: "%",    fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 100, fromNorm: v => v * 100 },
  brake:    { label: "ds.chart.brake",    unit: "%",    fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 100, fromNorm: v => v * 100 },
  gear:     { label: "ds.chart.gear",     unit: "",     fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 8, fromNorm: v => Math.round(v * 8) },
  delta:    { label: "ds.chart.delta",    unit: "s",    fmt: v => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(2), fromNorm: v => v },
};

function physical(ch: ChartChannel, ref: boolean): number[] {
  const raw = ref ? ch.rawRefData : ch.rawData;
  if (raw && raw.length) return raw;
  const meta = META[ch.id];
  const src = ref ? ch.refData : ch.data;
  return meta ? src.map(meta.fromNorm) : src;
}

function niceStep(range: number, target = 3) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

/**
 * Envelope path: for each aligned point draw the min and max of the raw samples
 * in its distance bin (in recorded order). When points outnumber pixels, pixel
 * columns merge bins by min-of-min / max-of-max. Every raw value stays visible.
 */
function envelopePath(env: Env, toX: (i: number) => number, toY: (v: number) => number, pxWidth: number): string {
  const n = env.min.length;
  if (n < 2) return "";
  const parts: string[] = [];
  const pt = (i: number, v: number) => parts.push(`${parts.length ? "L" : "M"}${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`);
  const per = Math.max(1, n / pxWidth);
  for (let b = 0; b * per < n; b++) {
    const s = Math.floor(b * per), e = Math.min(n, Math.max(s + 1, Math.floor((b + 1) * per)));
    let lo = Infinity, hi = -Infinity, loAt = s, hiAt = s;
    for (let i = s; i < e; i++) {
      if (env.min[i] < lo) { lo = env.min[i]; loAt = i + (env.minFirst[i] ? 0 : 0.5); }
      if (env.max[i] > hi) { hi = env.max[i]; hiAt = i + (env.minFirst[i] ? 0.5 : 0); }
    }
    const x = s + (e - 1 - s) / 2;
    if (lo === hi) pt(x, lo);
    else if (loAt <= hiAt) { pt(x, lo); pt(x, hi); }
    else { pt(x, hi); pt(x, lo); }
  }
  return parts.join("");
}

/**
 * Exact polyline through every aligned point. If a lane holds more samples than it has
 * horizontal pixels, each pixel column keeps its min and max (in sample order),
 * so short brake spikes and peaks are never lost. No spline smoothing.
 */
function linePath(values: number[], toX: (i: number) => number, toY: (v: number) => number, pxWidth: number): string {
  const n = values.length;
  if (n < 2) return "";
  const parts: string[] = [];
  const push = (i: number) => parts.push(`${parts.length ? "L" : "M"}${toX(i).toFixed(1)} ${toY(values[i]).toFixed(1)}`);
  if (n <= pxWidth * 1.5) { for (let i = 0; i < n; i++) push(i); return parts.join(""); }
  const per = n / pxWidth;
  for (let b = 0; b < pxWidth; b++) {
    const s = Math.floor(b * per), e = Math.min(n, Math.floor((b + 1) * per));
    if (e <= s) continue;
    let lo = s, hi = s;
    for (let i = s; i < e; i++) { if (values[i] < values[lo]) lo = i; if (values[i] > values[hi]) hi = i; }
    if (lo === hi) push(lo); else if (lo < hi) { push(lo); push(hi); } else { push(hi); push(lo); }
  }
  return parts.join("");
}

function TelemetryChartImpl({ channels, visibleChannels, height, className, showReference = true, onCursorChange }: TelemetryChartProps) {
  const copy = useCopy();
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [cursor, setCursor] = useState<number | null>(null);

  const visible = useMemo(() => channels.filter(ch => visibleChannels.includes(ch.id) && META[ch.id]), [channels, visibleChannels]);
  const dataLen = channels[0]?.data.length ?? 100;
  const W = Math.max(280, width);
  const chartW = W - PAD_L - PAD_R;
  const compact = W < 560;

  const series = useMemo(() => visible.map(ch => ({ ch, user: physical(ch, false), ref: physical(ch, true) })), [visible]);

  const lanes = useMemo(() => {
    const natural = series.map(({ ch }) => (LANE_H[ch.id] ?? 64) * (compact ? 0.85 : 1));
    const naturalTot = natural.reduce((s, h) => s + h + LANE_GAP, 0);
    const scale = height && naturalTot > 0 ? (height - PAD_T - PAD_B) / naturalTot : 1;
    let y = PAD_T;
    return series.map((s, i) => {
      const h = Math.max(36, Math.round(natural[i] * scale));
      const meta = META[s.ch.id];
      const pool = [...s.user, ...(s.ch.env ? [...s.ch.env.min, ...s.ch.env.max] : []), ...(showReference ? [...s.ref, ...(s.ch.refEnv ? [...s.ch.refEnv.min, ...s.ch.refEnv.max] : [])] : [])];
      let lo = meta.fixedMin ?? Math.min(...pool);
      let hi = meta.fixedMax ?? Math.max(...pool);
      if (s.ch.id === "delta") { const r = Math.max(Math.abs(lo), Math.abs(hi), 0.05); lo = -r; hi = r; }
      if (s.ch.id === "speed") hi = Math.ceil(hi / 50) * 50 || 50;
      if (lo === hi) { lo -= 1; hi += 1; }
      const lane = { ...s, y, h, min: lo, max: hi };
      y += h + LANE_GAP;
      return lane;
    });
  }, [series, height, compact, showReference]);

  const totalH = PAD_T + lanes.reduce((s, l) => s + l.h + LANE_GAP, 0) - LANE_GAP + PAD_B;
  const toX = useCallback((i: number) => PAD_L + (i / Math.max(1, dataLen - 1)) * chartW, [dataLen, chartW]);

  const paths = useMemo(() => lanes.map(l => {
    const toY = (v: number) => l.y + l.h - Math.max(0, Math.min(1, (v - l.min) / (l.max - l.min))) * l.h;
    const user = l.ch.env ? envelopePath(l.ch.env, toX, toY, chartW) : linePath(l.user, toX, toY, chartW);
    const base = l.ch.id === "delta" ? toY(0) : l.y + l.h;
    const area = user ? `${user}L${toX(l.user.length - 1).toFixed(1)} ${base.toFixed(1)}L${toX(0).toFixed(1)} ${base.toFixed(1)}Z` : "";
    const ref = showReference && l.ch.id !== "delta" ? (l.ch.refEnv ? envelopePath(l.ch.refEnv, toX, toY, chartW) : linePath(l.ref, toX, toY, chartW)) : "";
    const step = niceStep(l.max - l.min, l.h < 60 ? 2 : 3);
    const ticks: number[] = [];
    for (let v = Math.ceil(l.min / step) * step; v <= l.max + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { user, area, ref, toY, ticks };
  }), [lanes, toX, chartW, showReference]);

  const setIdx = useCallback((idx: number | null) => {
    setCursor(idx);
    onCursorChange?.(idx === null ? null : idx / Math.max(1, dataLen - 1));
  }, [dataLen, onCursorChange]);

  const handlePointer = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    setIdx(Math.min(dataLen - 1, Math.max(0, Math.round(((px - PAD_L) / chartW) * (dataLen - 1)))));
  }, [W, chartW, dataLen, setIdx]);

  const handleKey = useCallback((e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = Math.max(1, Math.round(dataLen / 100)) * (e.shiftKey ? 5 : 1);
    const cur = cursor ?? 0;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = Math.min(dataLen - 1, cur + step);
    else if (e.key === "ArrowLeft") next = Math.max(0, cur - step);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = dataLen - 1;
    else if (e.key === "Escape") { setIdx(null); return; }
    if (next !== null) { e.preventDefault(); setIdx(next); }
  }, [cursor, dataLen, setIdx]);

  const cx = cursor !== null ? toX(cursor) : null;
  const pct = cursor !== null ? (cursor / Math.max(1, dataLen - 1)) * 100 : null;
  const fs = 10; // axis text, real CSS px because the viewBox tracks the rendered width

  const readout = cursor !== null ? lanes.map(l => {
    const m = META[l.ch.id];
    const u = l.user[cursor]; const r = l.ref[cursor];
    return `${copy(m.label)} ${m.fmt(u)}${m.unit ? " " + copy(m.unit) : ""}${showReference && l.ch.id !== "delta" && r !== undefined ? ` (${copy("ds.chart.ref")} ${m.fmt(r)})` : ""}`;
  }).join(", ") : "";

  return (
    <div ref={wrapRef} className={cn("relative select-none overflow-hidden bg-zinc-950", className)}>
      <svg
        viewBox={`0 0 ${W} ${totalH}`}
        width="100%"
        height={totalH}
        className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-400"
        style={{ cursor: "crosshair" }}
        tabIndex={0}
        role="img"
        aria-label={copy("ds.chart.keyboardHint")}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={e => { if (e.pointerType === "mouse") setIdx(null); }}
        onKeyDown={handleKey}
        onBlur={() => setIdx(null)}
      >
        <defs>
          {lanes.map(({ ch }) => (
            <linearGradient key={ch.id} id={`tc-fill-${ch.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={channelColor(ch.id)} stopOpacity={ch.id === "speed" ? 0.10 : 0.16} />
              <stop offset="100%" stopColor={channelColor(ch.id)} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {lanes.map((l, li) => {
          const meta = META[l.ch.id];
          const color = channelColor(l.ch.id);
          const p = paths[li];
          return (
            <g key={l.ch.id}>
              <rect x={PAD_L} y={l.y} width={chartW} height={l.h} fill={li % 2 ? CHART.laneB : CHART.laneA} />
              {p.ticks.map(tick => {
                const fy = p.toY(tick);
                const edge = fy < l.y + 1 || fy > l.y + l.h - 1;
                return (
                  <g key={tick}>
                    {!edge && <line x1={PAD_L} y1={fy} x2={PAD_L + chartW} y2={fy} stroke={tick === 0 && l.ch.id === "delta" ? CHART.gridStrong : CHART.grid} strokeWidth={1} strokeDasharray={tick === 0 && l.ch.id === "delta" ? "4 3" : undefined} />}
                    <text x={PAD_L - 6} y={Math.min(l.y + l.h - 1, Math.max(l.y + fs, fy + 3.5))} textAnchor="end" fill={CHART.axis} fontSize={fs} fontFamily={CHART.font}>
                      {meta.fmt(tick)}
                    </text>
                  </g>
                );
              })}

              {p.ref && <path d={p.ref} fill="none" stroke={CHART.ref} strokeWidth={1.25} strokeDasharray="5 3" strokeOpacity={0.9} strokeLinejoin="round" />}
              <path d={p.area} fill={`url(#tc-fill-${l.ch.id})`} />
              <path d={p.user} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />

              <text x={PAD_L + 8} y={l.y + 14} fill={color} fontSize={11} fontFamily={CHART.font} fontWeight={600} stroke={CHART.bg} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
                {copy(meta.label)}{meta.unit ? <tspan fill={CHART.axis} fontWeight={400}>{` ${copy(meta.unit)}`}</tspan> : null}
              </text>

              {cx !== null && cursor !== null && cursor < l.user.length && (() => {
                const cy = p.toY(l.user[cursor]);
                const label = `${meta.fmt(l.user[cursor])}${meta.unit ? ` ${copy(meta.unit)}` : ""}`;
                const refV = showReference && l.ch.id !== "delta" ? l.ref[cursor] : undefined;
                const refLabel = refV !== undefined ? `${copy("ds.chart.ref")} ${meta.fmt(refV)}` : "";
                const bw = Math.max(label.length, refLabel.length) * 6.4 + 14;
                const bh = refLabel ? 30 : 18;
                const flip = cx + bw + 12 > PAD_L + chartW;
                const bx = flip ? cx - bw - 8 : cx + 8;
                const by = Math.min(l.y + l.h - bh, Math.max(l.y + 2, cy - bh / 2));
                return (
                  <g pointerEvents="none">
                    <circle cx={cx} cy={cy} r={3.5} fill={color} stroke={CHART.bg} strokeWidth={1.5} />
                    <rect x={bx} y={by} width={bw} height={bh} rx={4} fill="rgba(17,17,20,0.94)" stroke={CHART.gridStrong} />
                    <text x={bx + 7} y={by + 12.5} fill={color} fontSize={11} fontFamily={CHART.font} fontWeight={600}>{label}</text>
                    {refLabel && <text x={bx + 7} y={by + 25} fill={CHART.axis} fontSize={10} fontFamily={CHART.font}>{refLabel}</text>}
                  </g>
                );
              })()}
            </g>
          );
        })}

        {[0, 25, 50, 75, 100].map(t => {
          const x = PAD_L + (t / 100) * chartW;
          return (
            <g key={t}>
              <line x1={x} y1={PAD_T} x2={x} y2={totalH - PAD_B} stroke={CHART.grid} strokeWidth={1} strokeDasharray="2 4" />
              <text x={x} y={totalH - 8} textAnchor={t === 0 ? "start" : t === 100 ? "end" : "middle"} fill={CHART.axis} fontSize={fs} fontFamily={CHART.font}>{t}%</text>
            </g>
          );
        })}

        {cx !== null && pct !== null && (
          <g pointerEvents="none">
            <line x1={cx} y1={PAD_T} x2={cx} y2={totalH - PAD_B} stroke={CHART.cursor} strokeOpacity={0.55} strokeWidth={1} />
            <rect x={Math.min(PAD_L + chartW - 46, Math.max(PAD_L, cx - 23))} y={totalH - PAD_B + 3} width={46} height={16} rx={3} fill={CHART.cursor} />
            <text x={Math.min(PAD_L + chartW - 23, Math.max(PAD_L + 23, cx))} y={totalH - PAD_B + 14.5} textAnchor="middle" fill={CHART.bg} fontSize={10} fontWeight={700} fontFamily={CHART.font}>{pct.toFixed(1)}%</text>
          </g>
        )}
      </svg>
      <p className="sr-only" aria-live="polite">{pct !== null ? `${copy("ds.chart.at").replace("{0}", pct.toFixed(0))}: ${readout}` : ""}</p>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-zinc-800/80 px-4 py-2">
        <span className="flex items-center gap-2 text-2xs text-zinc-400">
          <svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={CHART.cursor} strokeWidth="1.75" /></svg>
          {copy("ds.chart.yourLap")}
        </span>
        {showReference && (
          <span className="flex items-center gap-2 text-2xs text-zinc-400">
            <svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={CHART.ref} strokeWidth="1.5" strokeDasharray="5 3" /></svg>
            {copy("ds.chart.reference")}
          </span>
        )}
        <span className="ml-auto text-2xs text-zinc-500">{copy("ds.chart.lapDistance")} →</span>
      </div>
    </div>
  );
}

export const TelemetryChart = memo(TelemetryChartImpl);
