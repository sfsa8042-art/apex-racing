"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useCopy, LanguageSwitch } from "@/context/LanguageContext";
import { ProjectStory } from "@/components/landing/ProjectStory";
import { DownloadSection } from "@/components/ui/DownloadButton";
import { HeroVisual, HeroCredit } from "@/components/landing/HeroVisual";
import { AnalysisPreview } from "@/components/landing/AnalysisPreview";
import { Reveal } from "@/components/landing/Reveal";
import { Brand } from "@/components/ui/Brand";
import { buttonVariants } from "@/components/ui/Button";
import { ModuleIcon } from "@/lib/ui/icons";
import { HeroTrace } from "@/components/landing/HeroTrace";
import { Chapter } from "@/components/landing/Chapter";

export type SampleTrace = { time: number[]; speed: number[]; throttle: number[]; brake: number[] };
export type ModuleSummary = { id: string; number: number | string; title: string; tier: string; lessons: number; durationMin: number };

const TIER_LABEL: Record<string, string> = { beginner: "Начальный", intermediate: "Средний", advanced: "Продвинутый" };

function NavBar() {
  const copy = useCopy();
  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <a href="#main-content" className="skip-link">{copy("ds.skip")}</a>
      <nav className="apex-container flex h-16 items-center gap-3" aria-label={copy("ds.mainNav")}>
        <Link href="/" aria-label="APEX" className="shrink-0 rounded-md"><Brand size={28} /></Link>
        <div className="ml-8 hidden items-center gap-7 text-sm text-zinc-300 md:flex">
          <a href="#product" className="transition-colors hover:text-zinc-50">{copy("ds.l.product")}</a>
          <a href="#how-it-works" className="transition-colors hover:text-zinc-50">{copy("ui.304")}</a>
          <a href="#academy" className="transition-colors hover:text-zinc-50">{copy("ui.013")}</a>
          <a href="#download" className="transition-colors hover:text-zinc-50">{copy("Desktop app")}</a>
        </div>
        <div className="flex-1" />
        <LanguageSwitch compact />
        <Link href="/telemetry" className={buttonVariants({ size: "sm" })}>{copy("Analyse a lap")}</Link>
      </nav>
    </header>
  );
}

