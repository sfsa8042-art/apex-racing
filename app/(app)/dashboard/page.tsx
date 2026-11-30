"use client";

import { useCopy } from "../../../shared/i18n/react";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Flame, GraduationCap, TrendingDown, TrendingUp, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { LevelBadge } from "@/components/ui/LevelBadge";
import { AppPage, PageHeader, SectionHeading } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";
import { loadHistory } from "@/lib/progress/tracker";
import { computeStreak } from "@/lib/progress/streak";
import { analysePatterns } from "@/lib/patterns/detector";
import { computeLevelProgress } from "@/lib/ranking/system";
import { useLang, locales } from "@/shared/i18n/react";
import { useTelemetry } from "@/context/TelemetryContext";
import type { LapHistoryEntry, StreakData, LevelProgress } from "@/types/extended";
import { CoachToneIcon } from "@/lib/ui/icons";
import { Progression, comparableGroup } from "@/components/dashboard/Progression";

const fmtMs = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
const signed = (ms: number) => `${ms > 0 ? "+" : ms < 0 ? "−" : "±"}${Math.abs(ms / 1000).toFixed(3)}`;

function Metric({ label, children, note }: { label: string; children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="min-w-0 bg-zinc-950 px-5 py-4">
      <dt className="apex-label">{label}</dt>
      <dd className="mt-2">{children}</dd>
      {note && <dd className="mt-1 text-xs text-zinc-500">{note}</dd>}
    </div>
  );
}

function Delta({ ms }: { ms: number }) {
  const slower = ms > 0;
  const Icon = slower ? TrendingUp : TrendingDown;
  return (
    <span className={cn("apex-value inline-flex items-center gap-1.5 text-xl", slower ? "text-red-300" : ms < 0 ? "text-teal-300" : "text-zinc-200")}>
      {ms !== 0 && <Icon size={16} aria-hidden="true" />}{signed(ms)}<span className="apex-unit">s</span>
    </span>
  );
}

