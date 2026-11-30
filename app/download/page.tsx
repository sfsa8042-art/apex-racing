"use client";
import { useCopy } from "../../shared/i18n/react";

import { useEffect, useState } from "react";
import { Download, Monitor, Shield, ChevronRight, ExternalLink, Loader2, AlertCircle, CheckCircle, Github } from "lucide-react";
import { LanguageSwitch } from "@/context/LanguageContext";
import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
import { buttonVariants } from "@/components/ui/Button";

interface ReleaseInfo {
  version: string;
  exe: { name: string; url: string; size: number } | null;
  msi: { name: string; url: string; size: number } | null;
}

function fmt(bytes: number): string {
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

const STEPS = [
  { n: "1", title: "Скачай установщик", desc: "Нажми кнопку ниже — скачается .exe файл" },
  { n: "2", title: "Запусти установщик", desc: "Дважды кликни по .exe, следуй инструкциям" },
  { n: "3", title: "Выбери папку телеметрии", desc: "iRacing: Documents\\iRacing\\telemetry" },
  { n: "4", title: "Вставь API-токен", desc: "Из настроек профиля на этом сайте" },
  { n: "5", title: "Нажми «Запустить»", desc: "Новые круги загружаются автоматически" },
];

export default function DownloadPage() {
  const copy = useCopy();
  const [info,    setInfo]    = useState<ReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/download?format=info")
      .then(r => {
        // The API redirects to /download?error=… for "no release" / "fetch failed"; surface that code.
        if (r.redirected) { r.body?.cancel().catch(() => {}); const code = new URL(r.url).searchParams.get("error"); return { error: code ?? "fetch_failed" }; }
        return r.json();
      })
      .then(d => {
        if (d.error) setError(d.error);
        else setInfo(d);
      })
      .catch(() => setError("Не удалось получить информацию о версии"))
      .finally(() => setLoading(false));
  }, []);

  const exeUrl = info?.exe ? "/api/download?format=exe" : null;
  const msiUrl = info?.msi ? "/api/download?format=msi" : null;

  const releasesUrl = `https://github.com/${process.env.NEXT_PUBLIC_GITHUB_REPO ?? "sfsa8042-art/apex-racing"}/releases`;
  const SIMS = [
    { sim: "iRacing",                   path: "Documents\\iRacing\\telemetry",                 ext: ".ibt / .csv" },
    { sim: "Assetto Corsa Competizione", path: "Documents\\Assetto Corsa Competizione\\MoTeC", ext: ".ld / .csv" },
    { sim: "rFactor 2",                  path: "rFactor2\\UserData\\Log\\Results",             ext: ".csv" },
    { sim: "Generic CSV / JSON",         path: "Любая папка",                                    ext: ".csv / .json" },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-line bg-zinc-950/90 backdrop-blur-md">
        <div className="apex-container flex h-14 items-center gap-4">
          <a href="#main-content" className="skip-link">{copy("ds.skip")}</a>
          <Link href="/" aria-label="APEX" className="rounded-md"><Brand size={26} /></Link>
          <div className="flex-1" />
          <LanguageSwitch compact />
          <Link href="/telemetry" className={buttonVariants({ variant: "outline", size: "sm", className: "hidden sm:inline-flex" })}>{copy("ds.dl.webAlt")}</Link>
        </div>
      </header>

      <main id="main-content" className="apex-container grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        {/* Product + download */}
        <section aria-labelledby="dl-title" className="min-w-0">
          <p className="apex-eyebrow">{copy("ds.dl.kicker")}</p>
          <h1 id="dl-title" className="apex-display !text-[clamp(40px,5vw,60px)]">{copy("ui.271")}</h1>
          <p className="apex-intro">{copy("ui.272")}</p>

          <ul className="mt-6 space-y-2.5">
            {["ds.dl.f1", "ds.dl.f2", "ds.dl.f3"].map(k => (
              <li key={k} className="flex items-start gap-3 text-[15px] text-zinc-300">
                <CheckCircle size={16} className="mt-0.5 shrink-0 text-lime-400" aria-hidden="true" />{copy(k)}
              </li>
            ))}
          </ul>

          <div className="mt-8 overflow-hidden rounded-xl border border-line bg-surface-1">
            <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
              <div className="flex items-center gap-3">
                <Monitor size={18} className="text-zinc-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-zinc-100">{copy("ui.273")}</p>
                  {loading && <div className="mt-1 h-3.5 w-24 animate-pulse rounded bg-zinc-800" />}
                  {info && <p className="font-mono text-xs text-zinc-400">{copy(info.version === "latest-build" ? "internal.currentRelease" : info.version)}</p>}
                  {error && <p className="font-mono text-xs text-zinc-500">{copy("ui.274")}</p>}
                </div>
              </div>
              <span className="rounded border border-zinc-700 px-1.5 py-0.5 text-2xs text-zinc-300">{copy("ui.275")}</span>
            </div>

            <div className="space-y-3 p-5" aria-live="polite">
              {loading ? (
                <div className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 text-sm text-zinc-400">
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />{copy("ui.276")}
                </div>
              ) : !exeUrl && !msiUrl ? (
                <div role="status" className="rounded-lg border border-amber-400/25 bg-amber-400/[0.05] p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-zinc-100">{copy("ui.277")}</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{copy(error && /fetch_failed|не удалось/i.test(error) ? "ds.dl.releaseError" : "ui.278")}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href="/telemetry" className={buttonVariants({ size: "sm" })}>{copy("ds.dl.webAlt")}</Link>
                        <a href={releasesUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "sm", variant: "outline" })}>
                          <Github size={14} aria-hidden="true" />{copy("ui.289")}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {exeUrl && (
                    <a href={exeUrl} className={buttonVariants({ size: "lg", className: "h-auto w-full justify-start py-3.5" })}>
                      <Download size={18} className="shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">
                        {copy("ui.279")}
                        {info?.exe && <span className="mt-0.5 block font-mono text-xs font-normal opacity-70">{info.exe.name} · {fmt(info.exe.size)}</span>}
                      </span>
                      <ChevronRight size={18} className="shrink-0 opacity-60" aria-hidden="true" />
                    </a>
                  )}
                  {msiUrl && info?.msi && (
                    <a href={msiUrl} className="flex w-full items-center gap-3 rounded-lg border border-zinc-700 px-4 py-3 text-sm transition-colors hover:border-zinc-600 hover:bg-zinc-800/50">
                      <Download size={15} className="shrink-0 text-zinc-400" aria-hidden="true" />
                      <span className="flex-1 text-left">
                        <span className="text-zinc-200">{copy("ui.280")}</span>
                        <span className="block font-mono text-xs text-zinc-500">{info.msi.name} · {fmt(info.msi.size)}</span>
                      </span>
                      <span className="text-xs text-zinc-500">{copy("ui.281")}</span>
                    </a>
                  )}
                </>
              )}
            </div>

            <div className="border-t border-line px-5 py-4">
              <p className="apex-label mb-2">{copy("ds.dl.req")}</p>
              <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-zinc-300">
                {["ui.282", "ui.283", "ui.285"].map(k => (
                  <li key={k} className="flex items-center gap-1.5"><Shield size={13} className="text-zinc-500" aria-hidden="true" />{copy(k)}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-4 text-sm text-zinc-500">{copy("ds.dl.webAltNote")}</p>
        </section>

        {/* Setup + compatibility */}
        <div className="min-w-0 space-y-10 lg:pt-2">
          <section aria-labelledby="dl-steps">
            <h2 id="dl-steps" className="apex-subsection-title">{copy("ui.286")}</h2>
            <ol className="mt-5 border-l border-zinc-800">
              {STEPS.map(step => (
                <li key={step.n} className="relative pb-5 pl-7 last:pb-0">
                  <span className="absolute -left-3 top-0 flex h-6 w-6 items-center justify-center rounded-md border border-zinc-700 bg-zinc-950 font-mono text-2xs text-zinc-200">{step.n}</span>
                  <p className="text-sm font-medium text-zinc-100">{copy(step.title)}</p>
                  <p className="mt-0.5 font-mono text-xs text-zinc-400">{copy(step.desc)}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="dl-sims">
            <h2 id="dl-sims" className="apex-subsection-title">{copy("ui.287")}</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400" tabIndex={0} role="region" aria-labelledby="dl-sims">
              <table className="w-full min-w-[420px] text-left text-sm">
                <thead className="bg-surface-1">
                  <tr>
                    <th scope="col" className="apex-label px-4 py-2.5 font-medium">{copy("ds.dl.sim")}</th>
                    <th scope="col" className="apex-label px-4 py-2.5 font-medium">{copy("ds.dl.folder")}</th>
                    <th scope="col" className="apex-label px-4 py-2.5 font-medium">{copy("ds.dl.files")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {SIMS.map(({ sim, path, ext }) => (
                    <tr key={sim}>
                      <th scope="row" className="px-4 py-3 font-medium text-zinc-100">{copy(sim)}</th>
                      <td className="break-all px-4 py-3 font-mono text-xs text-zinc-400">{copy(path)}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-300">{ext}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-400" aria-label="Links">
            <a href={releasesUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-zinc-100">
              <Github size={14} aria-hidden="true" />{copy("ui.289")}<ExternalLink size={12} aria-hidden="true" />
            </a>
            <Link href="/dashboard" className="hover:text-zinc-100">{copy("ui.290")}</Link>
            <Link href="/" className="hover:text-zinc-100">{copy("ui.291")}</Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
