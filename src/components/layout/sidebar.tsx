"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCRM, ActiveTab } from "./crm-shell";
import {
  LayoutDashboard, CheckSquare, Calendar, FileText, GraduationCap,
  Sun, Moon, Menu,
  Database, X, Target, TrendingUp, Globe, Sparkles, Clock, FolderLock, LogOut, type LucideIcon,
} from "lucide-react";
import { Business } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CentenarioLogo } from "../brand/centenario-logo";
import { BusinessMark } from "../brand/business-logo";
import { getBusinessBrand } from "@/lib/business-brands";

interface SidebarProps {
  businesses: Business[];
  isDatabaseLive: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenNewTaskModal?: () => void;
  onOpenCommandBar?: () => void;
}

const navItems: { label: string; tab: ActiveTab; href: string; icon: LucideIcon }[] = [
  { label: "Dashboard", tab: "dashboard", href: "/", icon: LayoutDashboard },
  { label: "Tarefas", tab: "tasks", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", tab: "calendar", href: "/calendar", icon: Calendar },
  { label: "Websites & Portais", tab: "websites", href: "/websites", icon: Globe },
  { label: "Objetivos Trimestrais", tab: "goals", href: "/goals", icon: Target },
  { label: "Lucro & Deals", tab: "finances", href: "/finances", icon: TrendingUp },
  { label: "Lucros Vindouros", tab: "vindouros", href: "/vindouros", icon: Sparkles },
  { label: "Notas & Guiões", tab: "notes", href: "/notes", icon: FileText },
  { label: "Estudar", tab: "estudar", href: "/estudar", icon: GraduationCap },
  { label: "Documentos", tab: "documents", href: "/documents", icon: FolderLock },
];

const glass = "glass-nav";

function LiveDate() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const weekday = now ? now.toLocaleDateString("pt-PT", { weekday: "long" }) : "";
  const date = now ? now.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" }) : "";
  const time = now ? now.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "--:--:--";

  return (
    <div className={cn("flex items-center gap-3 h-11 pl-3 pr-4 rounded-2xl", glass)} suppressHydrationWarning>
      <span className="w-7 h-7 rounded-lg glass-nav-active flex items-center justify-center">
        <Clock className="w-3.5 h-3.5 text-white" />
      </span>
      <div className="leading-tight text-right sm:text-left" suppressHydrationWarning>
        <div className="hidden sm:block text-[11px] font-bold capitalize text-slate-800 dark:text-slate-100" suppressHydrationWarning>
          {weekday}, {date}
        </div>
        <div className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums" suppressHydrationWarning>
          {time}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  businesses,
  isDatabaseLive,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeTab, previewTab, selectedBizId, theme, toggleTheme, openMobileMenu } = useCRM();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.replace("/login");
    router.refresh();
  };

  const isBizActive = (biz: Business) =>
    (activeTab === "business" && selectedBizId === biz.id) || pathname === `/businesses/${biz.id}`;

  return (
    <>
      {/* ───────── Top bar: logo · pílula de navegação central · ações ───────── */}
      <header className="relative z-30 px-3 sm:px-5 pt-3 sm:pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={openMobileMenu}
              aria-label="Abrir menu"
              className={cn("lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer touch-manipulation", glass)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              href="/"
              onClick={() => previewTab("dashboard")}
              className={cn("hidden sm:flex items-center rounded-2xl px-4 h-11 overflow-hidden cursor-pointer", glass)}
              title="Centenario — Private Equity & Real Estate"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brands/centenario-pe-dark.png" alt="Centenario" className="brand-logo h-6 w-auto dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brands/centenario-pe-light.png" alt="" aria-hidden className="brand-logo h-6 w-auto hidden dark:block" />
            </Link>
          </div>

          {/* Pílula central */}
          <nav
            aria-label="Navegação principal"
            className={cn("hidden lg:flex items-center gap-1 p-1.5 rounded-2xl", glass)}
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.tab || pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.tab}
                  href={item.href}
                  onClick={() => previewTab(item.tab)}
                  title={item.label}
                  className={cn(
                    "flex items-center gap-2 h-9 px-3 rounded-xl text-[12.5px] transition-all cursor-pointer touch-manipulation",
                    isActive
                      ? "glass-nav-active font-bold"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 font-medium"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-white" : "text-slate-500 dark:text-slate-400")} />
                  <span className={cn(isActive ? "inline" : "hidden 2xl:inline")}>
                    {item.label.split(" ")[0]}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Data e hora em tempo real */}
          <div className="flex items-center shrink-0">
            <LiveDate />
          </div>
        </div>
      </header>

      {/* ───────── Rail vertical flutuante (Frentes de Negócio + utilitários) ───────── */}
      <aside
        aria-label="Frentes de Negócio"
        className={cn(
          "hidden lg:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-2 p-2 rounded-2xl max-h-[82vh]",
          glass
        )}
      >
        <div className="flex flex-col items-center gap-2">
          {businesses.map((biz) => {
            const active = isBizActive(biz);
            const shortName = biz.name.split("—")[0].split("(")[0].trim();
            return (
              <Link
                key={biz.id}
                href={`/businesses/${biz.id}`}
                onClick={() => previewTab("business", biz.id)}
                aria-label={shortName}
                className="group relative cursor-pointer touch-manipulation"
              >
                <span
                  className={cn(
                    "relative w-10 h-10 rounded-xl flex items-center justify-center text-[13px] font-bold text-white transition-all group-hover:-translate-y-px",
                    active ? "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-slate-800 ring-slate-400" : "opacity-85 group-hover:opacity-100"
                  )}
                  style={{
                    backgroundColor: biz.color_code,
                    ...(active ? { boxShadow: `0 0 0 2px ${biz.color_code}` } : {}),
                  }}
                >
                  {getBusinessBrand(biz.id) ? (
                    <span className="brand-tile absolute inset-0 rounded-xl flex items-center justify-center">
                      <BusinessMark bizId={biz.id} />
                    </span>
                  ) : (
                    shortName.charAt(0).toUpperCase()
                  )}
                </span>
                <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-lg bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shadow-lg">
                  {shortName}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="w-6 h-px bg-slate-300 dark:bg-slate-600 my-1" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Ativar Modo Claro" : "Ativar Modo Noite"}
          className="group relative w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-lg bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 opacity-0 group-hover:opacity-100 transition-all shadow-lg">
            {theme === "dark" ? "Modo Claro" : "Modo Noite"}
          </span>
        </button>

        <div
          className="group relative w-10 h-10 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400"
          aria-label={isDatabaseLive ? "Base de Dados: Neon Cloud" : "Base de Dados: Local"}
        >
          <Database className="w-4 h-4" />
          <span className={cn("absolute top-2 right-2 w-2 h-2 rounded-full", isDatabaseLive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
          <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-lg bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 opacity-0 group-hover:opacity-100 transition-all shadow-lg">
            Base de Dados · {isDatabaseLive ? "Neon Cloud" : "Local"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Terminar sessão"
          className="group relative w-10 h-10 rounded-xl flex items-center justify-center text-rose-500 dark:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 whitespace-nowrap rounded-lg bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 opacity-0 group-hover:opacity-100 transition-all shadow-lg">
            Terminar Sessão
          </span>
        </button>
      </aside>

      {/* ───────── Drawer mobile (menu completo) ───────── */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          role="button"
          tabIndex={0}
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/40 backdrop-blur-xs transition-opacity cursor-pointer touch-manipulation"
        />
      )}
      {isOpenMobile && (
        <aside className="fixed top-0 bottom-0 left-0 z-50 flex lg:hidden w-72 flex-col bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-xl border-r border-white/60 shadow-2xl animate-in slide-in-from-left duration-200">
          <div className="h-20 px-5 flex items-center justify-between border-b border-slate-200/80">
            <Link
              href="/"
              onClick={() => { onCloseMobile(); previewTab("dashboard"); }}
              className="flex-1 flex items-center overflow-hidden cursor-pointer touch-manipulation"
            >
              <CentenarioLogo size="lg" />
            </Link>
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-[#f1f5f9] hover:text-[#1f4e8c] cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            <div className="px-3 pb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">Menu Principal</div>
            {navItems.map((item) => {
              const isActive = activeTab === item.tab || pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.tab}
                  href={item.href}
                  onClick={() => { onCloseMobile(); previewTab(item.tab); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] transition-all text-left cursor-pointer touch-manipulation",
                    isActive ? "bg-slate-900 text-white font-extrabold shadow-sm" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                  )}
                >
                  <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-teal-400" : "text-slate-400")} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="px-3 py-2 flex-1 overflow-y-auto border-t border-slate-200/80">
            <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-slate-400">Frentes de Negócio</div>
            <div className="space-y-0.5">
              {businesses.map((biz) => {
                const isActive = isBizActive(biz);
                return (
                  <Link
                    key={biz.id}
                    href={`/businesses/${biz.id}`}
                    onClick={() => { onCloseMobile(); previewTab("business", biz.id); }}
                    style={{
                      borderLeftColor: isActive ? biz.color_code : "transparent",
                      borderLeftWidth: "3px",
                      backgroundColor: isActive ? `${biz.color_code}15` : undefined,
                    }}
                    className={cn(
                      "w-full flex items-center px-3 py-2 rounded-xl text-[13px] transition-all text-left cursor-pointer touch-manipulation",
                      isActive ? "text-slate-900 font-extrabold shadow-2xs" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium"
                    )}
                    title={biz.name}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: biz.color_code }} />
                      <span className="truncate">{biz.name.split("—")[0].trim()}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="p-3 border-t border-slate-200/80 bg-slate-50/50 space-y-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-all cursor-pointer shadow-2xs active:scale-[0.98]"
            >
              <div className="flex items-center gap-2">
                {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-500" />}
                <span>{theme === "dark" ? "Modo Claro" : "Modo Noite"}</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                {theme === "dark" ? "ON" : "OFF"}
              </span>
            </button>
            <div className="flex items-center justify-between px-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-medium">
                <Database className="w-3.5 h-3.5 text-slate-400" />
                <span>Base de Dados</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn("w-2 h-2 rounded-full", isDatabaseLive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
                <span className="font-extrabold text-[11px] text-slate-900">{isDatabaseLive ? "Neon Cloud" : "Local"}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Terminar Sessão</span>
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
