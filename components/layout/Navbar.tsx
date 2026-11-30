"use client";
import { useCopy } from "../../shared/i18n/react";

import Link from "next/link";
import { DownloadButtonNavbar } from "@/components/ui/DownloadButton";
import { User } from "lucide-react";
import { useState, useEffect } from "react";
import { loadProfile, getInitials, avatarColor } from "@/lib/profile/store";
import { useTelemetry } from "@/context/TelemetryContext";
import { LanguageSwitch } from "@/context/LanguageContext";
import { Brand } from "@/components/ui/Brand";

export function Navbar() {
  const copy = useCopy();
  const { uploadState } = useTelemetry();
  const [profile, setProfile] = useState<{ name: string } | null>(null);
  useEffect(() => { setProfile(loadProfile()); }, []);
  const hasLap = uploadState.status === "done";

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-zinc-950/90 px-4 backdrop-blur-md">
      <a href="#main-content" className="skip-link">{copy("ds.skip")}</a>
      <Link href="/" className="mr-2 rounded-md" aria-label="APEX">
        <Brand size={26} />
      </Link>

      <div className="hidden min-w-0 items-center gap-2 sm:flex" aria-live="polite">
        <span aria-hidden="true" className={hasLap ? "h-1.5 w-1.5 shrink-0 rounded-full bg-lime-400" : "h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-600"} />
        {hasLap ? (
          <span className="truncate font-mono text-xs text-zinc-300" title={uploadState.filename ?? undefined}>
            <span className="sr-only">{copy("ds.lapLoaded")}: </span>{uploadState.filename}
          </span>
        ) : (
          <span className="font-mono text-xs text-zinc-500">{copy("ui.541")}</span>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        <LanguageSwitch compact />
        <div className="hidden sm:block"><DownloadButtonNavbar /></div>
        <div className="mx-1 hidden h-5 w-px bg-zinc-800 sm:block" aria-hidden="true" />
        <Link href="/profile" aria-label={copy("ds.openProfile")} data-tip={copy("ds.openProfile")} data-tip-side="left"
          className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-zinc-800">
          {profile ? (
            <span className="flex h-7 w-7 items-center justify-center rounded-md text-2xs font-bold"
              style={{ background: `${avatarColor(profile.name)}22`, color: avatarColor(profile.name) }}>
              {getInitials(profile.name)}
            </span>
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900">
              <User size={14} className="text-zinc-400" aria-hidden="true" />
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
