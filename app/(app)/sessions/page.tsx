"use client";
import { useCopy, useLang, locales } from "../../../shared/i18n/react";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Activity, Clock, CheckCircle, AlertCircle, Loader,
  Monitor, Globe, ChevronRight, RefreshCw, Gauge,
  TrendingDown, Upload, Zap, Layers,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonVariants } from "@/components/ui/Button";
import { AppPage, PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";
import Link from "next/link";
import type { TelemetrySession } from "@/lib/storage/sessions";

// ─── Types ────────────────────────────────────────────────────────────────────

type SessionStatus = TelemetrySession["status"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function statusConfig(s: SessionStatus) {
  const map = {
    pending:    { label: "В очереди",   icon: Clock,        color: "text-zinc-400",  bg: "bg-zinc-500/10", border: "border-zinc-500/25" },
    processing: { label: "Анализ...",   icon: Loader,       color: "text-blue-400",  bg: "bg-blue-400/10", border: "border-blue-400/25" },
    ready:      { label: "Готово",      icon: CheckCircle,  color: "text-emerald-300",  bg: "bg-emerald-400/10", border: "border-emerald-400/25" },
    error:      { label: "Ошибка",      icon: AlertCircle,  color: "text-red-400",   bg: "bg-red-400/10",  border: "border-red-400/25"  },
  };
  return map[s] ?? map.pending;
}

function formatLapTime(ms: number | null): string {
  if (!ms) return "—";
  const m   = Math.floor(ms / 60000);
  const s   = Math.floor((ms % 60000) / 1000);
  const mil = ms % 1000;
  return `${m}:${String(s).padStart(2, "0")}.${String(mil).padStart(3, "0")}`;
}

function formatSize(bytes: number): string {
  if (bytes < 1024)        return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function relativeTime(iso: string, locale: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000)    return "только что";
  if (diff < 3_600_000) return `${Math.round(diff / 60_000)} мин назад`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)} ч назад`;
  return new Date(iso).toLocaleDateString(locale);
}

// ─── Session card ─────────────────────────────────────────────────────────────

function SessionCard({ session }: { session: TelemetrySession }) {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const cfg      = statusConfig(session.status);
  const StatusIcon = cfg.icon;
  const isDesktop = session.source === "desktop";

  return (
    <div className="rounded-xl border border-line bg-surface-1 transition-colors hover:border-line-strong group">
      <div className="flex items-start gap-3 p-4">
        {/* Source icon */}
        <div className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
          "border border-zinc-800 bg-zinc-950"
        )}>
          {isDesktop
            ? <Monitor size={16} className={session.status === "ready" ? "text-emerald-300" : "text-zinc-400"} />
            : <Globe   size={16} className={session.status === "ready" ? "text-emerald-300" : "text-zinc-400"} />
          }
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <p className="text-sm font-medium text-zinc-100 truncate" title={session.filename}>
                {session.filename}
              </p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {session.detectedTrack && (
                  <span className="text-xs text-zinc-400">{copy(session.detectedTrack)}</span>
                )}
                {session.detectedCar && (
                  <span className="text-xs text-zinc-400">{copy(session.detectedCar)}</span>
                )}
                {!session.detectedTrack && !session.detectedCar && (
                  <span className="text-xs text-zinc-500">{copy("ui.120")}</span>
                )}
              </div>
            </div>
            <div className={cn(
              "flex h-6 items-center gap-1.5 rounded border px-2 text-2xs font-medium shrink-0",
              cfg.color, cfg.bg, cfg.border
            )}>
              <StatusIcon
                size={12} aria-hidden="true"
                className={session.status === "processing" ? "animate-spin" : ""}
              />
              {copy(cfg.label)}
            </div>
          </div>

          {/* Stats row */}
          {session.status === "ready" && (
            <div className="flex items-center gap-4 mt-2 flex-wrap">
              {session.lapTimeMs && (
                <div>
                  <p className="apex-label mb-1">{copy("ui.121")}</p>
                  <p className="text-sm font-mono tabular text-zinc-50">{copy(formatLapTime(session.lapTimeMs))}</p>
                </div>
              )}
              {session.totalDeltaMs !== null && (
                <div>
                  <p className="apex-label mb-1">{copy("ui.122")}</p>
                  <p className={cn("text-sm font-mono tabular", session.totalDeltaMs > 0 ? "text-red-400" : "text-teal-300")}>
                    {copy(session.totalDeltaMs > 0 ? "+" : "")}
                    {copy((session.totalDeltaMs / 1000).toFixed(3))}{copy("ui.106")}</p>
                </div>
              )}
              {session.overallScore !== null && (
                <div>
                  <p className="apex-label mb-1">{copy("ui.123")}</p>
                  <p className="text-sm font-mono tabular text-zinc-200">{copy(session.overallScore)}<span className="text-zinc-500">/100</span></p>
                </div>
              )}
              {session.insightsCount !== null && session.insightsCount > 0 && (
                <div>
                  <p className="apex-label mb-1">{copy("ui.124")}</p>
                  <p className="text-sm font-mono tabular text-zinc-200">{copy(session.insightsCount)}</p>
                </div>
              )}
            </div>
          )}

          {session.error && (
            <p className="text-xs text-red-400 mt-1.5 bg-red-400/5 border border-red-400/20 rounded px-2 py-1">
              {copy(session.error)}
            </p>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between mt-2.5">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
              <span>{copy(isDesktop ? "Десктоп" : "Браузер")}</span>
              <span>·</span>
              <span>{copy(formatSize(session.sizeBytes))}</span>
              <span>·</span>
              <span>{copy(relativeTime(session.uploadedAt, locales[displayLang]))}</span>
            </div>
            {session.status === "ready" && (
              <Link href="/telemetry" className="flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-zinc-50 transition-colors">
                {copy("Анализ ")}<ChevronRight size={13} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Stats bar ────────────────────────────────────────────────────────────────

function StatsBar({ sessions }: { sessions: TelemetrySession[] }) {
  const copy = useCopy();
  const ready    = sessions.filter((s) => s.status === "ready").length;
  const desktop  = sessions.filter((s) => s.source === "desktop").length;
  const scored   = sessions.filter((s) => s.overallScore !== null);
  const avgScore = scored.length ? Math.round(scored.reduce((a, s) => a + (s.overallScore ?? 0), 0) / scored.length) : null;
  return (
    <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-zinc-800/80 sm:grid-cols-4">
      {[
        { label: "Всего сессий",    value: sessions.length },
        { label: "Готово к анализу", value: ready },
        { label: "С десктопа",      value: desktop },
        { label: "Ср. оценка",      value: avgScore ?? "—" },
      ].map(({ label, value }) => (
        <div key={label} className="bg-surface-1 px-4 py-3">
          <dt className="apex-label">{copy(label)}</dt>
          <dd className="apex-value mt-1.5 text-xl">{copy(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SessionsPage() {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const [sessions, setSessions]   = useState<TelemetrySession[]>([]);
  const [loading,  setLoading]    = useState(true);
  const [failed, setFailed] = useState(false);
  const pendingRequest = useRef<AbortController | null>(null);
  const [filter,   setFilter]     = useState<"all" | "desktop" | "browser" | "ready">("all");

  const fetchSessions = useCallback(async () => {
    if (document.hidden || pendingRequest.current) return;
    const controller = new AbortController();
    pendingRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const res  = await fetch("/api/sessions", { signal: controller.signal });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error("Sessions unavailable");
      if (pendingRequest.current !== controller) return;
      setSessions(previous => JSON.stringify(previous) === JSON.stringify(data.sessions ?? []) ? previous : data.sessions ?? []);
      setFailed(false);
    } catch {
      if (pendingRequest.current === controller) setFailed(true);
    } finally {
      clearTimeout(timeout);
      if (pendingRequest.current === controller) {
        pendingRequest.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchSessions();
    // Auto-refresh every 5s to pick up processing completions
    const id = setInterval(fetchSessions, 5000);
    const onVisible = () => { if (!document.hidden) void fetchSessions(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      const pending = pendingRequest.current;
      pendingRequest.current = null;
      pending?.abort();
    };
  }, [fetchSessions]);

  const filtered = sessions.filter((s) => {
    if (filter === "desktop") return s.source === "desktop";
    if (filter === "browser") return s.source === "browser";
    if (filter === "ready")   return s.status === "ready";
    return true;
  });

  return (
    <AppPage className="animate-fade-in">
      <PageHeader
        section={copy("ds.nav.analyse")}
        title={copy("Saved uploads")}
        description={copy("ds.ss.desc")}
        actions={<>
          <Button variant="ghost" size="md" onClick={fetchSessions}><RefreshCw size={14} aria-hidden="true" />{copy("ui.135")}</Button>
          <Link href="/telemetry" className={buttonVariants({ size: "md" })}><Upload size={15} aria-hidden="true" />{copy("ui.136")}</Link>
        </>}
      />

      <div className="mt-8">
      {failed && <p role="alert" className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/[0.05] p-4 text-sm text-amber-200">{copy("performance.sessionsError")}</p>}
      {loading ? (
        <div role="status" aria-live="polite" className="space-y-3">
          <span className="sr-only">{copy("ds.ss.loading")}</span>
          {[0, 1, 2].map(i => <div key={i} className="h-[104px] animate-pulse rounded-xl border border-line bg-surface-1" style={{ animationDelay: `${i * 120}ms` }} />)}
        </div>
      ) : failed && sessions.length === 0 ? null : sessions.length === 0 ? (
        <section aria-labelledby="ss-empty">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
            <div>
              <h2 id="ss-empty" className="apex-section-title">{copy("No saved uploads yet")}</h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-zinc-400">{copy("ui.138")}</p>
            </div>
            {/* How files arrive here — the two real paths into Saved uploads */}
            <ol aria-label={copy("ds.ss.flow")} className="grid grid-cols-[minmax(0,1fr)_24px_minmax(0,1fr)_24px_minmax(0,1fr)] items-center font-mono text-[11px] text-zinc-400">
              {[["ds.ss.flowSim", Monitor], ["ds.ss.flowSaved", Layers], ["ds.ss.flowAnalysis", Activity]].map(([k, Icon], i) => {
                const I = Icon as typeof Monitor;
                return [
                  i > 0 && <li key={`a${i}`} aria-hidden="true" className="h-px bg-zinc-700" />,
                  <li key={k as string} className={cn("flex flex-col items-center gap-2 rounded-lg border px-2 py-4 text-center", i === 1 ? "border-zinc-600 bg-surface-1 text-zinc-100" : "border-zinc-800")}>
                    <I size={16} aria-hidden="true" className={i === 1 ? "text-zinc-100" : "text-zinc-500"} />{copy(k as string)}
                  </li>,
                ];
              })}
            </ol>
          </div>
          <div className="mt-10 grid gap-x-10 border-t border-line sm:grid-cols-2">
            <div className="py-6">
              <p className="flex items-center gap-2 text-[15px] font-medium text-zinc-100"><Monitor size={15} className="text-zinc-400" aria-hidden="true" />{copy("ds.ss.optDesktop")}</p>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-400">{copy("ds.ss.optDesktopBody")}</p>
              <Link href="/download" className={buttonVariants({ size: "sm", variant: "outline", className: "mt-4" })}>{copy("ds.ss.getDesktop")}</Link>
            </div>
            <div className="border-t border-line py-6 sm:border-t-0">
              <p className="flex items-center gap-2 text-[15px] font-medium text-zinc-100"><Upload size={15} className="text-zinc-400" aria-hidden="true" />{copy("ds.ss.optManual")}</p>
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-400">{copy("ds.ss.optManualBody")}</p>
              <Link href="/telemetry" className={buttonVariants({ size: "sm", variant: "outline", className: "mt-4" })}>{copy("ui.140")}</Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <StatsBar sessions={sessions} />

          {sessions.filter((s) => s.source === "desktop").length === 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-line px-4 py-3">
              <Monitor size={16} className="shrink-0 text-zinc-400" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-100">{copy("ui.141")}</p>
                <p className="mt-0.5 text-xs text-zinc-400">{copy("ui.142")}</p>
              </div>
              <Link href="/download" className={buttonVariants({ size: "sm", variant: "outline" })}>{copy("ui.143")}</Link>
            </div>
          )}

          <div className="apex-segmented mb-4 max-w-full overflow-x-auto" role="group" aria-label={copy("ds.ss.filter")}>
            {([
              ["all",     "Все",         sessions.length],
              ["desktop", "Десктоп",     sessions.filter((s) => s.source === "desktop").length],
              ["browser", "Браузер",     sessions.filter((s) => s.source === "browser").length],
              ["ready",   "Готово",      sessions.filter((s) => s.status === "ready").length],
            ] as const).map(([key, label, count]) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="inline-flex items-center gap-2 whitespace-nowrap">
                {copy(label)}<span className="font-mono text-2xs text-zinc-500">{count}</span>
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-zinc-500">{copy("ui.144")}</p>
            ) : (
              filtered.map((session) => <SessionCard key={session.id} session={session} />)
            )}
          </div>
        </>
      )}
      </div>
    </AppPage>
  );
}
