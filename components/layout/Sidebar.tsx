"use client";
import { useCopy } from "../../shared/i18n/react";

import { useLang } from "@/context/LanguageContext";
import { loadProfile, getInitials, avatarColor } from "@/lib/profile/store";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, GraduationCap, Activity, MapPin, Car, Layers, User, Download, Menu, X, PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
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
  // Desktop rail: collapsing gives the analysis workspace ~170 px more width. Per-viewer preference.
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem("apex_sidebar_collapsed") === "1"); } catch {} }, []);
  const toggleCollapsed = () => setCollapsed(v => { try { localStorage.setItem("apex_sidebar_collapsed", v ? "0" : "1"); } catch {} return !v; });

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
    const rail = collapsed && !mobile;
    return (
      <Link href={item.href} aria-current={active ? "page" : undefined}
        aria-label={rail ? copy(item.label) : undefined} data-tip={rail ? copy(item.label) : undefined} data-tip-side={rail ? "right" : undefined}
        onClick={mobile ? () => setMobileOpen(false) : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg text-sm transition-colors",
          rail ? "h-9 justify-center px-0" : "px-3",
          mobile ? "min-h-12" : "h-9",
          active ? "bg-zinc-800/80 font-medium text-zinc-50" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100",
        )}>
        {active && !mobile && <span aria-hidden="true" className="absolute -left-3 top-2 bottom-2 w-0.5 rounded-r bg-lime-400" />}
        <Icon size={16} aria-hidden="true" className={cn("shrink-0 transition-colors", active ? "text-lime-400" : "text-zinc-500 group-hover:text-zinc-300")} />
        {!rail && <span className="flex-1 truncate">{copy(item.label)}</span>}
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
    <aside data-collapsed={collapsed || undefined} className={cn("hidden h-full shrink-0 flex-col border-r border-line bg-zinc-950 transition-[width] duration-200 ease-out md:flex", collapsed ? "w-14" : "w-56")}>
      <nav aria-label={copy("ds.mainNav")} className={cn("flex-1 space-y-5 py-4", collapsed ? "overflow-visible px-2" : "overflow-y-auto px-3")}>
        {GROUPS.map(group => (
          <div key={group.label}>
            {collapsed
              ? <span aria-hidden="true" className="mx-auto mb-2 block h-px w-5 bg-zinc-800" />
              : <p className="apex-label px-3 pb-1.5">{copy(group.label)}</p>}
            <div className="space-y-0.5">{group.items.map(item => <NavLink key={item.href} item={item} />)}</div>
          </div>
        ))}
        <div className="border-t border-zinc-800/80 pt-4"><NavLink item={DOWNLOAD} /></div>
      </nav>

      <div className={cn("border-t border-line", collapsed ? "flex flex-col items-center gap-1 p-2" : "flex items-center gap-1 p-3")}>
        <Link href="/profile" aria-label={collapsed ? (profile?.name ?? copy("ds.createProfile")) : undefined}
          className={cn("group flex min-w-0 items-center gap-2.5 rounded-lg py-2 transition-colors hover:bg-zinc-900", collapsed ? "px-1" : "flex-1 px-2")}>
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
          {!collapsed && <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-zinc-200 group-hover:text-zinc-50">
              {profile?.name ?? copy("ds.createProfile")}
            </span>
            <span className="block text-2xs text-zinc-500">{copy(profile ? "ds.profile" : "ds.optional")}</span>
          </span>}
        </Link>
        <button type="button" onClick={toggleCollapsed} aria-pressed={collapsed}
          aria-label={copy(collapsed ? "ds.nav.expand" : "ds.nav.collapse")} data-tip={copy(collapsed ? "ds.nav.expand" : "ds.nav.collapse")} data-tip-side="right"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-100">
          {collapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
        </button>
      </div>
    </aside>
    </>
  );
}
