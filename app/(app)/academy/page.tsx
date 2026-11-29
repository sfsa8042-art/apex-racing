"use client";
import { useCopy } from "../../../shared/i18n/react";

import { useState, useEffect, useCallback } from "react";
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
const MCOL: Record<string, { text: string; bg: string; border: string; glow: string }> = {
  lime:   { text:"text-lime-400",   bg:"bg-lime-400/8",   border:"border-lime-400/25",   glow:"" },
  red:    { text:"text-red-400",    bg:"bg-red-400/8",    border:"border-red-400/25",    glow:"" },
  yellow: { text:"text-amber-400",  bg:"bg-amber-400/8",  border:"border-amber-400/25",  glow:"" },
  orange: { text:"text-amber-400",  bg:"bg-amber-400/8",  border:"border-amber-400/25",  glow:"" },
  blue:   { text:"text-zinc-300",   bg:"bg-zinc-800/50",  border:"border-zinc-700",      glow:"" },
  purple: { text:"text-zinc-300",   bg:"bg-zinc-800/50",  border:"border-zinc-700",      glow:"" },
  zinc:   { text:"text-zinc-400",   bg:"bg-zinc-800/40",  border:"border-zinc-700",      glow:"" },
};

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
      onClick={() => onSelect()}
            className={cn(
        "w-full text-left rounded-2xl border p-4 transition-all duration-200",
        isSelected ? `${col.border} ${col.bg} shadow-lg ${col.glow}` : "border-zinc-800 bg-zinc-900 hover:border-zinc-700",
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", col.bg, col.border, "border")}>
          <ModuleIcon moduleId={module.id} size={18} className={col.text} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400">{copy("ui.003")}{copy(module.number)}</span>
            <span className={cn("text-xs font-mono uppercase tracking-[0.06em]", col.text)}>{copy(TIER_LABEL[module.tier])}</span>
          </div>
          <p className="text-sm font-semibold text-zinc-200 leading-snug">{copy(module.title)}</p>
          <p className="text-xs text-zinc-400 mt-0.5 leading-snug line-clamp-2">{copy(module.description)}</p>
        </div>
        {!locked && (
          <div className="shrink-0 flex flex-col items-end gap-1">
            {status === "completed" && <CheckCircle size={16} className={col.text}/>}
            {status === "in_progress" && <div className="w-2 h-2 rounded-full bg-lime-400 animate-pulse"/>}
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
function LessonList({
  module, progress, onStart,
}: {
  module: ModuleContent; progress: AcademyProgress; onStart: (lesson: LessonContent) => void;
}) {
  const copy = useCopy();
  const col  = MCOL[module.color] ?? MCOL.zinc;
  const done = getModuleCompletedCount(progress, module.id, module.lessons.length);
  const nextLesson = module.lessons.find(lesson => !progress.completedLessons[module.id]?.includes(lesson.id)) ?? module.lessons[0];
  const pct  = module.lessons.length > 0 ? Math.round((done / module.lessons.length) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-4xl flex flex-col lg:min-h-full">
      {/* Module header */}
      <div className={cn("m-4 rounded-2xl border border-zinc-800 p-5 sm:m-6 sm:p-8", col.bg)}>
        <div className="flex items-start gap-3 mb-4">
          <div className={cn("flex h-12 w-12 items-center justify-center rounded-xl border", col.bg, col.border)}>
            <ModuleIcon moduleId={module.id} size={22} className={col.text} />
          </div>
          <div>
            <p className={cn("text-xs font-mono uppercase tracking-[0.06em] mb-0.5", col.text)}>{copy(TIER_LABEL[module.tier])}</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">{copy(module.title)}</h2>
            <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{copy(module.description)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar value={done} max={module.lessons.length} animated className="flex-1" showLabel label={copy(`${done}/${module.lessons.length} уроков`)}/>
          <div className="flex items-center gap-1 text-xs font-mono text-zinc-400 shrink-0">
            <Clock size={11}/> {copy(module.durationMin)} {copy(" мин")}</div>
        </div>
      </div>

      {nextLesson && <div className="px-5 pb-5 sm:px-8"><p className="mb-3 text-sm text-zinc-400">{copy("Next lesson")}: <span className="text-zinc-200">{copy(nextLesson.title)}</span></p><button onClick={() => onStart(nextLesson)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-lime-400 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-lime-300">{copy(done === module.lessons.length ? "Review module" : done > 0 ? "Continue learning" : "Start learning")}<ChevronRight size={16}/></button></div>}
      {/* Lessons */}
      <div className="px-4 pb-6 sm:px-6 space-y-3">
        {module.lessons.map((lesson, i) => {
          const lessonDone = progress.completedLessons[module.id]?.includes(lesson.id) ?? false;
          const isNext = !lessonDone && (i === 0 || (progress.completedLessons[module.id]?.includes(module.lessons[i-1].id)));
          return (
            <button key={lesson.id} onClick={() => onStart(lesson)}
              className={cn(
                "w-full text-left rounded-xl border p-4 transition-all group",
                lessonDone ? "border-zinc-700/50 bg-zinc-900/50" : isNext
                  ? `${col.border} ${col.bg} hover:shadow-md`
                  : "border-zinc-800 bg-zinc-900 hover:border-zinc-700",
              )}>
              <div className="flex items-center gap-3">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                  lessonDone ? "bg-lime-400/15 text-lime-400" : isNext ? cn(col.bg, col.text) : "bg-zinc-800 text-zinc-400")}>
                  <LessonTypeGlyph type={lesson.type} done={lessonDone} size={15} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-mono text-zinc-400 uppercase tracking-[0.06em]">
                      {copy(lesson.type === "theory" ? "ТЕОРИЯ" : lesson.type === "exercise" ? "УПРАЖНЕНИЕ" : "ЗАДАНИЕ")}
                    </span>
                    <span className="text-xs font-mono text-zinc-400">{copy(lesson.durationMin)} {copy(" мин")}</span>
                  </div>
                  <p className={cn("text-sm font-medium leading-snug",
                    lessonDone ? "text-zinc-400" : "text-zinc-200")}>{copy(lesson.title)}</p>
                  {isNext && !lessonDone && (
                    <p className="text-[11px] text-zinc-400 mt-0.5 italic">{copy(lesson.hook).slice(0,80)}…</p>
                  )}
                </div>
                <div className="shrink-0">
                  {lessonDone
                    ? <CheckCircle size={16} className="text-lime-400"/>
                    : isNext
                    ? <ChevronRight size={16} className={cn("transition-transform group-hover:translate-x-0.5", col.text)}/>
                    : <Circle size={14} className="text-zinc-400"/>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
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
      <div className={cn("flex items-center gap-3 px-4 py-3 border-b border-zinc-800 shrink-0", col.bg)}>
        <button aria-label={copy("internal.backAcademy")} onClick={onBack}
          className="w-8 h-8 rounded-lg hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors">
          <X size={16}/>
        </button>
        <div className="flex items-center gap-2">
          <LessonTypeGlyph type={lesson.type} size={16} className={col.text} />
          <div>
            <p className={cn("text-xs font-mono uppercase tracking-[0.06em]", col.text)}>
              {copy("ui.003")}{copy(module.number)} · {copy(module.title)}
            </p>
            <p className="text-sm font-semibold text-zinc-200 leading-none mt-0.5">{copy(lesson.title)}</p>
          </div>
        </div>
        <div className="flex-1"/>
        <StageProgress current={stage} completed={completed} onStageClick={goToStage} className="hidden md:flex"/>
      </div>

      {/* Mobile stage progress */}
      <div className="md:hidden px-3 py-2 border-b border-zinc-800">
        <StageProgress current={stage} completed={completed} onStageClick={goToStage}/>
      </div>

      <p className="px-5 py-2 text-xs text-zinc-400">{copy("internal.step")} {STAGE_ORDER.indexOf(stage) + 1} / {STAGE_ORDER.length}</p>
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
  const streak = 3; // placeholder

  return (
    <div className="grid grid-cols-3 gap-3 mb-5">
      {[
        { icon: BookOpen, value: `${doneLessons}/${totalLessons}`, label: "Уроков", color: "text-blue-400" },
        { icon: Trophy,   value: `${doneModules}/${ACADEMY_MODULES.length}`, label: "Модулей", color: "text-yellow-400" },
        { icon: Flame,    value: `${streak}д`,  label: "Серия",   color: "text-orange-400" },
      ].map(({ icon: Icon, value, label, color }) => (
        <div key={label} className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 flex items-center gap-3">
          <Icon size={16} className={color}/>
          <div>
            <p className={cn("text-lg font-bold font-mono tabular", color)}>{copy(value)}</p>
            <p className="text-xs text-zinc-400">{copy(label)}</p>
          </div>
        </div>
      ))}
    </div>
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
          <div className="flex items-center gap-2 mb-1">
            <BookOpen size={16} className="text-lime-400"/>
            <h1 className="apex-page-title">{copy("ui.013")}</h1>
          </div>
          <p className="text-xs text-zinc-400">{copy("ui.014")}</p>
        </div>

        <button className="mx-4 my-3 flex items-center justify-between rounded-xl border border-zinc-700 p-3 text-sm lg:hidden" aria-expanded={modulesOpen} aria-controls="academy-module-picker" onClick={() => setModulesOpen(v => !v)}><span>{copy(selectedMod?.title ?? "ui.013")}</span><span className="text-lime-400">{copy("internal.chooseModule")}</span></button>
        <div id="academy-module-picker" className={modulesOpen ? "contents" : "hidden lg:contents"}>
        {/* Stats */}
        <div className="px-4 py-3 border-b border-zinc-800">
          <StatsBar progress={progress}/>

          {/* Tier filters */}
          <div className="flex gap-1">
            {(["all","beginner","intermediate","advanced"] as FilterTier[]).map(tier => (
              <button key={tier} onClick={() => setFilterTier(tier)}
                className={cn("px-2.5 py-1 rounded-md text-xs font-mono uppercase tracking-wide transition-all",
                  filterTier === tier ? "bg-zinc-700 text-zinc-100" : "text-zinc-400 hover:text-zinc-400")}>
                {copy(tier === "all" ? "Все" : tier === "beginner" ? "Нач." : tier === "intermediate" ? "Сред." : "Прод.")}
              </button>
            ))}
          </div>
        </div>

        {/* Module cards */}
        <div className="max-h-64 lg:max-h-none flex-1 overflow-y-auto p-3 space-y-2">
          {filtered.map(module => (
            <ModuleCard
              key={module.id}
              module={module}
              progress={progress}
              isSelected={selectedMod?.id === module.id}
              onSelect={() => { setSelectedMod(module); setModulesOpen(false); }}
            />
          ))}
        </div>
      </div>

      </div>

      {/* ─── RIGHT: lesson list or empty state ────────────────────────── */}
      <div className="min-w-0 flex-1 flex flex-col lg:overflow-y-auto bg-zinc-950">
        {selectedMod ? (
          <LessonList
            module={selectedMod}
            progress={progress}
            onStart={lesson => setActiveLessonState({ module: selectedMod, lesson })}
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
        <div className="rounded-xl border border-lime-400/25 bg-lime-400/5 p-4 mb-4 max-w-xs cursor-pointer hover:border-lime-400/40 transition-colors"
          onClick={onPickModule}>
          <p className="text-xs font-mono text-lime-400 uppercase tracking-[0.06em] mb-1">{copy("ui.021")}</p>
          <p className="text-sm font-semibold text-zinc-200">{copy(continueModule.title)}</p>
        </div>
      ) : (
        <Button variant="primary" onClick={onPickModule}>
          {copy("Начать с M1 ")}<ChevronRight size={14}/>
        </Button>
      )}
    </div>
  );
}
