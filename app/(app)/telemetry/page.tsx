"use client";
import { useCopy } from "../../../shared/i18n/react";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Upload, RefreshCw, AlertCircle, Zap,
  Activity, TrendingDown, TrendingUp,
  Cpu, ArrowRight, CheckCircle2, Gauge, ChevronDown, Loader2, FlaskConical, GraduationCap,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { channelColor } from "@/lib/ui/chartTheme";
import { TelemetryChart, FULL_VIEW, type ChartView }  from "@/components/charts/TelemetryChart";
import { LiveTrackMap }    from "@/components/charts/LiveTrackMap";
import { DeltaChart }      from "@/components/charts/DeltaChart";
import { SegmentPanel }    from "@/components/charts/SegmentPanel";
import { CornerDetailPanel } from "@/components/charts/CornerDetailPanel";
import { CoachingPlanPanel } from "@/components/charts/CoachingPlanPanel";
import { CursorHud }         from "@/components/charts/CursorHud";
import { DiagnosticsPanel }  from "@/components/charts/DiagnosticsPanel";
import { CornerFactsPanel }  from "@/components/charts/CornerFactsPanel";
import { WowScreen }       from "./components/WowScreen";
import { useTelemetry }    from "@/context/TelemetryContext";
import { cn }              from "@/lib/utils";
import { useRafThrottle }  from "@/lib/hooks/useRafThrottle";
import { detectTrack }     from "@/lib/tracks/detect";
import type { SegmentInsight } from "@/types/telemetry";

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtMs = (ms: number) =>
  `${Math.floor(ms/60000)}:${String(Math.floor((ms%60000)/1000)).padStart(2,"0")}.${String(ms%1000).padStart(3,"0")}`;

type Ch = { id: string; label: string; color: string; unit: string;
  data: number[]; refData: number[]; min: number; max: number; };
type RightTab = "plan"|"corner"|"segments"|"insights";

// ── Scores: a calibrated scale, not a gauge. Number neutral; status hue only on the short bar.
function scoreTone(v: number) { return v >= 85 ? "bg-success" : v >= 70 ? "bg-warning" : "bg-danger"; }

function ScoreCell({ value, label, primary = false }: { value: number; label: string; primary?: boolean }) {
  const copy = useCopy();
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("flex min-w-0 flex-col justify-center", primary ? "pr-3" : "px-1.5")} title={`${copy(label)}: ${v}/100`}>
      <span className={primary ? "apex-label truncate" : "truncate text-2xs text-zinc-400"}>{copy(label)}</span>
      <span className={cn("apex-value mt-1", primary ? "text-xl" : "text-sm")}>{v}{primary && <span className="apex-unit">/100</span>}</span>
      <span aria-hidden="true" className={cn("mt-1.5 block h-[3px] overflow-hidden rounded-full bg-zinc-800", primary ? "w-14" : "w-10")}>
        <span className={cn("block h-full rounded-full", scoreTone(v))} style={{ width: `${v}%` }} />
      </span>
    </div>
  );
}

// ── Splitter between the visuals and the analysis panel ──────────────────────
const PANEL_MIN = 320, PANEL_MAX = 600;
function PanelSplitter({ width, onChange, label }: { width: number; onChange: (w: number) => void; label: string }) {
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; w: number } | null>(null);
  return (
    <div role="separator" aria-orientation="vertical" aria-label={label} aria-valuemin={PANEL_MIN} aria-valuemax={PANEL_MAX} aria-valuenow={width}
      tabIndex={0} data-dragging={dragging || undefined} className="apex-splitter telemetry-splitter"
      onPointerDown={e => { start.current = { x: e.clientX, w: width }; e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}
      onPointerMove={e => { if (start.current) onChange(start.current.w - (e.clientX - start.current.x)); }}
      onPointerUp={() => { start.current = null; setDragging(false); }}
      onPointerCancel={() => { start.current = null; setDragging(false); }}
      onDoubleClick={() => onChange(400)}
      onKeyDown={e => {
        const step = e.shiftKey ? 64 : 16;
        if (e.key === "ArrowLeft") { e.preventDefault(); onChange(width + step); }
        else if (e.key === "ArrowRight") { e.preventDefault(); onChange(width - step); }
        else if (e.key === "Home") { e.preventDefault(); onChange(PANEL_MAX); }
        else if (e.key === "End") { e.preventDefault(); onChange(PANEL_MIN); }
      }} />
  );
}

// ── Desktop uploads list ──────────────────────────────────────────────────────
interface DS { id: string; filename: string; uploadedAt: string; }

function age(d: string) {
  const m = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return "только что"; if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60); if (h < 24) return `${h} ч`;
  return `${Math.floor(h/24)} дн`;
}

