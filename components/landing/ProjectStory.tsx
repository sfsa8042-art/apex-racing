"use client";

import { ArrowUpRight, Code2 } from "lucide-react";
import { useCopy } from "@/context/LanguageContext";
import { Reveal } from "@/components/landing/Reveal";
import { Chapter } from "@/components/landing/Chapter";

/** Project background, methodology and open-source implementation. No external validation is claimed. */
export function ProjectStory() {
  const copy = useCopy();
  return (
    <section id="behind-the-project" aria-labelledby="project-title" className="border-t border-line py-20 sm:py-28">
      <div className="apex-container">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div>
            <Chapter index={6} label="ds.l.ch.project" />
            <h2 id="project-title" className="apex-section-title max-w-xl">{copy("landing.engineering")}</h2>
            <p className="apex-intro">{copy("landing.problem")}</p>
          </div>
          <figure className="self-end border-l border-zinc-700 pl-6">
            <figcaption className="text-base font-semibold text-zinc-100">Artemiy Fomkin</figcaption>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">{copy("landing.author")}</p>
            <p className="mt-4 text-sm leading-relaxed text-zinc-400">{copy("landing.research")}</p>
          </figure>
        </div>
        <ol className="mt-14 grid gap-px overflow-hidden rounded-xl border border-line bg-zinc-800/80 md:grid-cols-3">
          {[["landing.distance","landing.distanceBody"],["landing.rules","landing.rulesBody"],["landing.evidence","landing.evidenceBody"]].map(([title, body], i) => (
            <li key={title} className="bg-zinc-950 p-6">
              <Reveal delay={i * 60}>
                <span className="font-mono text-xs text-zinc-500">0{i + 1}</span>
                <h3 className="mt-3 text-base font-semibold text-zinc-100">{copy(title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{copy(body)}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <a href="https://github.com/sfsa8042-art/apex-racing" target="_blank" rel="noopener noreferrer"
          className="mt-8 inline-flex h-11 items-center gap-2.5 rounded-lg border border-zinc-700 px-4 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-900 hover:text-zinc-50">
          <Code2 size={16} aria-hidden="true" />{copy("landing.source")}<ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
