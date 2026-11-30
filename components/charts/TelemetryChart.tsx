"use client";
import { useCopy } from "../../shared/i18n/react";

import { useState, useCallback, useMemo, useRef, useEffect, useId, memo } from "react";
import { ZoomIn, ZoomOut, Maximize2, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART, channelColor } from "@/lib/ui/chartTheme";
import { lapFractions, gridFractions, visibleSeries, valueAt, type VisibleSeries } from "@/lib/telemetry/display";
import type { TelemetryRow } from "@/types/telemetry";

/** Visible lap-fraction window shared by every synchronised chart. */
export interface ChartView { start: number; end: number }
export const FULL_VIEW: ChartView = { start: 0, end: 1 };
const MIN_SPAN = 0.004;

export function clampView(v: ChartView): ChartView {
  let span = Math.max(MIN_SPAN, Math.min(1, v.end - v.start));
  let start = Math.max(0, Math.min(1 - span, v.start));
  if (!Number.isFinite(start)) start = 0;
  if (!Number.isFinite(span)) span = 1;
  return { start, end: start + span };
}
export function zoomView(v: ChartView, factor: number, anchor?: number): ChartView {
  const span = v.end - v.start, a = anchor ?? v.start + span / 2;
  const next = Math.max(MIN_SPAN, Math.min(1, span * factor));
  const t = span > 0 ? (a - v.start) / span : 0.5;
  return clampView({ start: a - t * next, end: a - t * next + next });
}
export function panView(v: ChartView, by: number): ChartView {
  return clampView({ start: v.start + by, end: v.end + by });
}

type ChannelId = "speed" | "throttle" | "brake" | "gear" | "delta";

interface TelemetryChartProps {
  user: TelemetryRow[];
  reference?: TelemetryRow[] | null;
  /** Analyser cumulative time delta (s) on its published grid. */
  delta?: number[] | null;
  visibleChannels: string[];
  totalDistM: number;
  view: ChartView;
  onViewChange: (v: ChartView) => void;
  cursor: number | null;
  onCursorChange?: (f: number | null) => void;
  height?: number;
  className?: string;
  /** When false the reference trace is hidden (diagnostic mode compares the lap with itself). */
  showReference?: boolean;
  /** Show the range toolbar and overview navigator (main chart only). */
  controls?: boolean;
  /** Extra controls rendered at the start of the toolbar row (e.g. channel toggles). */
  toolbarStart?: React.ReactNode;
}

const PAD_L = 44, PAD_R = 12, PAD_T = 4, PAD_B = 24, LANE_GAP = 6;
const LANE_H: Record<ChannelId, number> = { speed: 118, throttle: 64, brake: 64, gear: 44, delta: 76 };
const ORDER: ChannelId[] = ["speed", "throttle", "brake", "gear", "delta"];

const META: Record<ChannelId, { label: string; unit: string; fmt: (v: number) => string; fixedMin?: number; fixedMax?: number }> = {
  speed:    { label: "ds.chart.speed",    unit: "km/h", fmt: v => v.toFixed(0), fixedMin: 0 },
  throttle: { label: "ds.chart.throttle", unit: "%",    fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 100 },
  brake:    { label: "ds.chart.brake",    unit: "%",    fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 100 },
  gear:     { label: "ds.chart.gear",     unit: "",     fmt: v => v.toFixed(0), fixedMin: 0, fixedMax: 8 },
  delta:    { label: "ds.chart.delta",    unit: "s",    fmt: v => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(2) },
};

