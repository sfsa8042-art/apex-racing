"use client";
import { useCopy, useLang, locales } from "../../../shared/i18n/react";

import { useState, useEffect } from "react";
import {
  User, Edit3, Save, X, Zap, Trophy, Activity,
  TrendingUp, TrendingDown, Minus, Calendar, CheckCircle,
  AlertCircle, Eye, EyeOff, Key, Copy, RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { AppPage, PageHeader } from "@/components/layout/PageHeader";
import { loadProfile, saveProfile, clearProfile, getInitials, avatarColor, generateToken } from "@/lib/profile/store";
import type { UserProfile } from "@/lib/profile/store";
import { computeLevelProgress } from "@/lib/ranking/system";
import { computeStreak }        from "@/lib/progress/streak";
import { loadHistory }          from "@/lib/progress/tracker";
import { analysePatterns }      from "@/lib/patterns/detector";
import { useTelemetry }         from "@/context/TelemetryContext";
import type { LapHistoryEntry } from "@/types/extended";

const SIMULATORS = ["iRacing","Assetto Corsa Competizione","rFactor 2","Automobilista 2","Le Mans Ultimate","Другой"];

// ─── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ profile, size = "lg" }: { profile: UserProfile; size?: "sm"|"md"|"lg" }) {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const sz  = size === "lg" ? "w-20 h-20 text-2xl" : size === "md" ? "w-12 h-12 text-base" : "w-8 h-8 text-xs";
  const col = avatarColor(profile.name);
  return (
    <div className={cn("rounded-2xl flex items-center justify-center font-bold shrink-0", sz)}
      style={{ background: `${col}20`, border: `2px solid ${col}40`, color: col }}>
      {getInitials(profile.name)}
    </div>
  );
}

