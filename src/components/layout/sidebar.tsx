"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCRM, ActiveTab } from "./crm-shell";
import {
  LayoutDashboard, CheckSquare, Calendar, FileText,
  Building2, HardHat, Home, RefreshCw, Sun, Moon,
  Database, Plus, X, Search, Target, TrendingUp, Globe, Sparkles,
} from "lucide-react";
import { Business } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CentenarioLogo } from "../brand/centenario-logo";

interface SidebarProps {
  businesses: Business[];
  isDatabaseLive: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenNewTaskModal?: () => void;
  onOpenCommandBar?: () => void;
}

const navItems: { label: string; tab: ActiveTab; href: string; icon: any }[] = [
  { label: "Dashboard", tab: "dashboard", href: "/", icon: LayoutDashboard },
  { label: "Tarefas", tab: "tasks", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", tab: "calendar", href: "/calendar", icon: Calendar },
  { label: "Websites & Portais", tab: "websites", href: "/websites", icon: Globe },
  { label: "Objetivos Trimestrais", tab: "goals", href: "/goals", icon: Target },
  { label: "Lucro & Deals", tab: "finances", href: "/finances", icon: TrendingUp },
  { label: "Lucros Vindouros", tab: "vindouros", href: "/vindouros", icon: Sparkles },
  { label: "Notas & Guiões", tab: "notes", href: "/notes", icon: FileText },
];

export function Sidebar({
  businesses,
  isDatabaseLive,
  isOpenMobile,
  onCloseMobile,
  onOpenNewTaskModal,
  onOpenCommandBar,
}: SidebarProps) {
  const pathname = usePathname();
  const { activeTab, setActiveTab, openBusiness, selectedBizId, theme, toggleTheme } = useCRM();

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          role="button"
          tabIndex={0}
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/40 backdrop-blur-xs transition-opacity cursor-pointer touch-manipulation"
        />
      )}

      <aside
        className={cn(
          "w-64 flex-col h-screen shrink-0 bg-white border-r border-[#e2e8f0]",
          isOpenMobile
            ? "fixed top-0 bottom-0 left-0 z-50 flex shadow-2xl animate-in slide-in-from-left duration-200"
            : "hidden lg:flex lg:sticky lg:top-0"
        )}
      >
        {/* Brand Area with Prominent Centenario Logo */}
        <div className="h-24 px-5 flex items-center justify-between border-b border-[#e2e8f0] bg-white">
          <Link
            href="/"
            onClick={() => {
              onCloseMobile();
              setActiveTab("dashboard");
            }}
            className="flex-1 flex items-center justify-center overflow-hidden cursor-pointer touch-manipulation"
          >
            <CentenarioLogo size="xl" />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg lg:hidden text-slate-500 hover:bg-[#f1f5f9] hover:text-[#0d9488] cursor-pointer touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Search & New Task Buttons */}
        <div className="p-4 space-y-2 border-b border-slate-200/80">
          {onOpenCommandBar && (
            <button
              type="button"
              onClick={() => { onCloseMobile(); onOpenCommandBar(); }}
              className="w-full h-9.5 px-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center justify-between transition-colors shadow-2xs cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Pesquisa Global...</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200 shadow-2xs">
                ⌘K
              </span>
            </button>
          )}

          {onOpenNewTaskModal && (
            <button
              type="button"
              onClick={() => { onCloseMobile(); onOpenNewTaskModal(); }}
              className="w-full h-10 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:opacity-85 cursor-pointer touch-manipulation"
            >
              <Plus className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
              <span>Nova Tarefa</span>
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
            Menu Principal
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.tab || pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.tab}
                href={item.href}
                onClick={() => {
                  onCloseMobile();
                  setActiveTab(item.tab);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-all text-left cursor-pointer touch-manipulation",
                  isActive
                    ? "bg-slate-900 text-white font-extrabold shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                )}
              >
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-teal-400" : "text-slate-400")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Businesses List */}
        <div className="px-3 py-2 flex-1 overflow-y-auto border-t border-slate-200/80">
          <div className="px-3 py-2 text-[11px] font-black uppercase tracking-wider text-slate-400">
            Frentes de Negócio
          </div>
          <div className="space-y-0.5">
            {businesses.map((biz) => {
              const isActive = (activeTab === "business" && selectedBizId === biz.id) || pathname === `/businesses/${biz.id}`;
              return (
                <Link
                  key={biz.id}
                  href={`/businesses/${biz.id}`}
                  onClick={() => {
                    onCloseMobile();
                    openBusiness(biz.id);
                  }}
                  style={{
                    borderLeftColor: isActive ? biz.color_code : "transparent",
                    borderLeftWidth: "3px",
                    backgroundColor: isActive ? `${biz.color_code}15` : undefined,
                  }}
                  className={cn(
                    "w-full flex items-center px-3 py-2 rounded-xl text-[13px] transition-all text-left cursor-pointer touch-manipulation",
                    isActive
                      ? "text-slate-900 dark:text-white font-extrabold shadow-2xs"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                  )}
                  title={biz.name}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: biz.color_code }}
                    />
                    <span className="truncate">{biz.name.split("—")[0].trim()}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer with Theme Switch & Database Status */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs active:scale-[0.98]"
            title={theme === "dark" ? "Ativar Modo Claro" : "Ativar Modo Noite"}
          >
            <div className="flex items-center gap-2">
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              )}
              <span>{theme === "dark" ? "Modo Claro" : "Modo Noite"}</span>
            </div>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
              {theme === "dark" ? "ON" : "OFF"}
            </span>
          </button>

          <div className="flex items-center justify-between px-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-slate-400" />
              <span>Base de Dados</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", isDatabaseLive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
              <span className="font-extrabold text-[11px] text-slate-900 dark:text-white">
                {isDatabaseLive ? "Neon Cloud" : "Local"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
