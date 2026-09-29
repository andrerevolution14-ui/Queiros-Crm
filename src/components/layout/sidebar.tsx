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
          "w-64 flex flex-col h-screen select-none shrink-0 z-50 bg-white border-r border-[#e4e4e7]",
          "fixed top-0 bottom-0 left-0 lg:sticky",
          "transition-transform duration-300 ease-in-out shadow-xl lg:shadow-none",
          isOpenMobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Area with Prominent Centenario Logo */}
        <div className="h-24 px-5 flex items-center justify-between border-b border-[#e4e4e7] bg-white">
          <Link href="/" onClick={onCloseMobile} className="flex-1 flex items-center justify-center overflow-hidden">
            <CentenarioLogo size="xl" />
          </Link>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg lg:hidden text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#09090b]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Search & New Task Buttons */}
        <div className="p-4 space-y-2 border-b border-[#e4e4e7]">
          {onOpenCommandBar && (
            <button
              onClick={() => { onCloseMobile(); onOpenCommandBar(); }}
              className="w-full h-9 px-3 rounded-xl bg-[#f4f4f5] border border-[#e4e4e7] hover:border-black text-xs font-semibold text-[#52525b] hover:text-[#09090b] flex items-center justify-between transition-colors shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-[#d97706]" />
                <span>Pesquisa Global...</span>
              </div>
              <span className="text-[10px] font-bold text-[#71717a] bg-white px-1.5 py-0.5 rounded border border-[#e4e4e7]">
                ⌘K
              </span>
            </button>
          )}

          {onOpenNewTaskModal && (
            <button
              onClick={() => { onCloseMobile(); onOpenNewTaskModal(); }}
              className="w-full h-10 px-3 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-98 border border-black"
            >
              <Plus className="w-4 h-4 text-[#f59e0b]" />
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
                    ? "bg-amber-50 text-[#d97706] font-bold border border-amber-200 shadow-2xs"
                    : "text-[#52525b] hover:text-[#09090b] hover:bg-[#f4f4f5]"
                )}
              >
                <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[#d97706]" : "text-[#71717a]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Businesses List */}
        <div className="px-3 py-2 flex-1 overflow-y-auto border-t border-[#e4e4e7]">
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
                      ? "bg-amber-50 text-[#d97706] font-bold border border-amber-200"
                      : "text-[#52525b] hover:text-[#09090b] hover:bg-[#f4f4f5] font-medium"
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
        <div className="p-3.5 border-t border-[#e4e4e7] bg-white">
          <div className="flex items-center justify-between px-1.5 text-xs text-[#71717a]">
            <div className="flex items-center gap-1.5 font-medium">
              <Database className="w-3.5 h-3.5 text-[#d97706]" />
              <span>Base de Dados</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={cn("w-2 h-2 rounded-full", isDatabaseLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500")} />
              <span className="font-bold text-[11px] text-[#52525b]">
                {isDatabaseLive ? "Neon Cloud" : "Local"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
