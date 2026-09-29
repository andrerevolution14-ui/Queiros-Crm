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
          "w-64 flex flex-col h-screen select-none shrink-0 z-50 bg-[#0c0c0e] border-r border-[#222226]",
          "fixed top-0 bottom-0 left-0 lg:sticky",
          "transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none",
          isOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Area with Prominent Centenario Logo */}
        <div className="h-24 px-5 flex items-center justify-between border-b border-[#222226] bg-[#09090b]">
          <Link href="/" onClick={onCloseMobile} className="flex-1 flex items-center justify-center overflow-hidden">
            <CentenarioLogo size="xl" />
          </Link>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg lg:hidden text-[#71717a] hover:bg-[#1a1a20] hover:text-[#f4f4f6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Search & New Task Buttons */}
        <div className="p-4 space-y-2 border-b border-[#222226]">
          {onOpenCommandBar && (
            <button
              onClick={() => { onCloseMobile(); onOpenCommandBar(); }}
              className="w-full h-9 px-3 rounded-xl bg-[#141418] border border-[#27272a] hover:border-[#f59e0b]/50 text-xs font-semibold text-[#a1a1aa] hover:text-[#f4f4f6] flex items-center justify-between transition-colors shadow-xs"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Pesquisa Global...</span>
              </div>
              <span className="text-[10px] font-bold text-[#71717a] bg-[#1a1a20] px-1.5 py-0.5 rounded border border-[#27272a]">
                ⌘K
              </span>
            </button>
          )}

          {onOpenNewTaskModal && (
            <button
              onClick={() => { onCloseMobile(); onOpenNewTaskModal(); }}
              className="w-full h-10 px-3 rounded-xl bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#b45309] hover:to-[#d97706] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Tarefa</span>
            </button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1">
          <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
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
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all",
                  isActive
                    ? "bg-[#1e1b13] text-[#f59e0b] border border-[#784805] shadow-xs"
                    : "text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#16161a]"
                )}
              >
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#f59e0b]" : "text-[#71717a]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Businesses List */}
        <div className="px-3 py-2 flex-1 overflow-y-auto border-t border-[#222226]">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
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
                    "flex items-center px-3.5 py-2 rounded-xl text-[13px] transition-all",
                    isActive
                      ? "bg-[#1e1b13] text-[#f59e0b] font-bold border border-[#784805]"
                      : "text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#16161a] font-medium"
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
        <div className="p-3.5 border-t border-[#222226] bg-[#09090b]">
          <div className="flex items-center justify-between px-1.5 text-xs text-[#71717a]">
            <div className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>Base de Dados</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", isDatabaseLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
              <span className="font-bold text-[11px] text-[#a1a1aa]">
                {isDatabaseLive ? "Neon Cloud" : "Local"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
