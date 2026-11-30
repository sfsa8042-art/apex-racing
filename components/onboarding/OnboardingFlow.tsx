"use client";
import { useDialog } from "@/lib/hooks/useDialog";
import { BrandMark } from "@/components/ui/Brand";
import { useCopy } from "../../shared/i18n/react";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { ArrowRight, X, Activity, BarChart2, BookOpen, User, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/context/LanguageContext";
import { saveProfile, loadProfile, getInitials, avatarColor, generateToken } from "@/lib/profile/store";
import type { UserProfile } from "@/lib/profile/store";

const ONBOARDING_KEY = "apex_onboarded_v3";
const SIMULATORS = ["iRacing", "ACC", "rFactor 2", "Automobilista 2", "Другой"];

export function OnboardingFlow() {
  const copy = useCopy();
  const pathname = usePathname();
  const { t } = useLang();
  const [visible,   setVisible]   = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [step,      setStep]      = useState(0); // 0=welcome, 1=profile, 2=done

  // Profile form state
  const [name,      setName]      = useState("");
  const [email,     setEmail]     = useState("");
  const [simulator, setSimulator] = useState("iRacing");
  const [error,     setError]     = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Profile setup is optional and only offered on the profile page.
    setVisible(false);
    setDismissed(true);
    if (pathname !== "/profile") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("skipOnboarding") === "1") {
      try { localStorage.setItem(ONBOARDING_KEY, "1"); } catch {}
      setVisible(false);
      setDismissed(true);
      return;
    }
    const profile = loadProfile();
    const skipped = localStorage.getItem(ONBOARDING_KEY) === "1";
    // Show only when there is no profile and the user has not dismissed/skipped
    if (!profile && !skipped) {
      setDismissed(false);
      setVisible(true);
      setStep(0);
    }
  }, [pathname]);

  const panelRef = useDialog<HTMLDivElement>(visible && !dismissed, () => finish());

  const finish = () => {
    try { localStorage.setItem(ONBOARDING_KEY, "1"); } catch {}
    setVisible(false);
    setDismissed(true);
  };

  const handleCreateProfile = () => {
    if (!name.trim()) { setError("Введи имя"); return; }
    const profile: UserProfile = {
      name: name.trim(),
      email: email.trim(),
      simulator,
      bio: "",
      apiToken: generateToken(),
      createdAt: new Date().toISOString(),
    };
    saveProfile(profile);
    setStep(2);
    setTimeout(() => { finish(); window.location.reload(); }, 900);
  };

  if (dismissed || !visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/85 backdrop-blur-sm p-4"
      style={{ animation: "fadeIn 0.2s cubic-bezier(0.2,0,0,1) both" }}
      onMouseDown={e => { if (e.target === e.currentTarget) finish(); }}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={copy("ds.onb.label")} tabIndex={-1}
        className="my-auto w-full max-w-md overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-overlay focus:outline-none"
        style={{ animation: "modalIn 0.24s cubic-bezier(0.22,1,0.36,1) both" }}>

        {/* ── Step 0: Welcome ─────────────────────────────────────────────── */}
        {step === 0 && (
          <>
            <div className="p-6 pb-5">
              <div className="flex items-center justify-between mb-5">
                <BrandMark size={36} />
                <button type="button" aria-label={copy("ds.close")} onClick={finish} className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100">
                  <X size={16} aria-hidden="true"/>
                </button>
              </div>

              <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-50 mb-1">{copy("ui.546")}</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {copy("ui.547")}</p>

              <div className="mt-5 space-y-3">
                {[
                  { icon: Activity,  color: "text-zinc-300", bg: "bg-zinc-800",
                    title: "ui.548", desc: "ui.549" },
                  { icon: BarChart2, color: "text-zinc-300", bg: "bg-zinc-800",
                    title: "ui.550", desc: "ui.551" },
                  { icon: BookOpen,  color: "text-zinc-300", bg: "bg-zinc-800",
                    title: "ui.552", desc: "ui.553" },
                ].map(({ icon: Icon, color, bg, title, desc }) => (
                  <div key={title} className="flex items-start gap-3 p-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50">
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", bg)}>
                      <Icon size={15} className={color}/>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-200">{copy(title)}</p>
                      <p className="text-xs text-zinc-500">{copy(desc)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 pb-6">
              <button onClick={() => setStep(1)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-lime-400 hover:bg-lime-300 text-zinc-950 font-semibold text-sm transition-all hover:scale-105">
                {copy("Начать — создать профиль ")}<ArrowRight size={16}/>
              </button>
              <button onClick={finish} className="w-full text-center text-xs text-zinc-500 hover:text-zinc-400 mt-2 py-1 transition-colors">
                {copy("ui.555")}</button>
            </div>
          </>
        )}

        {/* ── Step 1: Create profile ──────────────────────────────────────── */}
        {step === 1 && (
          <>
            <div className="px-6 pt-6 pb-4">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-lime-400/10 border border-lime-400/20 flex items-center justify-center">
                  <User size={18} className="text-lime-400"/>
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-100">{copy("ui.556")}</h2>
                  <p className="text-xs text-zinc-500">{copy("ui.557")}</p>
                </div>
              </div>

              <div className="space-y-3">
                {/* Name */}
                <div>
                  <label className="text-[11px] font-mono uppercase tracking-[0.06em] text-zinc-500 block mb-1">
                    {copy("ui.082")}</label>
                  <input value={name} onChange={e => { setName(e.target.value); setError(""); }}
                    placeholder={copy("ui.558")}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors"/>
                  {error && (
                    <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                      <AlertCircle size={11}/>{copy(error)}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="text-[11px] font-mono uppercase tracking-[0.06em] text-zinc-500 block mb-1">
                    {copy("Email ")}<span className="text-zinc-500">{copy("ui.085")}</span>
                  </label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder={copy("ivan@example.com")}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 outline-none focus:border-zinc-500 transition-colors"/>
                </div>

                {/* Simulator */}
                <div>
                  <label className="text-[11px] font-mono uppercase tracking-[0.06em] text-zinc-500 block mb-1.5">
                    {copy("ui.559")}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SIMULATORS.map(sim => (
                      <button key={sim} onClick={() => setSimulator(sim)}
                        className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                          simulator === sim
                            ? "bg-lime-400/15 border-lime-400/30 text-lime-400"
                            : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600")}>
                        {copy(sim)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Avatar preview */}
                {name.trim() && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-800/50 border border-zinc-700/50">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                      style={{ background: `${avatarColor(name)}20`, color: avatarColor(name) }}>
                      {copy(getInitials(name))}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-zinc-200">{name}</p>
                      <p className="text-xs text-zinc-500">{copy(simulator)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 pb-6 flex gap-2">
              <button onClick={() => setStep(0)}
                className="px-4 py-2.5 rounded-xl border border-zinc-700 text-zinc-400 hover:text-zinc-200 text-sm transition-colors">
                {copy("ui.560")}</button>
              <button onClick={handleCreateProfile}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-zinc-950 font-semibold text-sm transition-all">
                {copy("Создать профиль ")}<ArrowRight size={15}/>
              </button>
            </div>
          </>
        )}

        {/* ── Step 2: Done ─────────────────────────────────────────────────── */}
        {step === 2 && (
          <div className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-lime-400/15 border border-lime-400/25 flex items-center justify-center mx-auto mb-4"
              style={{ animation: "countUp 0.4s cubic-bezier(0.34,1.56,0.64,1) both" }}>
              <Check size={28} className="text-lime-400"/>
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-50 mb-2">{copy("ui.561")}</h2>
            <p className="text-sm text-zinc-500">
              {copy("Загрузи первый круг на странице ")}<span className="text-zinc-300 font-medium">{copy("ui.202")}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
