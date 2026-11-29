"use client";
import { useCopy } from "../../shared/i18n/react";

import { useLang } from "@/context/LanguageContext";
import { loadProfile, getInitials, avatarColor } from "@/lib/profile/store";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, GraduationCap, Activity, MapPin, Car, Layers, User, Download, Menu, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon };

export function Sidebar() {
  const copy = useCopy();
  const pathname = usePathname();
  const { t, lang } = useLang();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => { setMobileOpen(false); }, [pathname]);
  const [profile, setProfile] = useState<{ name: string } | null>(null);
  useEffect(() => { setProfile(loadProfile()); }, []);

  const GROUPS: { label: string; items: NavItem[] }[] = [
    { label: "ds.nav.analyse", items: [
      { href: "/telemetry", label: t.nav.telemetry, icon: Activity },
      { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
      { href: "/sessions",  label: t.nav.sessions,  icon: Layers },
    ]},
    { label: "ds.nav.learn", items: [
      { href: "/academy", label: t.nav.academy, icon: GraduationCap },
      { href: "/profile", label: t.nav.profile, icon: User },
    ]},
    { label: "ds.nav.reference", items: [
      { href: "/tracks", label: t.nav.tracks, icon: MapPin },
      { href: "/cars",   label: t.nav.cars,   icon: Car },
    ]},
  ];
  const DOWNLOAD: NavItem = { href: "/download", label: t.nav.download ?? "Download Desktop", icon: Download };
  const ALL = [...GROUPS.flatMap(g => g.items), DOWNLOAD];
  const isActive = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  const NavLink = ({ item, mobile = false }: { item: NavItem; mobile?: boolean }) => {
    const active = isActive(item.href);
    const Icon = item.icon;
    return (
      <Link href={item.href} aria-current={active ? "page" : undefined}
        onClick={mobile ? () => setMobileOpen(false) : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 text-sm transition-colors",
          mobile ? "min-h-12" : "h-9",
          active ? "bg-zinc-800/80 font-medium text-zinc-50" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100",
        )}>
        {active && !mobile && <span aria-hidden="true" className="absolute -left-3 top-2 bottom-2 w-0.5 rounded-r bg-lime-400" />}
        <Icon size={16} aria-hidden="true" className={cn("shrink-0 transition-colors", active ? "text-lime-400" : "text-zinc-500 group-hover:text-zinc-300")} />
        <span className="flex-1 truncate">{copy(item.label)}</span>
      </Link>
    );
  };

  const current = ALL.find(item => isActive(item.href));

  return (
    <>
    <div className="relative z-30 shrink-0 border-b border-line bg-zinc-950 md:hidden" onKeyDown={event => { if (event.key === "Escape") setMobileOpen(false); }}>
      <button type="button" aria-expanded={mobileOpen} aria-controls="mobile-app-navigation" onClick={() => setMobileOpen(v => !v)}
        className="flex min-h-12 w-full items-center justify-between px-4 text-sm font-medium text-zinc-100">
        <span>{copy(current?.label ?? (lang === "ru" ? "Навигация" : "Navigation"))}</span>
        <span className="flex items-center gap-2 text-zinc-400">{lang === "ru" ? "Меню" : "Menu"}{mobileOpen ? <X size={18} aria-hidden="true"/> : <Menu size={18} aria-hidden="true"/>}</span>
      </button>
      {mobileOpen && <nav id="mobile-app-navigation" aria-label={lang === "ru" ? "Разделы сайта" : "Site navigation"}
        className="absolute inset-x-0 top-full max-h-[70dvh] animate-fade-in overflow-y-auto border-b border-zinc-700 bg-zinc-900 p-3 shadow-overlay">
        {GROUPS.map(group => (
          <div key={group.label} className="mb-2">
            <p className="apex-label px-3 pb-1 pt-2">{copy(group.label)}</p>
            {group.items.map(item => <NavLink key={item.href} item={item} mobile />)}
          </div>
        ))}
        <div className="border-t border-zinc-800 pt-2"><NavLink item={DOWNLOAD} mobile /></div>
      </nav>}
    </div>
    <aside className="hidden h-full w-56 shrink-0 flex-col border-r border-line bg-zinc-950 md:flex">
      <nav aria-label={copy("ds.mainNav")} className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {GROUPS.map(group => (
          <div key={group.label}>
            <p className="apex-label px-3 pb-1.5">{copy(group.label)}</p>
            <div className="space-y-0.5">{group.items.map(item => <NavLink key={item.href} item={item} />)}</div>
          </div>
        ))}
        <div className="border-t border-zinc-800/80 pt-4"><NavLink item={DOWNLOAD} /></div>
      </nav>

      <div className="border-t border-line p-3">
        <Link href="/profile" className="group flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-zinc-900">
          {profile ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-bold"
              style={{ background: `${avatarColor(profile.name)}20`, color: avatarColor(profile.name) }}>
              {getInitials(profile.name)}
            </span>
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900">
              <User size={14} className="text-zinc-500" aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-zinc-200 group-hover:text-zinc-50">
              {profile?.name ?? copy("ds.createProfile")}
            </span>
            <span className="block text-2xs text-zinc-500">{copy(profile ? "ds.profile" : "ds.optional")}</span>
          </span>
        </Link>
      </div>
    </aside>
    </>
  );
}