export default function DashboardPage() {
  const copy = useCopy();
  const { lang } = useLang();
  const { uploadState, coachMessage, nextActions, levelProgress: ctxLevel, driverProfile } = useTelemetry();

  const [history, setHistory] = useState<LapHistoryEntry[]>([]);
  const [streak, setStreak] = useState<StreakData | null>(null);
  const [levelProg, setLevelProg] = useState<LevelProgress | null>(null);
  const [patternNote, setPatternNote] = useState<string | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
    setStreak(computeStreak());
    setLevelProg(ctxLevel ?? computeLevelProgress(driverProfile));
    const p = analysePatterns();
    setPatternNote(p.strongestPattern && p.sessionCount >= 3 ? p.strongestPattern.descriptionEn : null);
  }, [uploadState, ctxLevel, driverProfile]);

  const hasLap = uploadState.status === "done" && !!uploadState.analysisResult;
  const latest = history[0];
  // Lap-time change only between laps on the same recognised track.
  const previousSameTrack = useMemo(
    () => (latest?.track ? history.slice(1).find(e => e.track === latest.track) : undefined),
    [history, latest],
  );
  const group = useMemo(() => comparableGroup(history), [history]);
  const recognisedLaps = history.filter(e => e.track).length;
  const primaryAction = hasLap ? nextActions[0] : undefined;
  const dateFmt = (iso: string) => new Date(iso).toLocaleDateString(locales[lang], { day: "2-digit", month: "short" });

  return (
    <AppPage className="animate-fade-in">
      <PageHeader
        section={copy("ds.nav.analyse")}
        title={copy("ds.db.title")}
        description={copy("ds.db.desc")}
        actions={<Link href="/telemetry" className={buttonVariants({ size: "md" })}><Upload size={15} aria-hidden="true" />{copy("ds.db.analyseAnother")}</Link>}
      />

      {!latest ? (
        <section className="mt-8 grid gap-8 rounded-xl border border-line bg-surface-1 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" aria-labelledby="db-empty">
          <div>
            <h2 id="db-empty" className="apex-subsection-title">{copy("ds.db.empty.title")}</h2>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-zinc-400">{copy("ds.db.empty.body")}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/telemetry" className={buttonVariants({ size: "md" })}><Upload size={15} aria-hidden="true" />{copy("ui.044")}</Link>
              <Link href="/telemetry" className={buttonVariants({ size: "md", variant: "outline" })}>{copy("ds.db.empty.sample")}</Link>
            </div>
          </div>
          <ol className="grid gap-5 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            {[["ui.327", "ui.328"], ["ui.329", "ui.330"], ["ui.333", "ui.334"]].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-700 font-mono text-2xs text-zinc-300">{i + 1}</span>
                <div>
                  <p className="text-sm font-medium text-zinc-100">{copy(t)}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-zinc-400">{copy(d)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-10">
            {/* Performance: same-circuit progression, or an honest note about what is needed */}
            <section aria-labelledby="db-progression">
              <SectionHeading id="db-progression" title={group ? copy("ds.db.pg.title").replace("{0}", copy(group.track)) : copy("ds.db.pg.titleEmpty")}
                aside={group ? <span className="font-mono text-xs text-zinc-500">{copy("ds.db.pg.laps").replace("{0}", String(group.laps.length))}</span> : undefined} />
              {group ? (
                <div className="border-t border-line pt-5"><Progression group={group} /></div>
              ) : (
                <div className="grid gap-6 border-y border-line py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div>
                    <p className="text-[15px] font-medium text-zinc-100">{copy("ds.db.pg.needTitle")}</p>
                    <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-zinc-400">{copy("ds.db.pg.needBody")}</p>
                    <p className="mt-3 font-mono text-xs text-zinc-500">{copy("ds.db.pg.needCount").replace("{0}", String(history.length)).replace("{1}", String(recognisedLaps))}</p>
                  </div>
                  <svg width="168" height="64" viewBox="0 0 168 64" aria-hidden="true" className="hidden sm:block">
                    <line x1="8" x2="160" y1="50" y2="50" stroke="#27272a" />
                    <line x1="8" x2="160" y1="26" y2="26" stroke="#1f1f24" />
                    <circle cx="28" cy="38" r="4" fill="#09090b" stroke="#a1a1aa" strokeWidth="1.5" />
                    <circle cx="140" cy="22" r="4" fill="#09090b" stroke="#52525b" strokeWidth="1.5" strokeDasharray="2 2" />
                    <path d="M32 37 L136 23" stroke="#52525b" strokeDasharray="3 3" />
                    <text x="28" y="62" textAnchor="middle" fontSize="9" fill="#8c8c96" fontFamily="var(--font-mono)">#1</text>
                    <text x="140" y="62" textAnchor="middle" fontSize="9" fill="#8c8c96" fontFamily="var(--font-mono)">#2</text>
                  </svg>
                </div>
              )}
            </section>

            {/* Latest analysis */}
            <section aria-labelledby="db-latest">
              <SectionHeading id="db-latest" title={copy("ds.db.latest")}
                aside={<span className="font-mono text-xs text-zinc-500">{dateFmt(latest.uploadedAt)}</span>} />
              <div className="overflow-hidden rounded-xl border border-line">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-surface-1 px-5 py-3">
                  <span className="truncate font-mono text-[13px] text-zinc-200" title={latest.filename}>{latest.filename}</span>
                  <span className="text-xs text-zinc-500">·</span>
                  <span className="text-xs text-zinc-400">{latest.track ? copy(latest.track) : copy("ds.db.unknownTrack")}</span>
                  {latest.car && <><span className="text-xs text-zinc-500">·</span><span className="text-xs text-zinc-400">{latest.car}</span></>}
                </div>
                <dl className="grid grid-cols-2 gap-px bg-zinc-800/80 sm:grid-cols-4">
                  <Metric label={copy("ds.db.lapTime")}><span className="apex-value text-xl">{fmtMs(latest.lapTimeMs)}</span></Metric>
                  <Metric label={copy("ds.db.score")} note="0–100"><span className="apex-value text-xl">{latest.overallScore}</span></Metric>
                  <Metric label={copy("ds.db.vsRef")}>
                    {latest.totalDeltaMs !== 0 ? <Delta ms={latest.totalDeltaMs} /> : <span className="text-sm text-zinc-500">{copy("ds.db.noRef")}</span>}
                  </Metric>
                  <Metric label={copy("ds.db.vsPrev")} note={copy("ds.db.vsPrevNote")}>
                    {previousSameTrack ? <Delta ms={latest.lapTimeMs - previousSameTrack.lapTimeMs} /> : <span className="text-sm text-zinc-500">{copy("ds.db.firstHere")}</span>}
                  </Metric>
                </dl>
                {hasLap && (
                  <div className="flex justify-end border-t border-line bg-surface-1 px-5 py-3">
                    <Link href="/telemetry" className={buttonVariants({ size: "sm", variant: "secondary" })}>{copy("ds.db.openAnalysis")}<ArrowRight size={14} aria-hidden="true" /></Link>
                  </div>
                )}
              </div>
            </section>

            {/* History */}
            <section aria-labelledby="db-history">
              <SectionHeading id="db-history" title={copy("ds.db.history")}
                aside={<Link href="/sessions" className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-100">{copy("ds.db.allUploads")}<ArrowUpRight size={13} aria-hidden="true" /></Link>} />
              <div className="overflow-x-auto rounded-xl border border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400" tabIndex={0} role="region" aria-labelledby="db-history">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="bg-surface-1">
                    <tr>
                      {["ds.db.col.date", "ds.db.col.track", "ds.db.col.time", "ds.db.col.score", "ds.db.col.ref"].map((h, i) => (
                        <th key={h} scope="col" className={cn("apex-label px-4 py-2.5 font-medium", i >= 2 && "text-right")}>{copy(h)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/80">
                    {history.slice(0, 8).map(e => (
                      <tr key={e.id} className="transition-colors hover:bg-surface-1">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-400">{dateFmt(e.uploadedAt)}</td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-zinc-200" title={e.filename}>{e.track ? copy(e.track) : <span className="text-zinc-500">{copy("ds.db.unknownTrack")}</span>}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-100">{fmtMs(e.lapTimeMs)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-300">{e.overallScore}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {e.totalDeltaMs !== 0 ? <span className={e.totalDeltaMs > 0 ? "text-red-300" : "text-teal-300"}>{signed(e.totalDeltaMs)}</span> : <span className="text-zinc-600">{copy("ds.db.no")}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-zinc-500">{copy("ds.db.historyNote")}</p>
            </section>
          </div>

          <aside className="min-w-0 space-y-4">
            {primaryAction && coachMessage && (
              <section aria-labelledby="db-next" className="rounded-xl border border-lime-400/20 bg-lime-400/[0.03] p-5">
                <p id="db-next" className="apex-label flex items-center gap-2 text-lime-400/90"><CoachToneIcon tone={coachMessage.tone} size={14} className="text-lime-400" />{copy("ds.db.next")}</p>
                <p className="mt-3 text-[15px] font-medium leading-snug text-zinc-100">{copy(primaryAction.headlineEn)}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{copy(coachMessage.actionLine)}</p>
                <Link href={primaryAction.href} className={buttonVariants({ size: "sm", className: "mt-4" })}>{copy(primaryAction.cta)}<ArrowRight size={14} aria-hidden="true" /></Link>
              </section>
            )}

            <section aria-labelledby="db-progress" className="rounded-xl border border-line bg-surface-1 p-5">
              <p id="db-progress" className="apex-label">{copy("ds.db.progress")}</p>
              {levelProg && <div className="mt-3"><LevelBadge progress={levelProg} compact /></div>}
              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
                <div>
                  <dt className="text-xs text-zinc-500">{copy("ds.db.laps")}</dt>
                  <dd className="apex-value mt-1 text-lg">{history.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">{copy("ds.db.streak")}</dt>
                  <dd className="apex-value mt-1 flex items-center gap-1.5 text-lg"><Flame size={15} className="text-zinc-500" aria-hidden="true" />{streak?.currentStreak ?? 0}</dd>
                </div>
              </dl>
              {patternNote && (
                <div className="mt-4 border-t border-line pt-4">
                  <p className="text-xs text-zinc-500">{copy("ds.db.pattern")}</p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-200">{copy(patternNote)}</p>
                </div>
              )}
              <Link href="/profile" className="mt-4 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100">{copy("ds.db.profile")}<ArrowRight size={13} aria-hidden="true" /></Link>
            </section>

            <section aria-labelledby="db-learn" className="rounded-xl border border-line p-5">
              <p id="db-learn" className="apex-label flex items-center gap-2"><GraduationCap size={14} aria-hidden="true" />{copy("ds.db.learn")}</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy("ds.db.learnBody")}</p>
              <Link href="/academy" className={buttonVariants({ size: "sm", variant: "outline", className: "mt-4" })}>{copy("ds.db.openAcademy")}</Link>
            </section>
          </aside>
        </div>
      )}
    </AppPage>
  );
}
