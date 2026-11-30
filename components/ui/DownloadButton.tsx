"use client";
import { useCopy } from "../../shared/i18n/react";

import { useState, useEffect } from "react";
import { Download, Monitor, Loader2, ChevronDown, ExternalLink, Shield, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/ui/Brand";
import { Chapter } from "@/components/landing/Chapter";

// All downloads go through our own API route — no CORS issues, no placeholder to forget
const DOWNLOAD_EXE  = "/api/download?format=exe";
const DOWNLOAD_MSI  = "/api/download?format=msi";
const DOWNLOAD_INFO = "/api/download?format=info";

interface ReleaseInfo {
  version: string;
  exe: { name: string; url: string; size: number } | null;
  msi: { name: string; url: string; size: number } | null;
}

function fmt(b: number): string {
  return b < 1_048_576 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1_048_576).toFixed(1)} MB`;
}

function useRelease() {
  const [info,    setInfo]    = useState<ReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [noRepo,  setNoRepo]  = useState(false);

  useEffect(() => {
    fetch(DOWNLOAD_INFO)
      .then(r => r.json())
      .then((d: ReleaseInfo & { error?: string }) => {
        if (d.error?.includes("not configured")) { setNoRepo(true); }
        else if (!d.error) setInfo(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { info, loading, noRepo };
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
export function DownloadButtonHero({ className }: { className?: string }) {
  const copy = useCopy();
  const { info, loading, noRepo } = useRelease();
  const [showMore, setShowMore] = useState(false);

  // No release yet → link to /download page which explains the situation
  const href = info?.exe ? DOWNLOAD_EXE : info?.msi ? DOWNLOAD_MSI : "/dashboard";

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <a href={href}
        className={cn(
          "group flex items-center gap-3 px-7 py-4 rounded-2xl font-semibold text-base transition-all duration-200",
          "bg-lime-400 hover:bg-lime-300 text-zinc-950",
          "shadow-xl shadow-lime-400/25 hover:shadow-lime-400/40 hover:-translate-y-0.5",
          loading && "opacity-80 cursor-wait",
        )}>
        {loading
          ? <Loader2 size={20} className="animate-spin shrink-0"/>
          : <Download size={20} className="shrink-0 group-hover:animate-bounce"/>
        }
        <span>{copy(loading ? "Подождите…" : info?.exe || info?.msi ? "Скачать для Windows" : "Open web app")}</span>
        <Monitor size={18} className="opacity-50 shrink-0"/>
        {info?.version && <span className="text-xs font-mono opacity-60">{info.version}</span>}
      </a>

      {!loading && !info?.exe && !info?.msi && <p role="status" className="max-w-sm text-center text-sm text-zinc-400">{copy("Desktop download is currently unavailable. You can analyse a lap in the web app.")}</p>}
      {/* Meta */}
      <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono">
        <Shield size={10} className="text-lime-400/70"/>
        <span>{copy("ui.273")}</span>
        {info?.exe && <><span>·</span><span>{copy(fmt(info.exe.size))}</span></>}
        <span>·</span>
        <span>{copy("ui.275")}</span>
      </div>

      {/* MSI alternative */}
      {info?.msi && (
        <div>
          <button onClick={() => setShowMore(v => !v)}
            className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-400 transition-colors font-mono mx-auto">
            <ChevronDown size={11} className={cn("transition-transform", showMore && "rotate-180")}/>
            {copy("ui.570")}</button>
          {showMore && (
            <div className="mt-2 flex flex-col items-center gap-1.5">
              <a href={DOWNLOAD_MSI}
                className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-300 font-mono transition-colors">
                <Download size={10}/>
                {info.msi.name} ({copy(fmt(info.msi.size))}{copy("ui.571")}</a>
              <a href="/download"
                className="flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-zinc-400 font-mono transition-colors">
                <ExternalLink size={10}/>
                {copy("ui.572")}</a>
            </div>
          )}
        </div>
      )}

      {noRepo && (
        <p className="text-2xs text-zinc-500 font-mono">
          {copy("ui.573")}</p>
      )}
    </div>
  );
}

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
export function DownloadButtonNavbar({ className }: { className?: string }) {
  const copy = useCopy();
  const { info, loading } = useRelease();
  return (
    <a href={info?.exe ? DOWNLOAD_EXE : info?.msi ? DOWNLOAD_MSI : "/download"}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-lg border border-zinc-700 px-3 text-xs font-medium text-zinc-200 transition-colors",
        "hover:border-zinc-600 hover:bg-zinc-800/60 hover:text-zinc-50",
        loading && "opacity-60",
        className,
      )}>
      {loading ? <Loader2 size={13} className="animate-spin" aria-hidden="true"/> : <Download size={13} aria-hidden="true"/>}
      {loading ? "…" : copy("Windows app")}
    </a>
  );
}

// ─── SECTION ─────────────────────────────────────────────────────────────────
export function DownloadSection() {
  const copy = useCopy();
  const { info, loading } = useRelease();

  return (
    <section aria-labelledby="desktop-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container">
        <div className="grid items-start gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <Chapter index={5} label="ds.l.ch.desktop" />
            <h2 id="desktop-title" className="apex-section-title">
              {copy("ui.576")}{" "}{copy("ui.577")}
            </h2>
            <p className="apex-intro">{copy("ui.578")}</p>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-300">{["iRacing", "Assetto Corsa Competizione", "rFactor 2"].map(sim => <li key={sim} className="flex items-center gap-2"><span aria-hidden="true" className="h-1 w-1 rounded-full bg-zinc-500" />{sim}</li>)}</ul>

            {!loading && !info?.exe && !info?.msi && <p role="status" className="mt-6 text-sm leading-relaxed text-zinc-400">{copy("Desktop download is currently unavailable. You can analyse a lap in the web app.")}</p>}
            <a href={info?.exe ? DOWNLOAD_EXE : info?.msi ? DOWNLOAD_MSI : "/telemetry"}
              className={cn(
                "mt-8 inline-flex h-12 items-center gap-2.5 rounded-lg px-5 text-[15px] font-semibold transition-colors",
                info?.exe || info?.msi ? "bg-lime-400 text-zinc-950 hover:bg-lime-300" : "border border-zinc-700 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-900",
                loading && "cursor-wait opacity-75",
              )}>
              {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true"/> : info?.exe || info?.msi ? <Download size={18} aria-hidden="true" /> : <Monitor size={18} aria-hidden="true" />}
              {copy(loading ? "Загрузка…" : info?.exe || info?.msi ? "Скачать для Windows" : "Open web app")}

            </a>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5"><Shield size={13} className="text-zinc-500" aria-hidden="true"/>{copy("ui.273")}</span>
              {info?.exe && <span>{fmt(info.exe.size)}</span>}
              {info?.msi && <a href={DOWNLOAD_MSI} className="flex items-center gap-1 transition-colors hover:text-zinc-400"><Download size={10}/>{copy("ui.580")}</a>}
              <a href="/download" className="flex items-center gap-1.5 text-zinc-300 underline-offset-4 transition-colors hover:text-zinc-50 hover:underline"><ExternalLink size={13} aria-hidden="true"/>{copy("ui.572")}</a>
            </div>
          </div>

          {/* Product preview — flat panel, no fake OS chrome */}
          <div className="overflow-hidden rounded-xl border border-line bg-surface-1 shadow-raised" aria-label={copy("Demo preview")}>
            <div className="flex items-center gap-2.5 border-b border-line bg-zinc-950 px-4 py-3">
              <BrandMark size={20} />
              <span className="text-xs font-medium text-zinc-200">{copy("ui.271")}</span>
              <span className="ml-auto rounded border border-sky-300/30 px-1.5 py-0.5 text-2xs text-sky-300">{copy("Demo preview")}</span>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2">
                <Monitor size={14} className="shrink-0 text-zinc-400" aria-hidden="true"/>
                <span className="truncate font-mono text-[11px] text-zinc-400">
                  {copy("Your telemetry folder")}</span>
              </div>
              <div className="space-y-2">
                {[
                  { name: "monza_porsche_lap01.csv", status: "done",      size: "184 KB", time: "только что" },
                  { name: "monza_porsche_lap02.csv", status: "uploading", size: "191 KB", time: "" },
                  { name: "monza_porsche_lap03.csv", status: "pending",   size: "177 KB", time: "" },
                ].map(item => (
                  <div key={item.name} className="flex items-center gap-3 rounded-md border border-zinc-800 px-3 py-2">
                    <div className={cn("h-2 w-2 shrink-0 rounded-full",
                      item.status === "done"      && "bg-emerald-400",
                      item.status === "uploading" && "bg-zinc-300",
                      item.status === "pending"   && "bg-zinc-600",
                    )}/>
                    <span className="flex-1 truncate font-mono text-[11px] text-zinc-400">{item.name}</span>
                    <span className="font-mono text-2xs text-zinc-400">{item.size}</span>
                    <span className={cn("font-mono text-2xs",
                      item.status === "done"      && "text-emerald-300",
                      item.status === "uploading" && "text-zinc-300",
                      item.status === "pending"   && "text-zinc-400",
                    )}>
                      {copy(item.status === "done" ? item.time : item.status === "uploading" ? "загрузка…" : "ожидание")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── COMPACT LINK ─────────────────────────────────────────────────────────────
export function DownloadLink({ className }: { className?: string }) {
  const copy = useCopy();
  const { info, loading } = useRelease();
  return (
    <a href={info?.exe ? DOWNLOAD_EXE : info?.msi ? DOWNLOAD_MSI : "/download"}
      className={cn("inline-flex items-center gap-2 text-sm text-lime-400 hover:text-lime-300 transition-colors font-medium", className)}>
      <Download size={14}/>
      {copy(info?.exe || info?.msi ? "ui.279" : "Desktop app")}{!loading && info?.version ? ` ${info.version}` : ""}
    </a>
  );
}