// ─── Token display card ────────────────────────────────────────────────────────
function TokenCard({ token, onRefresh }: { token: string; onRefresh: (t: string) => void }) {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const [copied, setCopied] = useState(false);
  const [show,   setShow]   = useState(false);

  const copyToken = () => {
    navigator.clipboard.writeText(token).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const refresh = () => {
    const t = generateToken();
    onRefresh(t);
  };

  if (!token) return null;

  return (
    <div className="mt-4 rounded-xl border border-lime-400/20 bg-lime-400/5 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Key size={12} className="text-lime-400" />
        <span className="text-xs font-mono text-lime-400 uppercase tracking-[0.06em]">{copy("ui.072")}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 font-mono text-xs text-zinc-300 truncate">
          {show ? token : "•".repeat(Math.min(token.length, 28))}
        </div>
        <button onClick={() => setShow(v => !v)}
          className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-300 transition-colors">
          <Eye size={14}/>
        </button>
        <button onClick={copyToken}
          className={cn("flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all",
            copied ? "bg-lime-400/20 text-lime-400" : "bg-lime-400 text-zinc-950 hover:bg-lime-300")}>
          <Copy size={12}/>{copy(copied ? "Скопировано!" : "Скопировать")}
        </button>
      </div>
      <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
        {copy("ui.075")}</p>
      <button onClick={refresh}
        className="flex items-center gap-1 mt-2 text-[11px] text-zinc-400 hover:text-zinc-400 transition-colors font-mono">
        <RefreshCw size={10}/> {copy(" Сгенерировать новый токен")}</button>
    </div>
  );
}


// ─── Profile create / edit form ────────────────────────────────────────────────
function ProfileForm({ existing, onSave, onCancel }: {
  existing: UserProfile | null;
  onSave: (p: UserProfile) => void;
  onCancel?: () => void;
}) {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const [name,      setName]      = useState(existing?.name      ?? "");
  const [email,     setEmail]     = useState(existing?.email     ?? "");
  const [simulator, setSimulator] = useState(existing?.simulator ?? "iRacing");
  const [bio,       setBio]       = useState(existing?.bio       ?? "");
  const [apiToken,  setApiToken]  = useState(existing?.apiToken  || generateToken());
  const [showToken, setShowToken] = useState(false);
  const [error,     setError]     = useState("");
  const [saved,     setSaved]     = useState(false);

  const handleSubmit = () => {
    if (!name.trim()) { setError("Введи имя"); return; }
    const profile: UserProfile = {
      name: name.trim(),
      email: email.trim(),
      simulator,
      bio: bio.trim(),
      apiToken: apiToken.trim(),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    saveProfile(profile);
    setSaved(true);
    setTimeout(() => { setSaved(false); onSave(profile); }, 800);
  };

  const isNew = !existing;

  return (
    <div className={cn("rounded-2xl border border-zinc-800 bg-zinc-900 overflow-hidden",
      !isNew && "")}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            {copy(isNew ? "Создать профиль" : "Редактировать профиль")}
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            {copy(isNew ? "Данные хранятся в браузере — без регистрации" : "Изменения сохраняются локально")}
          </p>
        </div>
        {!isNew && onCancel && (
          <button onClick={onCancel} className="w-8 h-8 rounded-lg hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-300 transition-colors">
            <X size={15}/>
          </button>
        )}
      </div>

      <div className="p-6 space-y-4">
        {/* Name */}
        <div>
          <label className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
            {copy("ui.082")}</label>
          <input value={name} onChange={e => { setName(e.target.value); setError(""); }}
            placeholder={copy("ui.083")}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors"/>
          {error && <p className="text-xs text-red-400 mt-1 flex items-center gap-1"><AlertCircle size={11}/>{copy(error)}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
            {copy("Email ")}<span className="text-zinc-400">{copy("ui.085")}</span>
          </label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder={copy("ivan@example.com")}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors"/>
        </div>

        {/* Simulator */}
        <div>
          <label className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
            {copy("ui.086")}</label>
          <div className="flex flex-wrap gap-2">
            {SIMULATORS.map(sim => (
              <button key={sim} onClick={() => setSimulator(sim)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                  simulator === sim
                    ? "bg-lime-400/15 border-lime-400/30 text-lime-400"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600 hover:text-zinc-300"
                )}>
                {copy(sim)}
              </button>
            ))}
          </div>
        </div>

        {/* Bio */}
        <div>
          <label className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
            {copy("О себе ")}<span className="text-zinc-400">{copy("ui.085")}</span>
          </label>
          <textarea value={bio} onChange={e => setBio(e.target.value)}
            placeholder={copy("ui.088")}
            rows={3}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors resize-none"/>
        </div>

        {/* Optional desktop integration */}
        <details className="rounded-xl border border-zinc-700 p-4">
          <summary className="cursor-pointer text-sm font-medium text-zinc-300">{copy("internal.desktopSettings")}</summary>
        <div className="mt-4">
          <label className="text-xs font-mono uppercase tracking-[0.06em] text-zinc-400 block mb-1.5">
            <span className="flex items-center gap-1.5"><Key size={11}/>{copy("ui.089")}</span>
          </label>
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 focus-within:border-zinc-500 transition-colors">
              <input
                type={showToken ? "text" : "password"}
                value={apiToken}
                onChange={e => setApiToken(e.target.value)}
                placeholder={copy("ui.090")}
                className="flex-1 py-2.5 bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none font-mono"
              />
              <button type="button" onClick={() => setShowToken(v => !v)}
                className="text-zinc-400 hover:text-zinc-400 transition-colors shrink-0">
                {showToken ? <EyeOff size={13}/> : <Eye size={13}/>}
              </button>
            </div>
          </div>
          <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
            {copy("Введи любой текст — этот же токен укажи в настройках десктопного приложения. Например: ")}<span className="font-mono text-zinc-400">{copy("ui.092")}</span>
          </p>
        </div>

        </details>

        {/* Preview */}
        {name.trim() && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-800/50 p-3 flex items-center gap-3">
            <Avatar profile={{ name, email, simulator, bio, apiToken: "", createdAt: "" }} size="md"/>
            <div>
              <p className="text-sm font-semibold text-zinc-200">{name}</p>
              <p className="text-xs text-zinc-400">{copy(simulator)}</p>
            </div>
          </div>
        )}

        {/* Submit */}
        <button onClick={handleSubmit}
          className={cn(
            "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all",
            saved
              ? "bg-lime-400/15 border border-lime-400/30 text-lime-400"
              : "bg-lime-400 hover:bg-lime-300 text-zinc-950 shadow-lg shadow-lime-400/20"
          )}>
          {saved ? <><CheckCircle size={15}/>{copy("ui.093")}</> : <><Save size={15}/>{copy(isNew ? "Создать профиль" : "Сохранить изменения")}</>}
        </button>
      </div>
    </div>
  );
}

// ─── Stats from telemetry history ─────────────────────────────────────────────
function StatsSection() {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const { levelProgress, driverRank } = useTelemetry();
  const [history, setHistory]   = useState<LapHistoryEntry[]>([]);
  const [streak,  setStreak]    = useState<ReturnType<typeof computeStreak> | null>(null);

  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    setStreak(computeStreak());
  }, []);

  const lp = levelProgress ?? computeLevelProgress(null);
  const trend = history.length >= 2
    ? history[0].overallScore - history[history.length - 1].overallScore
    : 0;

  return (
    <div className="space-y-4">
      {/* XP + Level */}
      <div className="rounded-xl border border-line bg-surface-1 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="apex-label mb-1">{copy("ui.095")}</p>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-semibold tracking-tight text-zinc-50">{copy(lp.level)}</span>

            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-400 font-mono">{copy(lp.totalXP)} {copy(" XP")}</p>

          </div>
        </div>
        {/* XP bar */}
        <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
          <div className="h-full rounded-full bg-lime-400 transition-all duration-700"
            style={{ width: `${lp.progressPct}%` }}/>
        </div>
        <p className="text-xs text-zinc-400 font-mono mt-1.5">
          {copy(lp.xpToNextLevel)} {copy(" XP до следующего уровня")}</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-zinc-800/80">
        {[
          { label: "Кругов загружено", value: history.length, icon: Activity, color: "text-blue-400" },
          { label: "Серия дней",       value: streak?.currentStreak ?? 0, icon: Calendar, color: "text-orange-400", suffix: "д" },
          { label: "Тренд счёта",      value: history.length >= 2 ? trend : "—", icon: trend >= 0 ? TrendingUp : TrendingDown,
            color: trend > 0 ? "text-teal-300" : trend < 0 ? "text-red-300" : "text-zinc-100",
            prefix: history.length >= 2 && trend > 0 ? "+" : "" },
        ].map(({ label, value, icon: Icon, color, suffix, prefix }) => (
          <div key={label} className="bg-surface-1 px-4 py-3">
            <p className="flex items-center gap-1.5 text-xs leading-tight text-zinc-500"><Icon size={13} aria-hidden="true"/>{copy(label)}</p>
            <p className={cn("apex-value mt-1.5 text-xl", label === "Тренд счёта" ? color : "")}>
              {copy(prefix)}{copy(value)}{copy(suffix)}
            </p>
          </div>
        ))}
      </div>

      {history.length >= 2 && <p className="text-xs leading-relaxed text-zinc-400">{copy("Score change from first to latest local analysis")}: {new Date(history[history.length - 1].uploadedAt).toLocaleDateString(displayLang)} — {new Date(history[0].uploadedAt).toLocaleDateString(displayLang)}</p>}
      {history.length < 2 && <p className="text-sm text-zinc-400">{copy("internal.trendHint")}</p>}
      {/* Score sparkline */}
      {history.length >= 2 && (
        <div className="rounded-xl border border-line bg-surface-1 p-4">
          <p className="apex-label mb-3">{copy("ui.103")}</p>
          <div className="rounded-xl bg-zinc-950 border border-zinc-800 overflow-hidden">
            <svg viewBox="0 0 500 100" role="img" aria-label={copy("ui.103")} className="w-full" style={{ height: 140 }}>
              {(() => {
                const scores = [...history].reverse().map(e => e.overallScore);
                const min = Math.max(0, Math.min(...scores) - 5);
                const max = Math.min(100, Math.max(...scores) + 5);
                const toX = (i: number) => 16 + (i / Math.max(1, scores.length - 1)) * 468;
                const toY = (s: number) => 10 + 50 - ((s - min) / (max - min || 1)) * 50;
                const d = scores.map((s, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(s).toFixed(1)}`).join(" ");
                const area = `${d} L ${toX(scores.length-1).toFixed(1)} 70 L 16 70 Z`;
                return (
                  <>
                    <path d={area} fill="rgba(228,228,231,0.05)"/>
                    <path d={d} fill="none" stroke="#e4e4e7" strokeWidth="1.75" strokeLinejoin="round"/>
                    {scores.map((s, i) => <circle key={i} cx={toX(i)} cy={toY(s)} r="3" fill={i===scores.length-1?"#a3e635":"#09090b"} stroke={i===scores.length-1?"#a3e635":"#e4e4e7"} strokeWidth="1.5"><title>{new Date([...history].reverse()[i].uploadedAt).toLocaleDateString(displayLang)}: {s}/100</title></circle>)}
                    <text x="16" y="94" fill="#a9a9b2" fontSize="11" fontFamily="var(--font-mono), monospace">{new Date(history[history.length - 1].uploadedAt).toLocaleDateString(displayLang)} · {scores[0]}/100</text>
                    <text x="484" y="94" textAnchor="end" fill="#a9a9b2" fontSize="11" fontFamily="var(--font-mono), monospace">{new Date(history[0].uploadedAt).toLocaleDateString(displayLang)} · {scores[scores.length - 1]}/100</text>
                  </>
                );
              })()}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const copy = useCopy();
  const { lang: displayLang } = useLang();
  const [profile,  setProfile]  = useState<UserProfile | null>(null);
  const [editing,  setEditing]  = useState(false);
  const [mounted,  setMounted]  = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setMounted(true);
    setProfile(loadProfile());
  }, []);

  if (!mounted) return null;

  const handleSave = (p: UserProfile) => {
    setProfile(p);
    setEditing(false);
  };

  // ── No profile → creation form ─────────────────────────────────────────────
  if (!profile) {
    return (
      <AppPage className="animate-fade-in">
        <PageHeader section={copy("ds.nav.learn")} title={copy("ui.104")} description={copy("ui.105")} />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 max-w-2xl"><ProfileForm existing={null} onSave={handleSave}/></div>
          <aside className="h-fit border-t border-line pt-5 text-sm leading-relaxed text-zinc-400 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-1">
            <p className="apex-label mb-3">{copy("ds.pf.usesTitle")}</p>
            <ul className="space-y-3">
              {["ds.pf.use1", "ds.pf.use2", "ds.pf.use3"].map((k, i) => (
                <li key={k} className="grid grid-cols-[20px_minmax(0,1fr)] gap-2"><span className="font-mono text-2xs text-zinc-500">{String(i + 1).padStart(2, "0")}</span><span>{copy(k)}</span></li>
              ))}
            </ul>
          </aside>
        </div>
      </AppPage>
    );
  }

  // ── Has profile → show profile ─────────────────────────────────────────────
  return (
    <AppPage className="animate-fade-in">
      {editing ? (
        <>
          <PageHeader section={copy("ds.nav.learn")} title={copy("ds.pf.edit")} description={copy("ds.pf.local")} />
          <div className="mt-8 max-w-2xl"><ProfileForm existing={profile} onSave={handleSave} onCancel={() => setEditing(false)}/></div>
        </>
      ) : (
        <>
          <PageHeader
            section={copy("ds.nav.learn")}
            title={<span className="flex items-center gap-4"><Avatar profile={profile} size="lg"/><span className="min-w-0 truncate">{profile.name}</span></span>}
            description={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="rounded border border-zinc-700 px-1.5 py-0.5 text-xs text-zinc-200">{copy(profile.simulator)}</span><span className="text-sm">{copy("ds.pf.since")}: {new Date(profile.createdAt).toLocaleDateString(locales[displayLang], { month: "long", year: "numeric" })}</span>{profile.email && <span className="font-mono text-xs">{profile.email}</span>}</span>}
            actions={<Button variant="outline" size="md" onClick={() => setEditing(true)}><Edit3 size={14} aria-hidden="true"/>{copy("ds.pf.edit")}</Button>}
          />
          {profile.bio && <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-zinc-300">{profile.bio}</p>}
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0"><StatsSection/></div>
            <aside className="h-fit rounded-xl border border-line p-5">
              <p className="apex-label mb-2">{copy("ui.108")}</p>
              <p className="mb-4 text-sm leading-relaxed text-zinc-400">{copy("ds.pf.local")}</p>
              {confirmDelete ? (
                <div role="alertdialog" aria-labelledby="pf-confirm" className="rounded-lg border border-danger/30 bg-danger/[0.05] p-3">
                  <p id="pf-confirm" className="text-sm text-zinc-200">{copy("ds.pf.confirm")}</p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="danger" size="sm" onClick={() => { clearProfile(); setProfile(null); setConfirmDelete(false); }}>{copy("ds.pf.confirmYes")}</Button>
                    <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} autoFocus>{copy("ds.pf.cancel")}</Button>
                  </div>
                </div>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>{copy("ui.109")}</Button>
              )}
            </aside>
          </div>
        </>
      )}
    </AppPage>
  );
}