function DesktopUploads({ onFile }: { onFile:(f:File)=>void }) {
  const copy = useCopy();
  const [sessions, setSessions] = useState<DS[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading]   = useState<string|null>(null);
  const [failed, setFailed]     = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch("/api/sessions?all=1");
        if (!r.ok) return;
        const { sessions: all } = await r.json();
        setSessions((all ?? []).sort((a:DS,b:DS) =>
          new Date(b.uploadedAt).getTime()-new Date(a.uploadedAt).getTime()).slice(0,10));
      } catch {}
    };
    load(); const t = setInterval(load,15000); return ()=>clearInterval(t);
  }, []);

  const open = async (s: DS) => {
    setLoading(s.id); setFailed(false);
    try {
      const r = await fetch(`/api/sessions/${s.id}/file`);
      if (!r.ok) throw new Error();
      onFile(new File([await r.blob()], s.filename, { type:"text/plain" }));
    } catch { setFailed(true); }
    finally { setLoading(null); }
  };

  if (!sessions.length) return null;
  const latest = sessions[0];

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface-1">
      <div className="flex items-center gap-3 px-4 py-3">
        <Cpu size={16} className="shrink-0 text-zinc-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-zinc-300">{copy("ds.up.desktopLatest")}</p>
          <p className="truncate font-mono text-xs text-zinc-400">{latest.filename}</p>
        </div>
        <Button size="sm" onClick={() => open(latest)} disabled={loading === latest.id}>
          {loading === latest.id ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : null}{copy("ds.up.open")}
        </Button>
      </div>
      {failed && <p role="alert" className="border-t border-line px-4 py-2 text-xs text-danger">{copy("ds.up.openFailed")}</p>}
      {sessions.length > 1 && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(v=>!v)}
          className="flex w-full items-center gap-1.5 border-t border-line px-4 py-2 text-xs text-zinc-400 transition-colors hover:text-zinc-100">
          <ChevronDown size={13} aria-hidden="true" className={cn("transition-transform", expanded && "rotate-180")} />
          {expanded ? copy("ds.up.desktopLess") : `${copy("ds.up.desktopMore")}: ${sessions.length - 1}`}
        </button>
      )}
      {expanded && (
        <ul className="max-h-56 divide-y divide-zinc-800/70 overflow-y-auto border-t border-line">
          {sessions.slice(1).map(s => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-xs text-zinc-300">{s.filename}</p>
                <p className="text-2xs text-zinc-500">{copy(age(s.uploadedAt))} {copy(" назад")}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => open(s)} disabled={loading===s.id}>
                {loading === s.id ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : null}{copy("ds.up.open")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const ACCEPT = ".csv,.json,.txt,.ld";

function errorHelp(error: string | null) {
  if (error === "ds.err.ibt") return "ds.err.ibtHelp";
  if (error?.startsWith("ds.err.format|")) return "ds.err.formatHelp";
  const e = (error ?? "").toLowerCase();
  if (/колонк|column/.test(e)) return "ds.err.columns";
  if (/json/.test(e)) return "ds.err.json";
  if (/мало|коротк|short|few|ни одной|no data/.test(e)) return "ds.err.short";
  return "ds.err.generic";
}

// ── Idle / error state: upload + onboarding ──────────────────────────────────
function IdleState({ onFile, onSample, error, onDismissError }: { onFile:(f:File)=>void; onSample:()=>void; error?: string | null; onDismissError?: () => void }) {
  const copy = useCopy();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); depth.current = 0; setDragging(false);
    const f = e.dataTransfer.files?.[0]; if (f) onFile(f);
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (f) { onFile(f); e.target.value = ""; }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12 lg:py-14">
        <div className="min-w-0">
          <h1 className="apex-page-title">{copy("ds.up.title")}</h1>
          <p className="apex-intro">{copy("ds.up.lead")}</p>

          {error && (
            <div role="alert" className="mt-6 rounded-xl border border-danger/30 bg-danger/[0.06] p-4">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-zinc-100">{copy("ds.err.title")}</p>
                  <p className="mt-1 font-mono text-xs text-red-300">{error.startsWith("ds.err.format|") ? copy("ds.err.format").replace("{0}", error.split("|")[1]) : copy(error)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">{copy(errorHelp(error))}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>{copy("ds.err.another")}</Button>
                    {onDismissError && <Button size="sm" variant="ghost" onClick={onDismissError}>{copy("ui.205")}</Button>}
                  </div>
                </div>
              </div>
            </div>
          )}

          <input ref={inputRef} id="telemetry-file-input" type="file" accept={ACCEPT} onChange={handleChange} className="sr-only" tabIndex={-1} aria-hidden="true" />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragEnter={e => { e.preventDefault(); depth.current += 1; setDragging(true); }}
            onDragOver={e => { e.preventDefault(); }}
            onDragLeave={e => { e.preventDefault(); depth.current = Math.max(0, depth.current - 1); if (!depth.current) setDragging(false); }}
            onDrop={handleDrop}
            className={cn(
              "group mt-8 flex w-full flex-col items-center gap-4 rounded-xl border border-dashed px-6 py-10 text-center transition-colors sm:py-12",
              dragging ? "border-lime-400 bg-lime-400/[0.05]" : "border-zinc-700 bg-surface-1 hover:border-zinc-600 hover:bg-surface-2",
            )}>
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-lg border transition-colors",
              dragging ? "border-lime-400/50 text-lime-400" : "border-zinc-700 bg-zinc-900 text-zinc-300 group-hover:text-zinc-100")}>
              <Upload size={19} aria-hidden="true" />
            </span>
            <span className="block text-lg font-semibold tracking-tight text-zinc-50">{copy(dragging ? "ds.up.release" : "ds.up.drop")}</span>
            {/* Visual primary action: the whole zone is the button */}
            <span aria-hidden="true" className={buttonVariants({ size: "lg", className: "pointer-events-none" })}>{copy("ds.up.choose")}</span>
            <span className="font-mono text-2xs text-zinc-500">{copy("ds.up.formats")}</span>
            {/* Expected shape of a file: one header row, one row per sample */}
            <span aria-hidden="true" className="mt-2 w-full max-w-md overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 text-left font-mono text-[11px] leading-5">
              <span className="flex items-center justify-between border-b border-zinc-800 px-3 py-1 text-2xs text-zinc-500"><span>lap_01.csv</span><span>{copy("ds.up.example")}</span></span>
              <span className="grid grid-cols-5 px-3 pt-1.5 text-zinc-100">{["time", "speed", "throttle", "brake", "gear"].map((h, i) => <span key={h} className={i === 4 ? "text-zinc-500" : undefined}>{h}</span>)}</span>
              {[["0.00", "212.4", "100", "0", "5"], ["0.02", "212.9", "100", "0", "5"], ["0.04", "213.3", "96", "0", "5"]].map((r, j) => (
                <span key={j} className="grid grid-cols-5 px-3 tabular-nums text-zinc-400 last:pb-1.5">{r.map((v, i) => <span key={i} className={i === 4 ? "text-zinc-600" : undefined}>{v}</span>)}</span>
              ))}
            </span>
          </button>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button variant="outline" onClick={() => onSample()} data-testid="load-sample">
              <FlaskConical size={15} aria-hidden="true" /> {copy("ds.up.sample")}
            </Button>
            <p className="text-xs text-zinc-500">{copy("ds.up.sampleNote")}</p>
          </div>

          <div className="mt-6"><DesktopUploads onFile={onFile} /></div>
        </div>

        <aside className="min-w-0 space-y-6 lg:pt-2" aria-label={copy("ds.up.requirements")}>
          <section className="rounded-xl border border-line bg-surface-1 p-5">
            <h2 className="text-sm font-semibold text-zinc-100">{copy("ds.up.requirements")}</h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="apex-label">{copy("ds.up.required")}</dt>
                <dd className="mt-1 font-mono text-[13px] text-zinc-200">{copy("ds.up.requiredList")}</dd>
              </div>
              <div>
                <dt className="apex-label">{copy("ds.up.optional")}</dt>
                <dd className="mt-1 font-mono text-[13px] leading-relaxed text-zinc-400">{copy("ds.up.optionalList")}</dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-zinc-400">{copy("ds.up.min")}</p>
          </section>

          <section>
            <h2 className="apex-label">{copy("ds.up.sources")}</h2>
            <ul className="mt-3 space-y-2 text-sm text-zinc-300">
              {["ds.up.sim.acc", "ds.up.sim.iracing", "ds.up.sim.rf2", "ds.up.sim.desktop"].map(k => (
                <li key={k} className="flex gap-2.5"><span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-500" />{copy(k)}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="apex-label">{copy("ds.up.next")}</h2>
            <ol className="mt-3 space-y-3">
              {["ds.up.step1", "ds.up.step2", "ds.up.step3"].map((k, i) => (
                <li key={k} className="flex gap-3 text-sm leading-relaxed text-zinc-400">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-zinc-700 font-mono text-2xs text-zinc-300">{i + 1}</span>
                  {copy(k)}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}


// ── Processing state ──────────────────────────────────────────────────────────
function ProcessingState({ status, filename }: { status: string; filename: string | null }) {
  const copy = useCopy();
  const steps = [
    { id: "parsing",   label: "ds.proc.read" },
    { id: "analyzing", label: "ds.proc.analyse" },
  ];
  const current = steps.findIndex(s => s.id === status);
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div role="status" aria-live="polite" className="w-full max-w-sm rounded-xl border border-line bg-surface-1 p-6">
        <div className="flex items-center gap-3">
          <Loader2 size={18} className="animate-spin text-lime-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-100">{copy("ds.proc.title")}</p>
        </div>
        {filename && <p className="mt-1 truncate pl-[30px] font-mono text-xs text-zinc-500">{filename}</p>}
        <ol className="mt-5 space-y-3 border-t border-line pt-5">
          {steps.map(({ id, label }, i) => (
            <li key={id} className={cn("flex items-center gap-3 text-sm", i > current ? "text-zinc-500" : "text-zinc-200")}>
              {i < current
                ? <CheckCircle2 size={16} className="text-success" aria-hidden="true" />
                : i === current
                  ? <span className="flex h-4 w-4 items-center justify-center" aria-hidden="true"><span className="h-2 w-2 animate-pulse rounded-full bg-lime-400" /></span>
                  : <span className="h-4 w-4 rounded-full border border-zinc-700" aria-hidden="true" />}
              {copy(label)}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ── Insight row ───────────────────────────────────────────────────────────────
const CAT_CONFIG: Record<string, { color: string; label: string; badge: "danger" | "success" | "warning" | "accent" }> = {
  brake:    { color: "#f87171", label: "ds.cat.brake",    badge: "danger" },
  throttle: { color: "#4ade80", label: "ds.cat.throttle", badge: "success" },
  speed:    { color: "#fbbf24", label: "ds.cat.line",     badge: "warning" },
  good:     { color: "#a3e635", label: "ds.cat.good",     badge: "accent" },
};

/** Segment insights carry a `type`, not a category; map it for labelling. */
function insightCategory(type: SegmentInsight["type"]): keyof typeof CAT_CONFIG {
  if (type === "early_brake" || type === "late_brake") return "brake";
  if (type === "late_throttle" || type === "early_throttle") return "throttle";
  if (type === "good_segment" || type === "consistent") return "good";
  return "speed";
}

type SegInsight = SegmentInsight & { _segLabel?: string };

function InsightCard({ ins, selected, onSelect, rank, panelId }: {
  ins: SegInsight;
  selected: boolean; onSelect: ()=>void; rank: number; panelId: string;
}) {
  const copy = useCopy();
  const cat = CAT_CONFIG[insightCategory(ins.type)];
  const barWidth = Math.min(100, ins.timeCostMs / 500 * 100);

  return (
    <div className={cn("border-b border-line transition-colors last:border-0", selected ? "bg-surface-2" : "hover:bg-surface-1")}>
      <button type="button" onClick={onSelect} aria-expanded={selected} aria-controls={panelId} className="w-full px-4 py-3.5 text-left">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 w-5 shrink-0 text-right font-mono text-xs text-zinc-500">{rank}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-zinc-100">{copy(ins._segLabel ?? "")}</span>
              <Badge variant={cat.badge}>{copy(cat.label)}</Badge>
              {ins.timeCostMs > 0 && (
                <span className="ml-auto shrink-0 font-mono text-xs font-semibold tabular-nums text-red-300" title={copy("ds.ins.cost")}>
                  +{(ins.timeCostMs / 1000).toFixed(3)}{copy("ui.106")}
                </span>
              )}
            </div>
            <p className={cn("mt-1 text-[13px] leading-relaxed text-zinc-400", !selected && "line-clamp-2")}>{copy(ins.descriptionRu)}</p>
            {ins.timeCostMs > 0 && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-800" aria-hidden="true">
                <div className="h-full rounded-full" style={{ width: `${barWidth}%`, background: cat.color, opacity: 0.75 }} />
              </div>
            )}
          </div>
          <ChevronDown size={14} aria-hidden="true" className={cn("mt-1 shrink-0 text-zinc-500 transition-transform", selected && "rotate-180")} />
        </div>
      </button>

      {selected && (
        <div id={panelId} className="space-y-3 px-4 pb-4 pl-12">
          {ins.userValue !== undefined && ins.refValue !== undefined && (
            <div>
              <p className="apex-label">{copy("ds.ins.evidence")}</p>
              <dl className="mt-1.5 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-line bg-zinc-950 px-3 py-2">
                  <dt className="text-2xs text-zinc-500">{copy("ds.ins.you")}</dt>
                  <dd className="apex-value text-sm">{copy(ins.userValue)}<span className="apex-unit">{copy(ins.unit)}</span></dd>
                </div>
                <div className="rounded-md border border-line bg-zinc-950 px-3 py-2">
                  <dt className="text-2xs text-zinc-500">{copy("ds.ins.ref")}</dt>
                  <dd className="apex-value text-sm text-zinc-300">{copy(ins.refValue)}<span className="apex-unit">{copy(ins.unit)}</span></dd>
                </div>
              </dl>
            </div>
          )}
          {ins.academyModuleTitleRu && (
            <Link href={ins.academyModuleId ? `/academy?module=${ins.academyModuleId}` : "/academy"} className="inline-flex items-center gap-1.5 text-xs font-medium text-lime-400 hover:text-lime-300">
              <GraduationCap size={14} aria-hidden="true" />
              <span>{copy("ds.ins.academy")}: {copy(ins.academyModuleTitleRu)}</span>
              <ArrowRight size={12} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}


// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
function Metric({ label, children, className, title }: { label: string; children: React.ReactNode; className?: string; title?: string }) {
  return (
    <div className={cn("shrink-0 px-2.5 py-2.5 xl:px-3", className)} title={title}>
      <p className="apex-label mb-1 whitespace-nowrap">{label}</p>
      <div className="whitespace-nowrap">{children}</div>
    </div>
  );
}

function Signed({ ms, size = "text-base" }: { ms: number; size?: string }) {
  const copy = useCopy();
  const slower = ms > 0;
  const Icon = slower ? TrendingUp : TrendingDown;
  return (
    <span className={cn("apex-value inline-flex items-center gap-1", size, slower ? "text-red-300" : ms < 0 ? "text-teal-300" : "text-zinc-300")}>
      {ms !== 0 && <Icon size={14} aria-hidden="true" />}
      {slower ? "+" : ms < 0 ? "−" : "±"}{Math.abs(ms / 1000).toFixed(3)}<span className="apex-unit">{copy("ui.106")}</span>
    </span>
  );
}

const TABS: { id: RightTab; label: string }[] = [
  { id: "plan", label: "ds.tab.plan" },
  { id: "corner", label: "ds.tab.corner" },
  { id: "insights", label: "ds.tab.insights" },
  { id: "segments", label: "ds.tab.segments" },
];

export default function TelemetryPage() {
  const copy = useCopy();
  const {
    uploadState, chartChannels, handleFile, reset, loadSampleData,
    wowSummary, showWow, dismissWow, refLap,
  } = useTelemetry();
  const { status, error, filename, parsedLap, analysisResult } = uploadState;

  const [metricsExpanded, setMetricsExpanded] = useState(false);
  const [mobileView, setMobileView] = useState("overview");
  const [visibleCh, setVisibleCh] = useState(["speed","throttle","brake","delta"]);
  const [rightTab,  setRightTab]  = useState<RightTab>("plan");
  const [selIns,    setSelIns]    = useState<number|null>(null);
  const [cursorProg, setCursorProg] = useState<number|null>(null);
  // Visible lap-fraction window shared by every chart and the track map.
  const [view, setView] = useState<ChartView>(FULL_VIEW);
  // Per-channel charts mount only while their disclosure is open.
  const [channelsOpen, setChannelsOpen] = useState(false);
  useEffect(() => { setView(FULL_VIEW); setCursorProg(null); }, [parsedLap]);
  // rAF-throttled cursor setter — coalesces 60+/sec pointer events into 1 update/frame
  const setCursorProgThrottled = useRafThrottle(setCursorProg);
  const [selectedCorner, setSelectedCorner] = useState<string|null>(null);
  const newLapInput = useRef<HTMLInputElement>(null);

  // Auto-select worst corner when analysis loads
  React.useEffect(() => {
    if (analysisResult?.cornerDetails && analysisResult.cornerDetails.length > 0 && !selectedCorner) {
      const worst = [...analysisResult.cornerDetails].sort((a,b) => b.totalDeltaMs - a.totalDeltaMs)[0];
      setSelectedCorner(worst.segmentId);
    }
  }, [analysisResult, selectedCorner]);

  // Analysis panel width: adjustable (drag or arrow keys), remembered per viewer.
  const [panelW, setPanelWState] = useState(400);
  useEffect(() => { try { const v = Number(localStorage.getItem("apex_panel_w")); if (v >= PANEL_MIN && v <= PANEL_MAX) setPanelWState(v); } catch {} }, []);
  const setPanelW = (w: number) => { const v = Math.round(Math.max(PANEL_MIN, Math.min(PANEL_MAX, w))); setPanelWState(v); try { localStorage.setItem("apex_panel_w", String(v)); } catch {} };

  const toggleCh = (id: string) =>
    setVisibleCh(p => p.includes(id) ? p.length>1?p.filter(c=>c!==id):p : [...p,id]);

  const channels   = ((chartChannels as Ch[]|null) ?? [])
    .filter(c => (analysisResult?.hasReference ?? false) || c.id !== "delta");
  const lapTimeStr = parsedLap ? fmtMs(parsedLap.lapTimeMs) : "—";
  const refTimeMs  = analysisResult ? parsedLap!.lapTimeMs - analysisResult.totalTimeDeltaMs : 0;
  const refTimeStr = refTimeMs ? fmtMs(refTimeMs) : "—";
  const gapMs      = analysisResult?.totalTimeDeltaMs ?? 0;
  const totalDistM = parsedLap?.rows.at(-1)?.lapDist ?? 0;
  const isSample   = filename === "sample_lap.csv";

  const detected = React.useMemo(() => detectTrack(filename), [filename]);
  // geometry fallback id (only the few hand-built tracks); derived shape covers the rest
  const detectedTrackId = detected.id ?? "monza";
  const detectedTrackName = detected.name;

  const allInsights = (analysisResult?.segmentAnalyses
    .flatMap(sa=>sa.insights.map(i=>({...i,_segLabel:sa.segment.label})))
    .filter(i=>i.type!=="good_segment") ?? []) as SegInsight[];

  const onTabKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex(t => t.id === rightTab);
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % TABS.length;
    if (e.key === "ArrowLeft") n = (i - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") n = 0;
    if (e.key === "End") n = TABS.length - 1;
    if (n >= 0) { e.preventDefault(); setRightTab(TABS[n].id); document.getElementById(`tab-${TABS[n].id}`)?.focus(); }
  };

  return (
    <div className="telemetry-workspace h-full flex flex-col bg-zinc-950 overflow-hidden" data-view={mobileView}>

      {showWow && wowSummary && (
        <WowScreen summary={wowSummary} onDismiss={dismissWow}
          lapTimeStr={lapTimeStr} levelProgress={null} driverRank={null} xpEarned={50} />
      )}

      <input ref={newLapInput} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={e => { const f = e.target.files?.[0]; if (f) { handleFile(f); e.target.value = ""; } }} />

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      {status === "done" && (
        <div className="telemetry-toolbar flex min-h-12 shrink-0 items-center gap-3 border-b border-line bg-zinc-950 px-4">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <Activity size={15} className="shrink-0 text-zinc-500" aria-hidden="true" />
            <span className="hidden text-zinc-400 sm:inline">{copy("ui.202")}</span>
            <span className="hidden text-zinc-600 sm:inline" aria-hidden="true">/</span>
            <span className="truncate font-mono text-[13px] text-zinc-100" title={filename ?? undefined}>{filename}</span>
            {isSample && <Badge variant="info" className="ml-1">{copy("ds.sample.badge")}</Badge>}
            {isSample && <span className="hidden truncate text-xs text-zinc-400 xl:inline">{copy("ds.sample.note")}</span>}
          </div>
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={reset} aria-label={copy(" Сброс").trim()} className="px-2 sm:px-3">
            <RefreshCw size={13} aria-hidden="true" /> <span className="hidden sm:inline">{copy(" Сброс")}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => newLapInput.current?.click()}>
            <Upload size={13} aria-hidden="true" /> {copy("ds.newLap")}
          </Button>
        </div>
      )}

      {/* ── STATES ──────────────────────────────────────────────────────────── */}
      {(status==="idle"||status==="error") && (
        <IdleState onFile={handleFile} onSample={loadSampleData}
          error={status === "error" ? error : null} onDismissError={reset} />
      )}

      {(status==="parsing"||status==="analyzing") && (
        <ProcessingState status={status} filename={filename} />
      )}

      {/* ── ANALYSIS ────────────────────────────────────────────────────────── */}
      {status==="done" && analysisResult && channels.length>0 && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">

          {isSample && (
            <p className="border-b border-info/20 bg-info/[0.06] px-4 py-2 text-xs text-sky-200 xl:hidden">{copy("ds.sample.note")}</p>
          )}

          {/* ── METRICS BAR ──────────────────────────────────────────────────── */}
          <div className={cn(metricsExpanded && "metrics-expanded", "telemetry-metrics flex shrink-0 flex-wrap items-stretch border-b border-line bg-zinc-950")}>

            <button type="button" aria-expanded={metricsExpanded} onClick={() => setMetricsExpanded(v => !v)}
              className="order-last flex min-h-11 items-center gap-1 px-4 text-xs font-medium text-zinc-300 md:hidden">
              <ChevronDown size={14} aria-hidden="true" className={cn("transition-transform", metricsExpanded && "rotate-180")} />
              {copy(metricsExpanded ? "internal.lessMetrics" : "internal.moreMetrics")}
            </button>

            {/* Lap times — measured */}
            <div className="flex shrink-0 items-stretch divide-x divide-zinc-800/70 border-r border-line">
              <Metric label={copy("ds.m.lap")}>
                <span className="apex-value text-xl">{lapTimeStr}</span>
                {analysisResult.hasReference && (
                  <span className="mt-0.5 block font-mono text-2xs text-zinc-500">
                    {copy(analysisResult.referenceSource === "personal" ? "Ваш лучший" : "Эталон")} {refTimeStr}
                  </span>
                )}
              </Metric>
              {analysisResult.hasReference ? (
                <Metric label={copy("ds.m.gap")}><Signed ms={gapMs} size="text-lg" /></Metric>
              ) : (
                <div className="flex items-center px-4">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 px-2 py-1 text-xs text-zinc-400">
                    <Gauge size={13} aria-hidden="true" />{copy("ui.208")}
                  </span>
                </div>
              )}
            </div>

            {/* Sectors */}
            {analysisResult.sectors.length>0 && (
              <div className="secondary-metric flex shrink-0 items-stretch divide-x divide-zinc-800/70 border-r border-line">
                {[...analysisResult.sectors].sort((a, b) => a.sectorIdx - b.sectorIdx).map(s => (
                  <Metric key={s.sectorIdx} label={`${copy("ui.209")}${s.sectorIdx+1}`}>
                    <span className="apex-value text-sm">{(s.userTimeMs/1000).toFixed(3)}</span>
                    {analysisResult.hasReference && (
                      <span className={cn("mt-1 block font-mono text-2xs tabular-nums", s.deltaMs>0 ? "text-red-300" : s.deltaMs<0 ? "text-teal-300" : "text-zinc-500")}>
                        {s.deltaMs>0?"+":s.deltaMs<0?"−":"±"}{Math.abs(s.deltaMs/1000).toFixed(3)}
                      </span>
                    )}
                  </Metric>
                ))}
              </div>
            )}

            {/* Scores — derived */}
            <div className="secondary-metric flex shrink-0 items-stretch border-r border-line px-3 py-2.5" role="group" aria-label={copy("ds.m.scores")}>
              <ScoreCell value={analysisResult.overallScore} label={copy("ui.028")} primary />
              {analysisResult.subScores && (
                <div className="flex items-stretch border-l border-zinc-800/70 pl-1">
                  <ScoreCell value={analysisResult.subScores.braking}     label={copy("ui.210")} />
                  <ScoreCell value={analysisResult.subScores.throttle}    label={copy("ui.191")} />
                  <ScoreCell value={analysisResult.subScores.lines}       label={copy("ui.211")} />
                  <ScoreCell value={analysisResult.subScores.consistency} label={copy("ui.212")} />
                </div>
              )}
            </div>

            {/* Channel stats — measured */}
            <div className="secondary-metric flex shrink-0 grow items-stretch">
              {parsedLap && (
                <>
                  <Metric label={copy("ds.m.maxSpeed")}><span className="apex-value text-sm">{Math.round(parsedLap.channelStats.maxSpeed)}<span className="apex-unit">{copy("ui.024")}</span></span></Metric>
                  <Metric label={copy("ds.m.avgThrottle")}><span className="apex-value text-sm">{Math.round(parsedLap.channelStats.avgThrottle)}<span className="apex-unit">%</span></span></Metric>
                  <Metric label={copy("ds.m.brakeEvents")}><span className="apex-value text-sm">{parsedLap.channelStats.brakingEvents.length}</span></Metric>
                </>
              )}
              {analysisResult.optimalLap.potentialGainMs>0 && (
                <Metric label={copy("ui.163")} className="ml-auto border-l border-line">
                  <span className="apex-value inline-flex items-center gap-1.5 text-sm text-lime-300"><Zap size={13} className="text-lime-400" aria-hidden="true"/>−{(analysisResult.optimalLap.potentialGainMs/1000).toFixed(3)}<span className="apex-unit">{copy("ui.106")}</span></span>
                </Metric>
              )}
            </div>
          </div>

          {/* ── LIVE CURSOR STRIP: its own fixed-height row, always present ─────
              Toolbar → score strip → live cursor strip → main content. Reserving the
              row means hovering a chart changes values only — never layout — and the
              strip can never cover the track map. */}
          <div className="telemetry-cursor-strip shrink-0 border-b border-line">
            <CursorHud userLap={parsedLap} refLap={refLap} cursorProgress={cursorProg}/>
          </div>

          <div className="telemetry-view-switch" role="group" aria-label={copy("ds.ws.view")}>
            {[["overview", "ds.ws.overview"], ["charts", "ds.ws.charts"], ["map", "ds.ws.map"], ["analysis", "ds.ws.analysis"]].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mobileView === id} onClick={() => setMobileView(id)}>{copy(label)}</button>
            ))}
          </div>

          {/* ── MAIN AREA: charts left, analysis right ──────────────────────── */}
          <div className="telemetry-panels flex-1 min-h-0 flex overflow-hidden">

            {/* LEFT: Map + Charts */}
            <div className="telemetry-visuals flex-1 min-w-0 flex flex-col overflow-y-auto">
              {/* Desktop: the map is pinned at the top of the scrolling visuals column, so
                  scrolling to the charts never slides its header (incl. the schematic-outline
                  warning) or the top of the outline out of view. Stacked layout: normal flow. */}
              <div className="telemetry-map shrink-0 border-b border-line bg-zinc-950 lg:sticky lg:top-0 lg:z-10" style={{ height: "clamp(280px, 38vh, 440px)" }}>
                <LiveTrackMap
                  trackId={detectedTrackId}
                  trackName={detectedTrackName}
                  trackKnown={detected.known}
                  userRows={parsedLap?.rows ?? []}
                  refRows={refLap?.rows}
                  cursorProgress={cursorProg}
                  segmentAnalyses={analysisResult?.segmentAnalyses}
                  delta={analysisResult?.delta}
                  onCornerClick={(segmentId) => {
                    setSelectedCorner(segmentId);
                    setRightTab("corner");
                    setMobileView("analysis");
                  }}
                  selectedSegmentId={selectedCorner}
                  onCursorChange={setCursorProg}
                  view={view}
                  className="w-full h-full"
                />
              </div>

              <div className="telemetry-charts min-w-0">
                <TelemetryChart
                  user={parsedLap?.rows ?? []}
                  reference={analysisResult.hasReference ? refLap?.rows : null}
                  delta={analysisResult.hasReference ? analysisResult.delta.cumulativeDeltaS : null}
                  visibleChannels={visibleCh}
                  totalDistM={totalDistM}
                  view={view}
                  onViewChange={setView}
                  cursor={cursorProg}
                  onCursorChange={setCursorProgThrottled}
                  showReference={analysisResult.hasReference}
                  controls
                  toolbarStart={
                    <div className="flex flex-wrap items-center gap-1" role="group" aria-label={copy("ds.ch.channels")}>
                      {channels.map(ch => {
                        const on = visibleCh.includes(ch.id);
                        return (
                          <button key={ch.id} type="button" aria-pressed={on} onClick={() => toggleCh(ch.id)} className="apex-channel">
                            <span aria-hidden="true" className="h-[3px] w-3 rounded-full" style={{ background: channelColor(ch.id), opacity: on ? 1 : 0.35 }}/>
                            {copy(`ds.chart.${ch.id}`)}
                          </button>
                        );
                      })}
                    </div>
                  }
                  className="w-full shrink-0"/>

                {analysisResult.hasReference && (
                  <section className="shrink-0 border-t border-line" aria-label={copy("ui.477")}>
                    <div className="flex items-center gap-2 px-4 pb-1 pt-3">
                      <h3 className="text-xs font-semibold text-zinc-200">{copy("ui.477")}</h3>
                      <span className="text-2xs text-zinc-500">{copy("ds.m.derived")}</span>
                    </div>
                    <DeltaChart delta={analysisResult.delta} totalDistM={totalDistM} height={110} className="w-full"
                      view={view} cursor={cursorProg} onCursorChange={setCursorProgThrottled}/>
                  </section>
                )}

                {channels.filter(ch => visibleCh.includes(ch.id) && ch.id !== "delta").length > 0 && (
                  <details className="group border-t border-line" onToggle={e => setChannelsOpen((e.currentTarget as HTMLDetailsElement).open)}>
                    <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm text-zinc-300 hover:text-zinc-50">
                      <ChevronDown size={14} aria-hidden="true" className="-rotate-90 transition-transform group-open:rotate-0" />
                      {copy("ds.ch.individual")}
                    </summary>
                    {channelsOpen && <div className="grid grid-cols-1 gap-px bg-zinc-800/60 sm:grid-cols-2">
                      {channels.filter(ch => visibleCh.includes(ch.id) && ch.id !== "delta").map(ch => (
                        <div key={ch.id} className="bg-zinc-950">
                          <TelemetryChart user={parsedLap?.rows ?? []} reference={analysisResult.hasReference ? refLap?.rows : null}
                            visibleChannels={[ch.id]} totalDistM={totalDistM} view={view} onViewChange={setView}
                            cursor={cursorProg} onCursorChange={setCursorProgThrottled}
                            showReference={analysisResult.hasReference} height={120} />
                        </div>
                      ))}
                    </div>}
                  </details>
                )}
              </div>
            </div>

            <PanelSplitter width={panelW} onChange={setPanelW} label={copy("ds.ws.resize")} />

            {/* RIGHT: Analysis panel */}
            <div className="telemetry-analysis shrink-0 flex flex-col bg-zinc-950 overflow-hidden" style={{ width: panelW }}>

              <div role="tablist" aria-label={copy("ds.tab.label")} onKeyDown={onTabKey} className="flex shrink-0 border-b border-line px-1">
                {TABS.map(({ id, label }) => (
                  <button key={id} id={`tab-${id}`} role="tab" type="button" aria-selected={rightTab===id} aria-controls={`panel-${id}`}
                    tabIndex={rightTab===id ? 0 : -1} onClick={() => setRightTab(id)} className="apex-tab flex-1">
                    {copy(label)}
                  </button>
                ))}
              </div>

              <div id={`panel-${rightTab}`} role="tabpanel" aria-labelledby={`tab-${rightTab}`} tabIndex={0} className="flex-1 overflow-y-auto min-h-0 focus-visible:outline-none">

                {rightTab==="plan" && (
                  analysisResult.coachingPlan
                    ? <CoachingPlanPanel plan={analysisResult.coachingPlan}/>
                    : <DiagnosticsPanel report={analysisResult.diagnostics}/>
                )}

                {rightTab==="corner" && (
                  analysisResult.hasReference ? (
                  <div>
                    <div className="flex flex-wrap gap-1.5 border-b border-line px-3 py-3">
                      {analysisResult.cornerDetails?.length ? analysisResult.cornerDetails.map(cd => (
                        <button key={cd.segmentId} type="button" aria-pressed={selectedCorner === cd.segmentId} onClick={() => setSelectedCorner(cd.segmentId)}
                          className="apex-chip font-mono">
                          {copy(cd.cornerLabel)}
                          <span className={cn("font-semibold tabular-nums",
                            cd.totalDeltaMs > 100 ? "text-red-300" :
                            cd.totalDeltaMs > 30 ? "text-amber-300" :
                            cd.totalDeltaMs < -30 ? "text-teal-300" : "text-zinc-400")}>
                            {cd.totalDeltaMs > 0 ? "+" : cd.totalDeltaMs < 0 ? "−" : "±"}{Math.abs(cd.totalDeltaMs/1000).toFixed(2)}
                          </span>
                        </button>
                      )) : (
                        <p className="py-2 text-xs text-zinc-400">{copy("ui.222")}</p>
                      )}
                    </div>
                    {selectedCorner && analysisResult.cornerDetails ? (
                      (() => {
                        const detail = analysisResult.cornerDetails.find(c => c.segmentId === selectedCorner);
                        return detail ? <CornerDetailPanel detail={detail}/> :
                          <div className="p-6 text-center text-sm text-zinc-400">{copy("ui.223")}</div>;
                      })()
                    ) : (
                      <div className="space-y-2 px-4 py-12 text-center">
                        <p className="text-sm text-zinc-300">{copy("ui.224")}</p>
                        <p className="text-xs text-zinc-500">{copy("ui.225")}</p>
                      </div>
                    )}
                  </div>
                  ) : (
                    <CornerFactsPanel
                      lap={parsedLap}
                      segments={analysisResult.segmentAnalyses
                        .filter(sa => sa.segment.type === "corner")
                        .map(sa => sa.segment)}
                      diagnostics={analysisResult.diagnostics}
                    />
                  )
                )}

                {rightTab==="insights" && (
                  analysisResult.hasReference ? (
                    <div>
                      <div className="space-y-2 border-b border-line px-4 py-3">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-zinc-100">{copy("ds.ins.count").replace("{0}", String(allInsights.length))}</p>
                          <Signed ms={gapMs} size="text-xs" />
                        </div>

                        {analysisResult.patterns?.map((p,i) => (
                          <div key={i} className="flex items-start gap-2 rounded-lg border border-warning/20 bg-warning/[0.05] px-3 py-2">
                            <Activity size={14} className="mt-0.5 shrink-0 text-warning" aria-hidden="true"/>
                            <p className="text-xs leading-relaxed text-amber-100">{copy(p)}</p>
                          </div>
                        ))}

                        {analysisResult.strengthMessages?.map((s,i) => (
                          <div key={i} className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/[0.05] px-3 py-1.5">
                            <CheckCircle2 size={14} className="shrink-0 text-success" aria-hidden="true"/>
                            <p className="text-xs text-emerald-200">{copy(s)}</p>
                          </div>
                        ))}
                      </div>

                      {allInsights.length===0 ? (
                        <div className="flex flex-col items-center space-y-3 px-4 py-12 text-center">
                          <CheckCircle2 size={24} className="text-success" aria-hidden="true"/>
                          <div>
                            <p className="text-sm font-semibold text-zinc-100">{copy("ui.227")}</p>
                            <p className="mt-1 text-xs text-zinc-400">{copy("ui.228")}</p>
                          </div>
                        </div>
                      ) : allInsights.map((ins, i) => (
                        <InsightCard key={i} ins={ins} rank={i+1} panelId={`insight-${i}`}
                          selected={selIns===i}
                          onSelect={() => setSelIns(selIns===i?null:i)}/>
                      ))}
                    </div>
                  ) : (
                    <DiagnosticsPanel report={analysisResult.diagnostics}/>
                  )
                )}

                {rightTab==="segments" && (
                  <SegmentPanel segmentAnalyses={analysisResult.segmentAnalyses}
                    totalTimeDeltaMs={analysisResult.totalTimeDeltaMs}
                    hasReference={analysisResult.hasReference}/>
                )}

              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
