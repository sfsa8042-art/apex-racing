"use client";
import "@/shared/i18n/academy";
import { useCopy } from "../../../shared/i18n/react";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { computeStreak } from "@/lib/progress/streak";
import {
  CheckCircle, Circle, Clock, ChevronRight, BookOpen, Target,
  Zap, Trophy, Star, ArrowLeft, Flame, X, PlayCircle,
} from "lucide-react";
import { useLang } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";
import { ACADEMY_MODULES, type ModuleContent, type LessonContent } from "@/lib/academy/content";
import { loadProgress, completeLesson, getModuleCompletedCount, getModuleStatus, type AcademyProgress } from "@/lib/academy/progress";
import { awardLessonXP } from "@/lib/ranking/system";
import { LessonStage } from "@/components/academy/visuals/LessonStage";
import { StageProgress, type Stage } from "@/components/academy/visuals/StageProgress";
import { TrackRenderer } from "@/components/charts/TrackRenderer";
import { useTelemetry } from "@/context/TelemetryContext";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Button } from "@/components/ui/Button";
import { ModuleIcon, LessonTypeGlyph } from "@/lib/ui/icons";

// Semantic palette only — map legacy content colors onto brand accents
// Modules share one neutral treatment; the accent is reserved for selection and the next step.
const NEUTRAL = { text:"text-zinc-300", bg:"bg-zinc-900", border:"border-zinc-700", glow:"" };
const MCOL: Record<string, { text: string; bg: string; border: string; glow: string }> = new Proxy({}, { get: () => NEUTRAL });

const TIER_LEVEL: Record<string, number> = { beginner: 1, intermediate: 2, advanced: 3 };
function TierMeter({ tier }: { tier: string }) {
  const level = TIER_LEVEL[tier] ?? 1;
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2px]">
      {[1, 2, 3].map(i => <span key={i} className={cn("w-[3px] rounded-sm", i <= level ? "bg-zinc-300" : "bg-zinc-700")} style={{ height: 4 + i * 2 }} />)}
    </span>
  );
}

const TIER_LABEL: Record<string, string> = {
  beginner: "Начальный", intermediate: "Средний", advanced: "Продвинутый",
};

const STAGE_ORDER: Stage[] = ["hook","concept","mistake","fix","proof","drill","quiz","done"];