function niceStep(range: number, target = 3) {
  const raw = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

export function fmtDist(m: number, copy: (s: string) => string) {
  return m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 1 : 2)}${copy(" км")}` : `${Math.round(m)}${copy(" м")}`;
}

/** Series per channel, in physical units, with lap-fraction x. Built once per lap. */
function useSeries(user: TelemetryRow[], reference: TelemetryRow[] | null | undefined, delta: number[] | null | undefined) {
  return useMemo(() => {
    const ux = lapFractions(user);
    const rx = reference ? lapFractions(reference) : [];
    const pick = (rows: TelemetryRow[], k: "speed" | "throttle" | "brake" | "gear") => {
      const out = new Array<number>(rows.length);
      for (let i = 0; i < rows.length; i++) out[i] = rows[i][k] as number;
      return out;
    };
    const out: Partial<Record<ChannelId, { x: number[]; v: number[]; rx?: number[]; rv?: number[] }>> = {};
    for (const k of ["speed", "throttle", "brake", "gear"] as const) {
      out[k] = { x: ux, v: pick(user, k), rx: reference ? rx : undefined, rv: reference ? pick(reference, k) : undefined };
    }
    if (delta && delta.length) out.delta = { x: gridFractions(delta.length), v: delta };
    return out;
  }, [user, reference, delta]);
}

const r1 = (n: number) => Math.round(n * 10) / 10;
function pathOf(s: VisibleSeries, toX: (f: number) => number, toY: (v: number) => number, step = false) {
  const pts = s.points, parts = new Array<string>(pts.length);
  for (let k = 0; k < pts.length; k++) {
    const X = r1(toX(pts[k].x)), Y = r1(toY(pts[k].v));
    parts[k] = k === 0 ? `M${X} ${Y}` : step ? `H${X}V${Y}` : `L${X} ${Y}`;
  }
  return parts.join("");
}

function TelemetryChartImpl({
  user, reference, delta, visibleChannels, totalDistM, view, onViewChange, cursor, onCursorChange,
  height, className, showReference = true, controls = false, toolbarStart,
}: TelemetryChartProps) {
  const copy = useCopy();
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/:/g, "");
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const dragRef = useRef<{ from: number; px: number; moved: boolean } | null>(null);

  const series = useSeries(user, showReference ? reference : null, delta);
  const ids = useMemo(() => ORDER.filter(id => visibleChannels.includes(id) && series[id]), [visibleChannels, series]);

  const W = Math.max(280, width);
  const chartW = W - PAD_L - PAD_R;
  const compact = W < 560;
  const span = view.end - view.start;

  // Y ranges are fixed from the whole lap so the scale does not jump while zooming.
  const lanes = useMemo(() => {
    const natural = ids.map(id => LANE_H[id] * (compact ? 0.85 : 1));
    const naturalTot = natural.reduce((s, h) => s + h + LANE_GAP, 0);
    const scale = height && naturalTot > 0 ? (height - PAD_T - PAD_B) / naturalTot : 1;
    let y = PAD_T;
    return ids.map((id, i) => {
      const s = series[id]!;
      const h = Math.max(36, Math.round(natural[i] * scale));
      const meta = META[id];
      let lo = meta.fixedMin ?? Infinity, hi = meta.fixedMax ?? -Infinity;
      if (meta.fixedMin === undefined || meta.fixedMax === undefined) {
        for (const arr of [s.v, s.rv ?? []]) for (const v of arr) {
          if (!Number.isFinite(v)) continue;
          if (meta.fixedMin === undefined && v < lo) lo = v;
          if (meta.fixedMax === undefined && v > hi) hi = v;
        }
      }
      if (id === "delta") { const r = Math.max(Math.abs(lo), Math.abs(hi), 0.05); lo = -r; hi = r; }
      if (id === "speed") hi = Math.ceil(hi / 50) * 50 || 50;
      if (lo === hi) { lo -= 1; hi += 1; }
      const lane = { id, y, h, min: lo, max: hi };
      y += h + LANE_GAP;
      return lane;
    });
  }, [ids, series, height, compact]);

  const totalH = PAD_T + lanes.reduce((s, l) => s + l.h + LANE_GAP, 0) - LANE_GAP + PAD_B;
  const toX = useCallback((f: number) => PAD_L + ((f - view.start) / span) * chartW, [view.start, span, chartW]);
  const fromPx = useCallback((px: number) => view.start + Math.max(0, Math.min(1, (px - PAD_L) / chartW)) * span, [view.start, span, chartW]);

  // Paths depend on view and width only — never on the cursor.
  const drawn = useMemo(() => lanes.map(l => {
    const s = series[l.id]!;
    const toY = (v: number) => l.y + l.h - Math.max(0, Math.min(1, (v - l.min) / (l.max - l.min))) * l.h;
    const user = visibleSeries(s.x, s.v, view.start, view.end, chartW);
    const ref = s.rx && s.rv && l.id !== "delta" ? visibleSeries(s.rx, s.rv, view.start, view.end, chartW) : null;
    const step = l.id === "gear";
    const line = pathOf(user, toX, toY, step);
    const base = l.id === "delta" ? toY(0) : l.y + l.h;
    const first = user.points[0], last = user.points.at(-1);
    const area = line && first && last ? `${line}L${toX(last.x).toFixed(1)} ${base.toFixed(1)}L${toX(first.x).toFixed(1)} ${base.toFixed(1)}Z` : "";
    const stepY = niceStep(l.max - l.min, l.h < 60 ? 2 : 3);
    const ticks: number[] = [];
    for (let v = Math.ceil(l.min / stepY) * stepY; v <= l.max + 1e-9; v += stepY) ticks.push(+v.toFixed(6));
    return { lane: l, line, area, ref: ref ? pathOf(ref, toX, toY, step) : "", toY, ticks, mode: user.mode, samples: user.samples };
  }), [lanes, series, view.start, view.end, chartW, toX]);

  const mode = drawn.some(d => d.lane.id !== "delta" && d.mode === "aggregated") ? "aggregated" : "raw";

  // Distance axis (metres) within the view.
  const xTicks = useMemo(() => {
    if (totalDistM <= 0) return [0, 0.25, 0.5, 0.75, 1].map(t => ({ f: view.start + t * span, label: `${((view.start + t * span) * 100).toFixed(0)}%` }));
    const a = view.start * totalDistM, b = view.end * totalDistM;
    const stepM = niceStep(b - a, compact ? 3 : 6);
    const out: { f: number; label: string }[] = [];
    for (let m = Math.ceil(a / stepM) * stepM; m <= b + 1e-6; m += stepM) out.push({ f: m / totalDistM, label: fmtDist(m, copy) });
    return out;
  }, [totalDistM, view.start, view.end, span, compact, copy]);

  const setCursorFromPx = useCallback((clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    onCursorChange?.(fromPx(((clientX - rect.left) / rect.width) * W));
  }, [fromPx, onCursorChange, W]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    dragRef.current = { from: fromPx(px), px: e.clientX, moved: false };
    setCursorFromPx(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (d && (e.buttons & 1 || e.pointerType !== "mouse")) {
      if (!d.moved && Math.abs(e.clientX - d.px) > 6) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId); }
      if (d.moved) {
        const rect = e.currentTarget.getBoundingClientRect();
        setDrag({ from: d.from, to: fromPx(((e.clientX - rect.left) / rect.width) * W) });
      }
    }
    setCursorFromPx(e.clientX);
  };
  const onPointerUp = () => {
    const d = dragRef.current, sel = drag;
    dragRef.current = null; setDrag(null);
    if (d?.moved && sel && Math.abs(sel.to - sel.from) * (chartW / span) > 8) {
      onViewChange(clampView({ start: Math.min(sel.from, sel.to), end: Math.max(sel.from, sel.to) }));
    }
  };

  // Ctrl/⌘ + wheel zooms at the pointer; Shift + wheel (or horizontal wheel) pans. Plain wheel scrolls the page.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!(e.ctrlKey || e.metaKey || e.shiftKey || horizontal)) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const f = fromPx(((e.clientX - rect.left) / rect.width) * W);
      if (e.ctrlKey || e.metaKey) onViewChange(zoomView(view, e.deltaY > 0 ? 1.25 : 0.8, f));
      else onViewChange(panView(view, ((horizontal ? e.deltaX : e.deltaY) / rect.width) * span));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [view, span, fromPx, W, onViewChange]);

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const cur = cursor ?? view.start + span / 2;
    const step = (span / 100) * (e.shiftKey ? 5 : 1);
    let handled = true;
    switch (e.key) {
      case "ArrowRight": onCursorChange?.(Math.min(1, cur + step)); if (cur + step > view.end) onViewChange(panView(view, step)); break;
      case "ArrowLeft":  onCursorChange?.(Math.max(0, cur - step)); if (cur - step < view.start) onViewChange(panView(view, -step)); break;
      case "Home": onCursorChange?.(view.start); break;
      case "End": onCursorChange?.(view.end); break;
      case "+": case "=": onViewChange(zoomView(view, 0.5, cur)); break;
      case "-": case "_": onViewChange(zoomView(view, 2, cur)); break;
      case "0": onViewChange(FULL_VIEW); break;
      case "[": onViewChange(panView(view, -span / 2)); break;
      case "]": onViewChange(panView(view, span / 2)); break;
      case "Escape": onCursorChange?.(null); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  };

  const cx = cursor !== null && cursor >= view.start && cursor <= view.end ? toX(cursor) : null;
  const fs = 11;
  const zoomed = span < 0.999;

  const readout = cursor !== null ? drawn.map(({ lane }) => {
    const s = series[lane.id]!, m = META[lane.id];
    const u = valueAt(s.x, s.v, cursor)?.value;
    const r = s.rx && s.rv && lane.id !== "delta" ? valueAt(s.rx, s.rv, cursor)?.value : undefined;
    return u === undefined ? "" : `${copy(m.label)} ${m.fmt(u)}${m.unit ? " " + copy(m.unit) : ""}${r !== undefined ? ` (${copy("ds.chart.ref")} ${m.fmt(r)})` : ""}`;
  }).join(", ") : "";

  return (
    <div ref={wrapRef} className={cn("relative select-none bg-zinc-950", className)}>
      {controls && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2">
          {toolbarStart}
          {toolbarStart && <span aria-hidden="true" className="hidden h-5 w-px bg-zinc-800 sm:block" />}
          <div className="flex items-center gap-0.5" role="group" aria-label={copy("ds.zoom.controls")}>
            {[
              { label: "ds.zoom.out", icon: ZoomOut, on: () => onViewChange(zoomView(view, 2, cursor ?? undefined)), off: !zoomed },
              { label: "ds.zoom.in", icon: ZoomIn, on: () => onViewChange(zoomView(view, 0.5, cursor ?? undefined)), off: span <= MIN_SPAN + 1e-6 },
              { label: "ds.zoom.panL", icon: ChevronLeft, on: () => onViewChange(panView(view, -span / 2)), off: view.start <= 0 },
              { label: "ds.zoom.panR", icon: ChevronRight, on: () => onViewChange(panView(view, span / 2)), off: view.end >= 1 },
            ].map(({ label, icon: Icon, on, off }) => (
              <button key={label} type="button" onClick={on} disabled={off} aria-label={copy(label)} data-tip={copy(label)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50 disabled:pointer-events-none disabled:opacity-35">
                <Icon size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
          <span className="font-mono text-xs tabular-nums text-zinc-300" aria-live="polite">
            {zoomed && totalDistM > 0
              ? <>{`${fmtDist(view.start * totalDistM, copy)} – ${fmtDist(view.end * totalDistM, copy)}`}<span className="ml-2 text-zinc-500">{copy("ds.zoom.ofLap").replace("{0}", (span * 100).toFixed(1))}</span></>
              : <>{copy("ds.zoom.full")}{totalDistM > 0 && <span className="ml-2 text-zinc-500">{fmtDist(totalDistM, copy)}</span>}</>}
          </span>
          {zoomed && (
            <button type="button" onClick={() => onViewChange(FULL_VIEW)} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-zinc-700 px-2 text-xs text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800">
              <Maximize2 size={12} aria-hidden="true" />{copy("ds.zoom.reset")}
            </button>
          )}
          <span className="ml-auto flex items-center gap-1.5 text-2xs text-zinc-400" data-tip={copy(mode === "raw" ? "ds.zoom.rawTip" : "ds.zoom.aggTip")} data-tip-side="left" tabIndex={0}>
            <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", mode === "raw" ? "bg-zinc-100" : "bg-zinc-500")} />
            {copy(mode === "raw" ? "ds.zoom.raw" : "ds.zoom.agg")}
            <span className="sr-only">: {copy(mode === "raw" ? "ds.zoom.rawTip" : "ds.zoom.aggTip")}</span>
          </span>
        </div>
      )}

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${totalH}`}
        width="100%"
        height={totalH}
        className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-400"
        style={{ cursor: "crosshair" }}
        tabIndex={0}
        role="img"
        aria-label={copy(controls ? "ds.zoom.kbd" : "ds.chart.keyboardHint")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { dragRef.current = null; setDrag(null); }}
        onPointerLeave={e => { if (e.pointerType === "mouse" && !dragRef.current) onCursorChange?.(null); }}
        onKeyDown={onKeyDown}
      >
        <defs>
          <clipPath id={`${uid}-plot`}><rect x={PAD_L} y={0} width={chartW} height={totalH} /></clipPath>
          {drawn.map(({ lane }) => (
            <linearGradient key={lane.id} id={`${uid}-fill-${lane.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={channelColor(lane.id)} stopOpacity={lane.id === "speed" ? 0.10 : 0.16} />
              <stop offset="100%" stopColor={channelColor(lane.id)} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {drawn.map((d, li) => {
          const { lane } = d;
          const meta = META[lane.id];
          const color = channelColor(lane.id);
          return (
            <g key={lane.id}>
              <rect x={PAD_L} y={lane.y} width={chartW} height={lane.h} fill={li % 2 ? CHART.laneB : CHART.laneA} />
              {d.ticks.map(tick => {
                const fy = d.toY(tick);
                const edge = fy < lane.y + 1 || fy > lane.y + lane.h - 1;
                const zero = tick === 0 && lane.id === "delta";
                return (
                  <g key={tick}>
                    {!edge && <line x1={PAD_L} y1={fy} x2={PAD_L + chartW} y2={fy} stroke={zero ? CHART.gridStrong : CHART.grid} strokeDasharray={zero ? "4 3" : undefined} />}
                    <text x={PAD_L - 6} y={Math.min(lane.y + lane.h - 1, Math.max(lane.y + fs, fy + 3.5))} textAnchor="end" fill={CHART.axis} fontSize={fs} fontFamily={CHART.font}>{meta.fmt(tick)}</text>
                  </g>
                );
              })}
              <g clipPath={`url(#${uid}-plot)`}>
                {d.ref && <path d={d.ref} fill="none" stroke={CHART.ref} strokeWidth={1.5} strokeDasharray="6 3" strokeLinejoin="round" />}
                {d.area && <path d={d.area} fill={`url(#${uid}-fill-${lane.id})`} />}
                <path d={d.line} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
              </g>
              <text x={PAD_L + 8} y={lane.y + 14} fill={color} fontSize={11} fontFamily={CHART.font} fontWeight={600} stroke={CHART.bg} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
                {copy(meta.label)}{meta.unit ? <tspan fill={CHART.axis} fontWeight={400}>{` ${copy(meta.unit)}`}</tspan> : null}
              </text>

              {cx !== null && cursor !== null && (() => {
                const s = series[lane.id]!;
                const u = valueAt(s.x, s.v, cursor);
                if (!u) return null;
                const r = s.rx && s.rv && lane.id !== "delta" ? valueAt(s.rx, s.rv, cursor) : null;
                const cy = d.toY(u.value);
                const label = `${meta.fmt(u.value)}${meta.unit ? ` ${copy(meta.unit)}` : ""}`;
                const refLabel = r ? `${copy("ds.chart.ref")} ${meta.fmt(r.value)}` : "";
                const bw = Math.max(label.length, refLabel.length) * 6.4 + 14, bh = refLabel ? 30 : 18;
                const flip = cx + bw + 12 > PAD_L + chartW;
                const bx = flip ? cx - bw - 8 : cx + 8;
                const by = Math.min(lane.y + lane.h - bh, Math.max(lane.y + 2, cy - bh / 2));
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

        {xTicks.map(({ f, label }, k) => {
          const x = toX(f);
          return (
            <g key={`${f}-${k}`}>
              <line x1={x} y1={PAD_T} x2={x} y2={totalH - PAD_B} stroke={CHART.grid} strokeDasharray="2 4" />
              <text x={Math.min(PAD_L + chartW - 2, Math.max(PAD_L + 2, x))} y={totalH - 8} textAnchor={x < PAD_L + 20 ? "start" : x > PAD_L + chartW - 20 ? "end" : "middle"} fill={CHART.axis} fontSize={fs} fontFamily={CHART.font}>{label}</text>
            </g>
          );
        })}

        {drag && (
          <rect x={Math.min(toX(drag.from), toX(drag.to))} y={PAD_T} width={Math.abs(toX(drag.to) - toX(drag.from))} height={totalH - PAD_T - PAD_B}
            fill="rgb(163 230 53 / 0.08)" stroke="rgb(163 230 53 / 0.6)" strokeWidth={1} pointerEvents="none" />
        )}

        {cx !== null && cursor !== null && (
          <g pointerEvents="none">
            <line x1={cx} y1={PAD_T} x2={cx} y2={totalH - PAD_B} stroke={CHART.cursor} strokeOpacity={0.55} strokeWidth={1} />
            {(() => {
              const label = totalDistM > 0 ? fmtDist(cursor * totalDistM, copy) : `${(cursor * 100).toFixed(1)}%`;
              const w = label.length * 6.2 + 12;
              const x = Math.min(PAD_L + chartW - w, Math.max(PAD_L, cx - w / 2));
              return <>
                <rect x={x} y={totalH - PAD_B + 3} width={w} height={16} rx={3} fill={CHART.cursor} />
                <text x={x + w / 2} y={totalH - PAD_B + 14.5} textAnchor="middle" fill={CHART.bg} fontSize={10} fontWeight={700} fontFamily={CHART.font}>{label}</text>
              </>;
            })()}
          </g>
        )}
      </svg>
      <p className="sr-only" aria-live="polite">
        {cursor !== null ? `${copy("ds.chart.atDist")} ${totalDistM > 0 ? fmtDist(cursor * totalDistM, copy) : `${(cursor * 100).toFixed(0)}%`}: ${readout} (${copy("ds.chart.interp")})` : ""}
      </p>

      {controls && <Overview series={series.speed} view={view} onViewChange={onViewChange} cursor={cursor} padL={PAD_L} padR={PAD_R} width={W} />}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-zinc-800/80 px-4 py-2">
        <span className="flex items-center gap-2 text-2xs text-zinc-400">
          <svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={CHART.cursor} strokeWidth="1.75" /></svg>
          {copy("ds.chart.yourLap")}
        </span>
        {showReference && reference && (
          <span className="flex items-center gap-2 text-2xs text-zinc-400">
            <svg width="22" height="6" aria-hidden="true"><line x1="0" y1="3" x2="22" y2="3" stroke={CHART.ref} strokeWidth="1.5" strokeDasharray="6 3" /></svg>
            {copy("ds.chart.reference")}
          </span>
        )}
        {controls && <span className="hidden text-2xs text-zinc-500 md:inline">{copy("ds.zoom.hint")}</span>}
        <span className="ml-auto text-2xs text-zinc-500">{copy("ds.chart.lapDistance")} →</span>
      </div>
    </div>
  );
}

/** Full-lap overview with the visible window; drag or click to move the window. */
function Overview({ series, view, onViewChange, cursor, padL, padR, width }: {
  series?: { x: number[]; v: number[] }; view: ChartView; onViewChange: (v: ChartView) => void; cursor: number | null; padL: number; padR: number; width: number;
}) {
  const copy = useCopy();
  const H = 30, w = width - padL - padR;
  const path = useMemo(() => {
    if (!series) return "";
    const s = visibleSeries(series.x, series.v, 0, 1, w);
    const max = Math.max(...series.v.filter(Number.isFinite), 1);
    return pathOf(s, f => padL + f * w, v => H - 4 - (v / max) * (H - 8));
  }, [series, w, padL]);
  const grab = useRef<number | null>(null);
  const move = (e: React.PointerEvent<SVGSVGElement>, centre: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const f = ((((e.clientX - rect.left) / rect.width) * width) - padL) / w;
    const span = view.end - view.start;
    if (centre || grab.current === null) onViewChange(clampView({ start: f - span / 2, end: f + span / 2 }));
    else onViewChange(clampView({ start: f - grab.current, end: f - grab.current + span }));
  };
  if (view.end - view.start >= 0.999) return null;
  return (
    <svg viewBox={`0 0 ${width} ${H}`} width="100%" height={H} className="block touch-none border-t border-zinc-800/80 bg-zinc-950" aria-label={copy("ds.zoom.overview")} role="img"
      onPointerDown={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const f = ((((e.clientX - rect.left) / rect.width) * width) - padL) / w;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (f >= view.start && f <= view.end) grab.current = f - view.start; else { grab.current = null; move(e, true); grab.current = (view.end - view.start) / 2; }
      }}
      onPointerMove={e => { if (e.buttons & 1 || e.pointerType !== "mouse") { if (grab.current !== null) move(e, false); } }}
      onPointerUp={() => { grab.current = null; }}
      style={{ cursor: "grab" }}>
      <path d={path} fill="none" stroke={CHART.axis} strokeWidth={1} />
      <rect x={padL} y={0} width={(view.start) * w} height={H} fill="rgb(9 9 11 / 0.7)" />
      <rect x={padL + view.end * w} y={0} width={(1 - view.end) * w} height={H} fill="rgb(9 9 11 / 0.7)" />
      <rect x={padL + view.start * w} y={1} width={Math.max(2, (view.end - view.start) * w)} height={H - 2} fill="none" stroke="rgb(163 230 53 / 0.7)" rx={2} />
      {cursor !== null && <line x1={padL + cursor * w} x2={padL + cursor * w} y1={0} y2={H} stroke={CHART.cursor} strokeOpacity={0.6} />}
    </svg>
  );
}

export const TelemetryChart = memo(TelemetryChartImpl);
