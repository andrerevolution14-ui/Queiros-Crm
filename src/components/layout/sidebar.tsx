"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, CheckSquare, Calendar, FileText,
  Building2, HardHat, Home, RefreshCw, Sun,
  Database, Plus, X, Search,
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

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Tarefas", href: "/tasks", icon: CheckSquare },
  { label: "Calendário", href: "/calendar", icon: Calendar },
  { label: "Notas & Guiões", href: "/notes", icon: FileText },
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

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 lg:hidden bg-black/40 backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={cn(
          "w-64 flex flex-col h-screen select-none shrink-0 z-50 bg-white border-r border-[#e2e8f0]",
          "fixed top-0 bottom-0 left-0 lg:sticky",
          "transition-transform duration-300 ease-in-out shadow-xl lg:shadow-none",
          isOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Area with Prominent Centenario Logo */}
        <div className="h-24 px-5 flex items-center justify-between border-b border-[#e2e8f0] bg-white">
          <Link href="/" onClick={onCloseMobile} className="flex-1 flex items-center justify-center overflow-hidden">
            <CentenarioLogo size="xl" />
          </Link>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg lg:hidden text-slate-500 hover:bg-[#f1f5f9] hover:text-[#786b5e]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Search & New Task Buttons */}
        <div className="p-4 space-y-2 border-b border-[#e2e8f0]">
          {onOpenCommandBar && (
            <button
              onClick={() => { onCloseMobile(); onOpenCommandBar(); }}
              className="w-full h-9 px-3 rounded-lg bg-[#f8fafc] border border-[#cbd5e1] hover:border-[#786b5e] text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center justify-between transition-colors shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[#786b5e]" />
                <span>Pesquisa Global...</span>
              </div>
              <span className="text-[10px] font-bold text-[#786b5e] bg-white px-1.5 py-0.5 rounded border border-[#cbd5e1]">
                ⌘K
              </span>
            </button>
          )}

          {onOpenNewTaskModal && (
            <button
              onClick={() => { onCloseMobile(); onOpenNewTaskModal(); }}
              className="w-full h-10 px-3 rounded-lg bg-[#786b5e] hover:bg-[#5f5449] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-xs active:scale-98 border border-[#786b5e]"
            >
              <Plus className="w-4 h-4 text-white stroke-[3]" />
              <span>Nova Tarefa</span>
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Menu Principal
          </div>
          {navItems.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-semibold transition-all",
                  isActive
                    ? "bg-[#f5f3ef] text-[#786b5e] font-bold border border-[#ded7ce] shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-[#f1f5f9]"
                )}
              >
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#786b5e]" : "text-slate-400")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Businesses List */}
        <div className="px-3 py-2 flex-1 overflow-y-auto border-t border-[#e2e8f0]">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Negócios
          </div>
          <div className="space-y-0.5">
            {businesses.map((biz) => {
              const isActive = pathname === `/businesses/${biz.id}`;
              return (
                <Link
                  key={biz.id}
                  href={`/businesses/${biz.id}`}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center px-3.5 py-2 rounded-lg text-[13px] transition-all",
                    isActive
                      ? "bg-[#f5f3ef] text-[#786b5e] font-bold border border-[#ded7ce]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-[#f1f5f9] font-medium"
                  )}
                  title={biz.name}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: biz.color_code }}
                    />
                    <span className="truncate">{biz.name}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Footer with Database Status */}
        <div className="p-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
          <div className="flex items-center justify-between px-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-[#786b5e]" />
              <span>Base de Dados</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", isDatabaseLive ? "bg-[#786b5e] animate-pulse" : "bg-slate-400")} />
              <span className="font-bold text-[11px] text-slate-900">
                {isDatabaseLive ? "Neon Cloud" : "Local"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