// ─── MODULE CARD ──────────────────────────────────────────────────────────────
function ModuleCard({
  module, progress, isSelected, onSelect,
}: {
  module: ModuleContent; progress: AcademyProgress; isSelected: boolean; onSelect: () => void;
}) {
  const copy = useCopy();
  const done  = getModuleCompletedCount(progress, module.id, module.lessons.length);
  const status = getModuleStatus(progress, module.id, module.lessons.length, null);
  const pct   = module.lessons.length > 0 ? Math.round((done / module.lessons.length) * 100) : 0;
  const col   = MCOL[module.color] ?? MCOL.zinc;
  const locked = status === "locked";

  return (
    <button
      type="button" aria-pressed={isSelected}
      onClick={() => onSelect()}
            className={cn(
        "w-full text-left rounded-xl border p-3.5 transition-colors",
        isSelected ? "border-lime-400/40 bg-surface-2" : "border-zinc-800 bg-surface-1 hover:border-zinc-700 hover:bg-surface-2",
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border", isSelected ? "border-lime-400/30 bg-lime-400/[0.06]" : "border-zinc-800 bg-zinc-950")}>
          <ModuleIcon moduleId={module.id} size={17} className={isSelected ? "text-lime-400" : "text-zinc-400"} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-mono text-2xs text-zinc-500">{copy("ui.003")}{copy(module.number)}</span>
            <TierMeter tier={module.tier} />
            <span className="text-2xs text-zinc-400">{copy(TIER_LABEL[module.tier])}</span>
          </div>
          <p className="text-sm font-semibold text-zinc-100 leading-snug">{copy(module.title)}</p>
          <p className="text-xs text-zinc-400 mt-0.5 leading-snug line-clamp-2">{copy(module.description)}</p>
        </div>
        {!locked && (
          <div className="shrink-0 flex flex-col items-end gap-1">
            {status === "completed" && <CheckCircle size={16} className="text-success" aria-hidden="true"/>}
            {status === "in_progress" && <div className="w-1.5 h-1.5 rounded-full bg-lime-400" aria-hidden="true"/>}
            <span className="text-xs font-mono text-zinc-400">{copy(done)}/{copy(module.lessons.length)}</span>
          </div>
        )}
      </div>
      {!locked && done > 0 && (
        <div className="mt-3">
          <ProgressBar value={done} max={module.lessons.length} size="sm" animated={isSelected} className=""/>
        </div>
      )}
    </button>
  );
}

// ─── LESSON LIST inside module ────────────────────────────────────────────────
// ─── ROADMAP: every module in learning order, grouped by level ───────────────
function Roadmap({ selectedId, progress, onSelect }: { selectedId: string; progress: AcademyProgress; onSelect: (m: ModuleContent) => void }) {
  const copy = useCopy();
  const tiers = (["beginner", "intermediate", "advanced"] as const)
    .map(tier => ({ tier, mods: ACADEMY_MODULES.filter(m => m.tier === tier) }))
    .filter(g => g.mods.length);
  return (
    <nav aria-label={copy("ds.ac.roadmap")} className="border-b border-line px-4 pb-5 pt-5 sm:px-8">
      <p className="apex-label mb-3">{copy("ds.ac.roadmap")}</p>
      <ol className="flex items-start gap-3 overflow-x-auto pb-1">
        {tiers.map(({ tier, mods }, gi) => (
          <li key={tier} className="flex min-w-0 shrink-0 flex-col">
            <span className="mb-2 flex items-center gap-1.5 text-2xs text-zinc-400"><TierMeter tier={tier} />{copy(TIER_LABEL[tier])}</span>
            <ol className="flex items-center">
              {mods.map((m, i) => {
                const done = getModuleCompletedCount(progress, m.id, m.lessons.length);
                const frac = m.lessons.length ? done / m.lessons.length : 0;
                const sel = m.id === selectedId;
                return (
                  <li key={m.id} className="flex items-center">
                    {i > 0 && <span aria-hidden="true" className={cn("h-px w-3 sm:w-4", frac > 0 ? "bg-zinc-500" : "bg-zinc-800")} />}
                    <button type="button" onClick={() => onSelect(m)} aria-current={sel ? "step" : undefined}
                      aria-label={`${copy("ui.003")}${m.number} · ${copy(m.title)} · ${done}/${m.lessons.length}`} data-tip={copy(m.title)}
                      className={cn("relative flex h-9 w-9 items-center justify-center rounded-full font-mono text-[11px] tabular-nums transition-colors",
                        sel ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-100")}>
                      <svg aria-hidden="true" viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                        <circle cx="18" cy="18" r="15.5" fill={sel ? "#18181b" : "#09090b"} stroke={sel ? "#a3e635" : "#3f3f46"} strokeWidth={sel ? 1.75 : 1} />
                        {frac > 0 && <circle cx="18" cy="18" r="15.5" fill="none" stroke={frac >= 1 ? "#d4d4d8" : "#a1a1aa"} strokeWidth="2.5"
                          strokeDasharray={`${frac * 97.4} 97.4`} />}
                      </svg>
                      <span className="relative">{m.number}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {gi < tiers.length - 1 && <span aria-hidden="true" className="sr-only">→</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function LessonList({
  module, progress, onStart, onSelectModule,
}: {
  module: ModuleContent; progress: AcademyProgress; onStart: (lesson: LessonContent) => void; onSelectModule: (m: ModuleContent) => void;
}) {
  const copy = useCopy();
  const col  = MCOL[module.color] ?? MCOL.zinc;
  const done = getModuleCompletedCount(progress, module.id, module.lessons.length);
  const nextLesson = module.lessons.find(lesson => !progress.completedLessons[module.id]?.includes(lesson.id)) ?? module.lessons[0];
  const pct  = module.lessons.length > 0 ? Math.round((done / module.lessons.length) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-4xl flex flex-col lg:min-h-full">
      <Roadmap selectedId={module.id} progress={progress} onSelect={onSelectModule} />
      {/* Module header */}
      <div className="px-4 pb-2 pt-6 sm:px-8 sm:pt-10">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900">
            <ModuleIcon moduleId={module.id} size={20} className="text-lime-400" />
          </div>
          <div className="min-w-0">
            <p className="mb-1 flex items-center gap-2 text-xs text-zinc-400"><span className="font-mono">{copy("ui.003")}{copy(module.number)}</span><TierMeter tier={module.tier} />{copy(TIER_LABEL[module.tier])}</p>
            <h2 className="apex-page-title">{copy(module.title)}</h2>
            <p className="apex-intro mt-2">{copy(module.description)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar value={done} max={module.lessons.length} animated className="flex-1" showLabel label={copy(`${done}/${module.lessons.length} уроков`)}/>
          <div className="flex items-center gap-1 text-xs font-mono text-zinc-400 shrink-0">
            <Clock size={13} aria-hidden="true"/> {copy(module.durationMin)} {copy(" мин")}</div>
        </div>
      </div>

      {nextLesson && <div className="flex flex-col gap-3 border-b border-line px-4 pb-6 pt-4 sm:flex-row sm:items-center sm:px-8"><Button size="lg" onClick={() => onStart(nextLesson)}>{copy(done === module.lessons.length ? "Review module" : done > 0 ? "Continue learning" : "Start learning")}<ChevronRight size={16} aria-hidden="true"/></Button><p className="text-sm text-zinc-400">{copy("Next lesson")}: <span className="text-zinc-200">{copy(nextLesson.title)}</span></p></div>}
      <h3 className="apex-label px-4 pb-2 pt-6 sm:px-8">{copy("ds.ac.lessonsIn")}</h3>
      {/* Lessons */}
      <ol className="px-4 pb-10 sm:px-8">
        {module.lessons.map((lesson, i) => {
          const lessonDone = progress.completedLessons[module.id]?.includes(lesson.id) ?? false;
          const isNext = !lessonDone && (i === 0 || (progress.completedLessons[module.id]?.includes(module.lessons[i-1].id)));
          const practice = lesson.type !== "theory";
          const last = i === module.lessons.length - 1;
          return (
            <li key={lesson.id} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-4">
              {/* Rail */}
              <span aria-hidden="true" className="relative flex justify-center">
                {!last && <span className="absolute bottom-0 top-9 w-px bg-zinc-800" />}
                <span className={cn("relative mt-4 flex h-8 w-8 items-center justify-center font-mono text-[11px] tabular-nums",
                  practice ? "rounded-md" : "rounded-full",
                  lessonDone ? "bg-zinc-800 text-zinc-300" : isNext ? "border border-lime-400 bg-zinc-950 text-zinc-50" : "border border-zinc-700 bg-zinc-950 text-zinc-400")}>
                  {lessonDone ? <CheckCircle size={14} /> : String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <button type="button" onClick={() => onStart(lesson)}
                className={cn("group my-1 w-full rounded-lg px-4 py-3.5 text-left transition-colors",
                  isNext ? "bg-surface-1 hover:bg-surface-2" : "hover:bg-surface-1")}>
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className={cn("inline-flex items-center gap-1.5", practice ? "rounded border border-zinc-600 px-1.5 py-px text-[11px] font-medium uppercase tracking-[0.06em] text-zinc-200" : "apex-label")}>
                        <LessonTypeGlyph type={lesson.type} done={false} size={12} />
                        {copy(lesson.type === "theory" ? "ТЕОРИЯ" : lesson.type === "exercise" ? "УПРАЖНЕНИЕ" : "ЗАДАНИЕ")}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">{copy(lesson.durationMin)} {copy(" мин")}</span>
                      {isNext && <span className="font-mono text-2xs uppercase tracking-[0.06em] text-lime-400">{copy("Next lesson")}</span>}
                    </div>
                    <p className={cn("text-[15px] font-medium leading-snug", lessonDone ? "text-zinc-400" : "text-zinc-100")}>{copy(lesson.title)}</p>
                    {isNext && !lessonDone && <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-zinc-400">{copy(lesson.hook)}</p>}
                  </div>
                  <ChevronRight size={16} aria-hidden="true" className={cn("shrink-0 transition-transform group-hover:translate-x-0.5", isNext ? "text-zinc-200" : "text-zinc-600")} />
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ─── IMMERSIVE LESSON VIEW ────────────────────────────────────────────────────
function ImmersiveLessonView({
  module, lesson, onComplete, onBack,
}: {
  module: ModuleContent; lesson: LessonContent;
  onComplete: () => void; onBack: () => void;
}) {
  const copy = useCopy();
  const col = MCOL[module.color] ?? MCOL.zinc;
  const [stage, setStage] = useState<Stage>("hook");
  const [completed, setCompleted] = useState<Stage[]>([]);

  const nextStage = useCallback(() => {
    const idx = STAGE_ORDER.indexOf(stage);
    if (idx < STAGE_ORDER.length - 1) {
      setCompleted(prev => prev.includes(stage) ? prev : [...prev, stage]);
      setStage(STAGE_ORDER[idx + 1]);
    } else {
      onComplete();
    }
  }, [stage, onComplete]);

  const goToStage = useCallback((s: Stage) => {
    setStage(s);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-line bg-zinc-950 shrink-0">
        <button type="button" aria-label={copy("internal.backAcademy")} data-tip={copy("internal.backAcademy")} onClick={onBack}
          className="w-10 h-10 rounded-lg hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 transition-colors">
          <X size={18} aria-hidden="true"/>
        </button>
        <div className="flex items-center gap-2">
          <LessonTypeGlyph type={lesson.type} size={16} className="text-lime-400" />
          <div className="min-w-0">
            <p className="truncate text-xs text-zinc-400">
              {copy("ui.003")}{copy(module.number)} · {copy(module.title)}
            </p>
            <p className="truncate text-sm font-semibold text-zinc-100 mt-0.5">{copy(lesson.title)}</p>
          </div>
        </div>
        <div className="flex-1"/>
        <StageProgress current={stage} completed={completed} onStageClick={goToStage} className="hidden md:flex"/>
      </div>

      {/* Mobile stage progress */}
      <div className="md:hidden px-3 py-2 border-b border-zinc-800">
        <StageProgress current={stage} completed={completed} onStageClick={goToStage}/>
      </div>

      <p className="px-5 py-2 font-mono text-2xs text-zinc-500">{copy("internal.step")} {STAGE_ORDER.indexOf(stage) + 1} / {STAGE_ORDER.length}</p>
      {/* Content */}
      <div className="flex-1 overflow-hidden">
        <div className="max-w-3xl mx-auto h-full">
          <LessonStage
            lesson={lesson}
            stage={stage}
            onNext={nextStage}
            isLast={false}
          />
        </div>
      </div>
    </div>
  );
}

// ─── STATS BAR ────────────────────────────────────────────────────────────────
function StatsBar({ progress }: { progress: AcademyProgress }) {
  const copy = useCopy();
  const totalLessons = ACADEMY_MODULES.reduce((s, m) => s + m.lessons.length, 0);
  const doneLessons  = ACADEMY_MODULES.reduce((s, m) =>
    s + getModuleCompletedCount(progress, m.id, m.lessons.length), 0);
  const doneModules  = ACADEMY_MODULES.filter(m =>
    getModuleCompletedCount(progress, m.id, m.lessons.length) === m.lessons.length).length;
  // Real driving streak from local lap history (was a hard-coded placeholder).
  const [streak, setStreak] = useState<number | null>(null);
  useEffect(() => { try { setStreak(computeStreak().currentStreak); } catch { setStreak(0); } }, []);

  return (
    <dl className="mb-4 grid grid-cols-3 divide-x divide-zinc-800 rounded-lg border border-zinc-800">
      {[
        { value: `${doneLessons}/${totalLessons}`, label: "ds.ac.lessons" },
        { value: `${doneModules}/${ACADEMY_MODULES.length}`, label: "ds.ac.modules" },
        { value: streak === null ? "—" : String(streak), label: "ds.ac.streak", icon: Flame },
      ].map(({ value, label, icon: Icon }) => (
        <div key={label} className="min-w-0 px-3 py-2.5">
          <dt className="truncate text-2xs text-zinc-500" title={copy(label)}>{copy(label)}</dt>
          <dd className="apex-value mt-0.5 flex items-center gap-1 text-base">{Icon && <Icon size={13} className="text-zinc-500" aria-hidden="true" />}{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
type FilterTier = "all" | "beginner" | "intermediate" | "advanced";

export default function AcademyPage() {
  const copy = useCopy();
  const { t } = useLang();
  const [progress,      setProgress]      = useState<AcademyProgress>(() => loadProgress());
  const [selectedMod,   setSelectedMod]   = useState<ModuleContent | null>(ACADEMY_MODULES[0] ?? null);
  const [activeLessonState, setActiveLessonState] = useState<{
    module: ModuleContent; lesson: LessonContent;
  } | null>(null);
  const [modulesOpen, setModulesOpen] = useState(false);
  const [filterTier,    setFilterTier]    = useState<FilterTier>("all");
  const searchParams = useSearchParams();
  // Deep link from telemetry findings: /academy?module=m3
  useEffect(() => {
    const id = searchParams?.get("module");
    const mod = id ? ACADEMY_MODULES.find(m => m.id === id) : null;
    if (mod) setSelectedMod(mod);
  }, [searchParams]);

  const refreshProgress = () => setProgress(loadProgress());

  const handleLessonComplete = () => {
    if (!activeLessonState) return;
    const { module, lesson } = activeLessonState;
    completeLesson(module.id, lesson.id);
    awardLessonXP(lesson.title);
    refreshProgress();
    setActiveLessonState(null);
  };

  const filtered = filterTier === "all" ? ACADEMY_MODULES
    : ACADEMY_MODULES.filter(m => m.tier === filterTier);

  // ── Immersive lesson overlay ──
  if (activeLessonState) {
    return (
      <ImmersiveLessonView
        module={activeLessonState.module}
        lesson={activeLessonState.lesson}
        onComplete={handleLessonComplete}
        onBack={() => setActiveLessonState(null)}
      />
    );
  }

  return (
    <div className="flex flex-col lg:flex-row lg:h-full min-h-0">
      {/* ─── LEFT: module list ─────────────────────────────────────────── */}
      <div className="w-full lg:w-80 shrink-0 border-r border-zinc-800 flex flex-col bg-zinc-950 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-5 border-b border-zinc-800">
          <h1 className="apex-page-title">{copy("ui.013")}</h1>
          <p className="mt-1 text-sm text-zinc-400">{copy("ui.014")}</p>
        </div>

        <button type="button" className="mx-4 my-3 flex min-h-12 items-center justify-between rounded-lg border border-zinc-700 bg-surface-1 px-3 text-sm font-medium text-zinc-100 lg:hidden" aria-expanded={modulesOpen} aria-controls="academy-module-picker" onClick={() => setModulesOpen(v => !v)}><span>{copy(selectedMod?.title ?? "ui.013")}</span><span className="text-zinc-400">{copy("internal.chooseModule")}</span></button>
        <div id="academy-module-picker" className={modulesOpen ? "contents" : "hidden lg:contents"}>
        {/* Stats */}
        <div className="px-4 py-3 border-b border-zinc-800">
          <StatsBar progress={progress}/>

          {/* Tier filters */}
          <div className="apex-segmented w-full" role="group" aria-label={copy("ds.ac.filter")}>
            {(["all","beginner","intermediate","advanced"] as FilterTier[]).map(tier => (
              <button key={tier} type="button" aria-pressed={filterTier === tier} onClick={() => setFilterTier(tier)} className="flex-1 !px-1 !text-xs">
                {copy(tier === "all" ? "Все" : tier === "beginner" ? "Нач." : tier === "intermediate" ? "Сред." : "Прод.")}
              </button>
            ))}
          </div>
        </div>

        {/* Module cards */}
        <nav aria-label={copy("ds.ac.modulesList")} className="max-h-80 lg:max-h-none flex-1 overflow-y-auto p-3 space-y-2">
          {filtered.map(module => (
            <ModuleCard
              key={module.id}
              module={module}
              progress={progress}
              isSelected={selectedMod?.id === module.id}
              onSelect={() => { setSelectedMod(module); setModulesOpen(false); }}
            />
          ))}
        </nav>
      </div>

      </div>

      {/* ─── RIGHT: lesson list or empty state ────────────────────────── */}
      <div className="min-w-0 flex-1 flex flex-col lg:overflow-y-auto bg-zinc-950">
        {selectedMod ? (
          <LessonList
            module={selectedMod}
            progress={progress}
            onStart={lesson => setActiveLessonState({ module: selectedMod, lesson })}
            onSelectModule={setSelectedMod}
          />
        ) : (
          <EmptyState onPickModule={() => setSelectedMod(ACADEMY_MODULES[0])} progress={progress}/>
        )}
      </div>
    </div>
  );
}

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────
function EmptyState({ onPickModule, progress }: { onPickModule: () => void; progress: AcademyProgress }) {
  const copy = useCopy();
  // Find the "continue" module (first with partial completion)
  const continueModule = ACADEMY_MODULES.find(m => {
    const done = getModuleCompletedCount(progress, m.id, m.lessons.length);
    return done > 0 && done < m.lessons.length;
  });

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <div className="w-20 h-20 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center mb-6">
        <BookOpen size={32} className="text-zinc-400"/>
      </div>
      <h2 className="text-xl font-bold text-zinc-200 mb-2">{copy("ui.019")}</h2>
      <p className="text-sm text-zinc-400 mb-8 max-w-xs leading-relaxed">
        {copy("ui.020")}</p>
      {continueModule ? (
        <button type="button" className="rounded-xl border border-lime-400/25 bg-lime-400/5 p-4 mb-4 max-w-xs text-left hover:border-lime-400/40 transition-colors"
          onClick={onPickModule}>
          <p className="text-xs font-mono text-lime-400 uppercase tracking-[0.06em] mb-1">{copy("ui.021")}</p>
          <p className="text-sm font-semibold text-zinc-200">{copy(continueModule.title)}</p>
        </button>
      ) : (
        <Button variant="primary" onClick={onPickModule}>
          {copy("Начать с M1 ")}<ChevronRight size={14}/>
        </Button>
      )}
    </div>
  );
}
