"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { useCopy, LanguageSwitch } from "@/context/LanguageContext";
import { ProjectStory } from "@/components/landing/ProjectStory";
import { DownloadSection } from "@/components/ui/DownloadButton";
import { HeroVisual } from "@/components/landing/HeroVisual";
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
      <div className="apex-container relative z-10 flex flex-1 flex-col justify-center pb-8 pt-28 sm:pb-12 sm:pt-32">
        <div className="max-w-2xl">
          <p className="apex-eyebrow animate-hero-rise">{copy("Telemetry analysis for sim racing")}</p>
          <h1 id="hero-title" className="apex-display animate-hero-rise" style={{ animationDelay: "60ms" }}>{copy("landing.headline")}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-300 animate-hero-rise" style={{ animationDelay: "120ms" }}>{copy("landing.subhead")}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center animate-hero-rise" style={{ animationDelay: "180ms" }}>
            <Link href="/telemetry" className={buttonVariants({ size: "lg" })}>{copy("Analyse my lap")}<ArrowRight size={17} aria-hidden="true" /></Link>
            <a href="#product" className={buttonVariants({ size: "lg", variant: "outline", className: "bg-zinc-950/40 backdrop-blur-sm" })}>{copy("See an example")}</a>
          </div>
        </div>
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

function Workspace() {
  const copy = useCopy();
  return (
    <section aria-labelledby="ws-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end lg:gap-16">
          <SectionHeader index={2} id="ws-title" eyebrow="ds.l.ch.workspace" title="ds.l.ws.title" intro="ds.l.ws.body" />
          <ul className="space-y-3 lg:pb-1">
            {["ds.l.ws.p1", "ds.l.ws.p2", "ds.l.ws.p3"].map(k => (
              <li key={k} className="flex items-start gap-3 text-[15px] text-zinc-300">
                <Check size={17} className="mt-0.5 shrink-0 text-lime-400" aria-hidden="true" />{copy(k)}
              </li>
            ))}
          </ul>
        </div>
        <Reveal className="mt-12 min-w-0">
          <figure>
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-raised">
              <picture>
                <source type="image/webp" srcSet="/images/product/workspace-1600.webp 1600w, /images/product/workspace-960.webp 960w" sizes="(min-width: 1200px) 1104px, 100vw" />
                <img src="/images/product/workspace-1600.jpg" width={1600} height={1000} loading="lazy" decoding="async"
                  alt={copy("ds.l.ws.caption")} className="block h-auto w-full" />
              </picture>
            </div>
            <figcaption className="mt-4 flex flex-col gap-2 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-10">
              <span className="text-xs text-zinc-500">{copy("ds.l.ws.caption")}</span>
              <span className="max-w-md text-zinc-400"><span className="font-medium text-zinc-200">{copy("ui.292")}.</span> {copy("ui.293")}</span>
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

function Workflow() {
  const copy = useCopy();
  const steps = [["ui.327", "ui.328"], ["ui.329", "ui.330"], ["ui.333", "ui.334"]];
  return (
    <section id="how-it-works" aria-labelledby="flow-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container">
        <SectionHeader index={3} id="flow-title" eyebrow="ds.l.ch.process" title="ui.326" />
        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span aria-hidden="true" className="absolute left-[15px] top-4 hidden h-px bg-zinc-800 md:block" style={{ right: "calc(33.333% - 15px)" }} />
          {steps.map(([t, d], i) => (
            <li key={t} className="relative">
              <Reveal delay={i * 70}>
                <span className="relative flex h-8 w-8 items-center justify-center rounded-md border border-zinc-700 bg-zinc-950 font-mono text-xs text-zinc-100">{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-zinc-100">{copy(t)}</h3>
                <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-400">{copy(d)}</p>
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
    { title: "ds.l.footer.project", links: [{ href: "#behind-the-project", label: "landing.behind" }, { href: "https://github.com/sfsa8042-art/apex-racing", label: "ds.l.footer.source", external: true }] },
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
            <SectionHeader index={1} id="product-title" eyebrow="ds.l.ch.platform" title="ui.323" intro="ui.324" />
            <Reveal><AnalysisPreview /></Reveal>
          </div>
        </section>

        <Workspace />
        <Workflow />
        <AcademySection modules={modules} />

        <div id="download" className="scroll-mt-4"><DownloadSection /></div>

        <ProjectStory />

        <section aria-labelledby="cta-title" className="border-t border-line py-20 sm:py-28">
          <div className="apex-container text-center">
            <h2 id="cta-title" className="apex-section-title mx-auto max-w-xl">{copy("ui.337")}</h2>
            <p className="apex-intro mx-auto">{copy("Bring your telemetry file. Get a breakdown and choose what to practise next.")}</p>
            <Link href="/telemetry" className={buttonVariants({ size: "lg", className: "mt-8" })}>{copy("Analyse my lap")}<ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