function Hero({ trace }: { trace: SampleTrace }) {
  const copy = useCopy();
  const spec: [string, string][] = [
    ["ds.l.spec.sims", "iRacing · ACC · rFactor 2"],
    ["ds.l.spec.formats", "ds.l.spec.formatsVal"],
    ["ds.l.spec.lang", "English · Русский"],
    ["ds.l.spec.access", "ds.l.spec.accessVal"],
  ];
  return (
    <section className="relative flex min-h-[min(100dvh,980px)] flex-col overflow-hidden" aria-labelledby="hero-title">
      <HeroVisual />
      <div className="apex-container relative z-10 flex flex-1 flex-col justify-end pb-8 pt-[calc(max(58vh,340px)-72px)] sm:pb-10 lg:justify-center lg:pt-28">
        <div className="max-w-[35rem] xl:max-w-[38rem]">
          <p className="mb-6 flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.06em] text-zinc-300 sm:gap-3 sm:text-xs sm:tracking-[0.1em]">
            <span aria-hidden="true" className="h-2 w-2 bg-lime-400" />
            <span className="font-semibold text-zinc-50">APEX</span>
            <span aria-hidden="true" className="h-px w-4 shrink-0 bg-zinc-600 sm:w-6" />
            <span>{copy("Telemetry analysis for sim racing")}</span>
          </p>
          <h1 id="hero-title" className="apex-display !text-[clamp(44px,5.6vw,84px)]">{copy("landing.headline")}</h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-zinc-300">{copy("landing.subhead")}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/telemetry" className={buttonVariants({ size: "lg" })}>{copy("Analyse my lap")}<ArrowRight size={17} aria-hidden="true" /></Link>
            <a href="#product" className={buttonVariants({ size: "lg", variant: "ghost", className: "text-zinc-200" })}>{copy("See an example")}<ArrowRight size={15} className="rotate-90" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
      <div className="apex-container relative z-10 flex justify-start pb-2 lg:justify-end">
        <HeroCredit />
      </div>
      <div className="relative z-10 animate-hero-rise" style={{ animationDelay: "260ms" }}>
        <HeroTrace trace={trace} />
      </div>
      <div className="relative z-10 border-t border-white/10 bg-zinc-950/80 backdrop-blur-md">
        <dl className="apex-container grid grid-cols-2 gap-y-4 py-5 lg:grid-cols-4">
          {spec.map(([label, value]) => (
            <div key={label} className="min-w-0 pr-4">
              <dt className="apex-label">{copy(label)}</dt>
              <dd className="mt-1 text-sm text-zinc-200">{copy(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function SectionHeader({ eyebrow, title, intro, id, center = false, index }: { eyebrow: string; title: string; intro?: string; id: string; center?: boolean; index: number }) {
  const copy = useCopy();
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Chapter index={index} label={eyebrow} center={center} />
      <h2 id={id} className="apex-section-title">{copy(title)}</h2>
      {intro && <p className={center ? "apex-intro mx-auto" : "apex-intro"}>{copy(intro)}</p>}
    </div>
  );
}

/** Annotation pins on the product plate. Positions are % of the captured 1600×1000 workspace image. */
const PLATE_NOTES: { key: string; x: number; y: number }[] = [
  { key: "metrics", x: 87.5, y: 14.5 },
  { key: "map", x: 12.5, y: 33 },
  { key: "charts", x: 58, y: 52.7 },
  { key: "findings", x: 97.4, y: 23.6 },
];

function Workspace() {
  const copy = useCopy();
  return (
    <section aria-labelledby="ws-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
          <div>
            <Chapter index={2} label="ds.l.ch.workspace" />
            <h2 id="ws-title" className="apex-section-title max-w-xl">{copy("ds.l.ws.title")}</h2>
          </div>
          <p className="apex-intro lg:mt-0 lg:pb-1">{copy("ds.l.ws.body")}</p>
        </div>
      </div>
      <Reveal className="mx-auto mt-12 min-w-0 max-w-[1360px] px-[var(--page-pad)] sm:mt-14">
        <figure>
          <div className="relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 shadow-raised">
            <picture>
              {/* Phones get a legible detail crop (map + charts) instead of the whole workspace at 1/4 scale */}
              <source media="(max-width: 767px)" type="image/webp" srcSet="/images/product/workspace-detail-960.webp 960w" sizes="100vw" />
              <source type="image/webp" srcSet="/images/product/workspace-1600.webp 1600w, /images/product/workspace-960.webp 960w" sizes="(min-width: 1400px) 1312px, 100vw" />
              <img src="/images/product/workspace-1600.jpg" width={1600} height={1000} loading="lazy" decoding="async"
                alt={copy("ds.l.ws.caption")} className="block h-auto w-full" />
            </picture>
            {PLATE_NOTES.map((n, i) => (
              <span key={n.key} aria-hidden="true" className="absolute hidden h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-lime-400 font-mono text-[11px] font-semibold text-zinc-950 shadow-[0_0_0_4px_rgb(9_9_11/0.85)] md:flex"
                style={{ left: `${n.x}%`, top: `${n.y}%` }}>{i + 1}</span>
            ))}
          </div>
          <figcaption className="mt-8">
            <p className="sr-only">{copy("ds.l.ws.caption")}</p>
            <ol className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {PLATE_NOTES.map((n, i) => (
                <li key={n.key} className="border-t border-zinc-800 pt-4">
                  <p className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-lime-400">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-[15px] font-semibold text-zinc-100">{copy(`ds.l.plate.${n.key}`)}</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy(`ds.l.plate.${n.key}Body`)}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-xs text-zinc-500">{copy("ds.l.ws.caption")}</p>
          </figcaption>
        </figure>
      </Reveal>
    </section>
  );
}

function Workflow() {
  const copy = useCopy();
  const steps = [["ui.327", "ui.328"], ["ui.329", "ui.330"], ["ui.333", "ui.334"]];
  return (
    <section id="how-it-works" aria-labelledby="flow-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-20">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Chapter index={3} label="ds.l.ch.process" />
          <h2 id="flow-title" className="apex-section-title max-w-sm">{copy("ui.326")}</h2>
        </div>
        <ol className="border-b border-zinc-800">
          {steps.map(([t, d], i) => (
            <li key={t} className="border-t border-zinc-800">
              <Reveal delay={i * 70} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 py-7 sm:grid-cols-[112px_minmax(0,1fr)] sm:py-9">
                <span aria-hidden="true" className="font-display text-[44px] font-semibold leading-none tracking-[-0.04em] text-zinc-700 sm:text-[64px]">{String(i + 1).padStart(2, "0")}</span>
                <div className="sm:pt-2">
                  <h3 className="text-xl font-semibold tracking-tight text-zinc-50">{copy(t)}</h3>
                  <p className="mt-2 max-w-md text-[15px] leading-relaxed text-zinc-400">{copy(d)}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function AcademySection({ modules }: { modules: ModuleSummary[] }) {
  const copy = useCopy();
  const totalLessons = modules.reduce((s, m) => s + m.lessons, 0);
  return (
    <section id="academy" aria-labelledby="ac-title" className="border-t border-line bg-zinc-900/30 py-20 sm:py-28">
      <div className="apex-container grid items-start gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
        <Reveal className="order-2 min-w-0 lg:order-1">
          <div className="overflow-hidden rounded-xl border border-line bg-zinc-950">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <span className="text-sm font-medium text-zinc-100">{copy("ui.013")}</span>
              <span className="font-mono text-xs text-zinc-500">{copy("ds.l.ac.modules").replace("{0}", String(modules.length)).replace("{1}", String(totalLessons))}</span>
            </div>
            <ul className="divide-y divide-zinc-800/80">
              {modules.slice(0, 6).map(m => (
                <li key={m.id}>
                  <Link href={`/academy?module=${m.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-zinc-900">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
                      <ModuleIcon moduleId={m.id} size={16} className="text-zinc-300 group-hover:text-lime-400" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-zinc-100">{copy(m.title)}</span>
                      <span className="mt-0.5 block text-xs text-zinc-500"><span className="font-mono">{copy("ui.003")}{m.number}</span> · {copy(TIER_LABEL[m.tier])} · {m.durationMin}{copy(" мин")}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-zinc-500">{copy("ds.l.lessonsCount").replace("{0}", String(m.lessons))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        <div className="order-1 min-w-0 lg:order-2 lg:pt-4">
          <SectionHeader index={4} id="ac-title" eyebrow="ds.l.ch.academy" title="landing.lessonPractice" intro="ui.296" />
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-zinc-400">{copy("landing.lessonBody")}</p>
          <Link href="/academy" className={buttonVariants({ variant: "outline", size: "md", className: "mt-8" })}>{copy("ds.l.ac.cta")}<ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const copy = useCopy();
  const cols: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
    { title: "ds.l.footer.analyse", links: [{ href: "/telemetry", label: "ds.up.title" }, { href: "/sessions", label: "Sessions" }, { href: "/dashboard", label: "Dashboard" }] },
    { title: "ds.l.footer.learn", links: [{ href: "/academy", label: "ui.013" }, { href: "/tracks", label: "Tracks" }, { href: "/cars", label: "Cars" }] },
    { title: "ds.l.footer.desktop", links: [{ href: "/download", label: "ui.271" }, { href: "https://github.com/sfsa8042-art/apex-racing/releases", label: "ds.l.footer.releases", external: true }] },
    { title: "ds.l.footer.project", links: [{ href: "#behind-the-project", label: "landing.behind" }, { href: "https://github.com/sfsa8042-art/apex-racing", label: "ds.l.footer.source", external: true }, { href: "/credits", label: "ds.cr.title" }] },
  ];
  return (
    <footer className="border-t border-line">
      <div className="apex-container grid gap-10 py-14 md:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))]">
        <div>
          <Brand size={26} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-400">{copy("ds.l.footer.tagline")}</p>
        </div>
        {cols.map(col => (
          <nav key={col.title} aria-label={copy(col.title)}>
            <h2 className="apex-label">{copy(col.title)}</h2>
            <ul className="mt-3 space-y-2.5">
              {col.links.map(l => (
                <li key={l.href}>
                  {l.external
                    ? <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-zinc-300 transition-colors hover:text-zinc-50">{copy(l.label)}<ArrowUpRight size={12} aria-hidden="true" /></a>
                    : <Link href={l.href} className="text-sm text-zinc-300 transition-colors hover:text-zinc-50">{copy(l.label)}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="apex-container flex flex-wrap items-center justify-between gap-4 py-6">
          <p className="text-xs text-zinc-500">{`© ${new Date().getFullYear()} APEX Racing`}</p>
          <LanguageSwitch compact />
        </div>
      </div>
    </footer>
  );
}

export function LandingPage({ modules, trace }: { modules: ModuleSummary[]; trace: SampleTrace }) {
  const copy = useCopy();
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <NavBar />
      <main id="main-content">
        <Hero trace={trace} />

        <section id="product" aria-labelledby="product-title" className="scroll-mt-4 py-20 sm:py-28">
          <div className="apex-container">
            <div className="mb-12 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end lg:gap-16">
              <div>
                <Chapter index={1} label="ds.l.ch.platform" />
                <h2 id="product-title" className="apex-display max-w-2xl !text-[clamp(34px,4.2vw,56px)]">{copy("ui.323")}</h2>
              </div>
              <p className="apex-intro lg:mt-0 lg:pb-2">{copy("ui.324")}</p>
            </div>
            <Reveal><AnalysisPreview /></Reveal>
          </div>
        </section>

        <Workspace />
        <Workflow />
        <AcademySection modules={modules} />

        <div id="download" className="scroll-mt-4"><DownloadSection /></div>

        <ProjectStory />

        <section aria-labelledby="cta-title" className="border-t border-line py-20 sm:py-28">
          <div className="apex-container grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)] lg:items-end">
            <div>
              <span aria-hidden="true" className="mb-8 block h-px w-12 bg-lime-400" />
              <h2 id="cta-title" className="apex-display max-w-3xl !text-[clamp(36px,4.6vw,64px)]">{copy("ui.337")}</h2>
              <p className="apex-intro">{copy("Bring your telemetry file. Get a breakdown and choose what to practise next.")}</p>
            </div>
            <div className="flex flex-col gap-3 lg:items-end lg:pb-2">
              <Link href="/telemetry" className={buttonVariants({ size: "lg" })}>{copy("Analyse my lap")}<ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="/academy" className="text-sm text-zinc-400 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-zinc-100">{copy("ds.l.ac.cta")}</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
