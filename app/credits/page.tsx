"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useCopy, useLang, LanguageSwitch } from "@/context/LanguageContext";
import { Brand } from "@/components/ui/Brand";
import { buttonVariants } from "@/components/ui/Button";
import { heroPhoto } from "@/lib/catalog/heroPhoto";
import { carPhotos } from "@/lib/catalog/carPhotos";
import { trackPhotos } from "@/lib/catalog/trackPhotos";
import { mockTracks } from "@/lib/mockData";

type Row = { key: string; img: string; subject: string; author: string; source: string; license: string; licenseUrl: string; changes: string };

/**
 * Photo credits. Every licensed photograph used in the product, with photographer, source,
 * licence and the changes made (CC BY / BY-SA require indicating modifications).
 * Data comes from lib/catalog/* — the same records the product renders — and mirrors public/images/*\/CREDITS.md.
 */
export default function CreditsPage() {
  const copy = useCopy();
  const { lang } = useLang();
  const catalogChange = copy("ds.cr.changeCatalog");
  const groups: { title: string; rows: Row[] }[] = [
    { title: "ds.cr.landing", rows: [{
      key: "hero", img: `/images/hero/${heroPhoto.file}-1920.webp`, subject: heroPhoto.title, author: heroPhoto.author,
      source: heroPhoto.source, license: heroPhoto.license, licenseUrl: heroPhoto.licenseUrl, changes: copy("ds.cr.changeHero"),
    }] },
    { title: "Cars", rows: Object.entries(carPhotos).map(([id, p]) => ({
      key: id, img: `/images/cars/${p.file}-640.webp`, subject: `${p.alt.en.replace(/ (racing|cornering|on track).*$/, "")} · ${p.caption}`,
      author: p.author, source: p.source, license: p.license, licenseUrl: p.licenseUrl, changes: catalogChange,
    })) },
    { title: "Tracks", rows: Object.entries(trackPhotos).flatMap(([trackId, photos]) => photos.map(p => ({
      key: p.file, img: `/images/tracks/${p.file}-640.webp`,
      subject: `${mockTracks.find(t => t.id === trackId)?.name ?? trackId} · ${p.caption[lang]}`,
      author: p.author, source: p.source, license: p.license, licenseUrl: p.licenseUrl, changes: catalogChange,
    }))) },
  ];
  const total = groups.reduce((n, g) => n + g.rows.length, 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-line bg-zinc-950/90 backdrop-blur-md">
        <div className="apex-container flex h-14 items-center gap-4">
          <a href="#main-content" className="skip-link">{copy("ds.skip")}</a>
          <Link href="/" aria-label="APEX" className="rounded-md"><Brand size={26} /></Link>
          <div className="flex-1" />
          <LanguageSwitch compact />
          <Link href="/telemetry" className={buttonVariants({ variant: "outline", size: "sm", className: "hidden sm:inline-flex" })}>{copy("Analyse a lap")}</Link>
        </div>
      </header>
      <main id="main-content" className="apex-container py-12 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div>
            <p className="apex-eyebrow">{copy("ds.cr.kicker")}</p>
            <h1 className="apex-display !text-[clamp(36px,4.4vw,56px)]">{copy("ds.cr.title")}</h1>
          </div>
          <div className="space-y-3 text-[15px] leading-relaxed text-zinc-300 lg:pt-8">
            <p>{copy("ds.cr.intro").replace("{0}", String(total))}</p>
            <p className="text-zinc-400">{copy("ds.cr.sharealike")}</p>
          </div>
        </div>

        {groups.map(g => (
          <section key={g.title} aria-labelledby={`cr-${g.title}`} className="mt-14">
            <h2 id={`cr-${g.title}`} className="flex items-baseline gap-3 border-b border-line pb-3">
              <span className="text-lg font-semibold tracking-tight">{copy(g.title)}</span>
              <span className="font-mono text-xs text-zinc-500">{g.rows.length}</span>
            </h2>
            <ul className="divide-y divide-zinc-800/80">
              {g.rows.map(r => (
                <li key={r.key} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-4 sm:grid-cols-[128px_minmax(0,1.3fr)_minmax(0,1fr)] sm:gap-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.img} alt="" width={128} height={72} loading="lazy" className="aspect-video w-full rounded object-cover" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-100">{r.subject}</p>
                    <p className="mt-1 text-sm text-zinc-400">
                      {copy("ds.cr.by")} <a href={r.source} target="_blank" rel="noopener noreferrer" className="text-zinc-200 underline decoration-zinc-600 underline-offset-2 hover:decoration-zinc-300">{r.author}</a>
                      {" · "}<a href={r.source} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 hover:text-zinc-200">Wikimedia Commons<ArrowUpRight size={12} aria-hidden="true" /></a>
                    </p>
                  </div>
                  <div className="col-start-2 min-w-0 text-sm sm:col-start-3">
                    <a href={r.licenseUrl} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-zinc-200 underline decoration-zinc-600 underline-offset-2 hover:decoration-zinc-300">{r.license}</a>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-500">{r.changes}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}
