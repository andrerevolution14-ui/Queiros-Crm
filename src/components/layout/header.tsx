"use client";

import { useState, useEffect } from "react";
import { Plus, CalendarPlus, FileEdit, Menu, Search, Command, Calendar, Sun, Moon, Eye, EyeOff } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";

import { useCRM } from "./crm-shell";

interface HeaderProps {
  title: string;
  subtitle?: string;
  onOpenMobileMenu?: () => void;
  onNewTaskClick?: () => void;
  onNewEventClick?: () => void;
  onNewNoteClick?: () => void;
  onOpenSearch?: () => void;
}

export function Header({
  title,
  subtitle,
  onOpenMobileMenu,
  onNewTaskClick,
  onNewEventClick,
  onNewNoteClick,
  onOpenSearch,
}: HeaderProps) {
  const { currentDateStr, theme, toggleTheme, privacyMode, togglePrivacyMode } = useCRM();

  return (
    <header className="h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#e2e8f0]">
      {/* Left: Mobile Menu + Page Title + Mobile Date */}
      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="p-1.5 sm:p-2 rounded-lg lg:hidden text-slate-500 hover:bg-[#f1f5f9] hover:text-[#0d9488] transition-colors cursor-pointer touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-[14px] sm:text-[17px] font-extrabold text-[#0f172a] tracking-tight truncate leading-tight">
            {title}
          </h1>
          <p
            suppressHydrationWarning
            className="text-[11px] font-bold text-teal-700 capitalize flex items-center gap-1 leading-none mt-0.5 sm:hidden"
          >
            <Calendar className="w-3 h-3 text-teal-600 inline shrink-0" />
            <span suppressHydrationWarning>{currentDateStr}</span>
          </p>
          {subtitle && (
            <p className="text-[11.5px] text-slate-500 hidden sm:block truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Center: Global Search Bar (Cmd+K / Ctrl+K) */}
      {onOpenSearch && (
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden md:flex items-center gap-2.5 h-9 px-3.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-500 text-xs font-medium transition-all w-72 lg:w-96 shadow-xs group cursor-pointer touch-manipulation"
        >
          <Search className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
          <span className="flex-1 text-left text-slate-500 group-hover:text-slate-900 transition-colors">
            Pesquisar em tudo...
          </span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200 flex items-center gap-0.5 shadow-2xs">
            <Command className="w-3 h-3 inline" /> K
          </span>
        </button>
      )}

      {/* Right: Date + Quick Action Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <span
          suppressHydrationWarning
          className="text-xs font-mono font-bold hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs"
        >
          <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span suppressHydrationWarning>{currentDateStr}</span>
        </span>

        {/* Privacy Mode Toggle Button (Ocultar Valores e Lucro em ecrã partilhado) */}
        <button
          type="button"
          onClick={togglePrivacyMode}
          title={privacyMode ? "Modo de Privacidade Ativo (valores ocultados). Clica para mostrar." : "Ativar Modo de Privacidade (ocultar lucros e valores em ecrã partilhado)."}
          aria-label={privacyMode ? "Mostrar valores monetários" : "Ocultar valores monetários"}
          className={cn(
            "h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer touch-manipulation active:scale-95",
            privacyMode
              ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-amber-500/20"
              : "bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900"
          )}
        >
          {privacyMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-white" />
              <span className="hidden sm:inline font-bold">Privado</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline font-bold">Visível</span>
            </>
          )}
        </button>

        {/* Theme Toggle Button (Modo Noite / Modo Claro) */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo noite"}
          aria-label={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo noite"}
          className="h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer touch-manipulation active:scale-95"
        >
          {theme === "dark" ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 animate-in spin-in-90" />
              <span className="hidden sm:inline font-bold">Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-600 animate-in spin-in-90" />
              <span className="hidden sm:inline font-bold">Noite</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onNewNoteClick && (
            <button
              type="button"
              onClick={onNewNoteClick}
              className="h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer touch-manipulation active:opacity-80"
            >
              <FileEdit className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Nota</span>
            </button>
          )}

          {onNewEventClick && (
            <button
              type="button"
              onClick={onNewEventClick}
              className="h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer touch-manipulation active:opacity-80"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Evento</span>
            </button>
          )}

          {onNewTaskClick && (
            <button
              type="button"
              onClick={onNewTaskClick}
              className="h-8.5 sm:h-9 px-3.5 sm:px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:opacity-85 border border-slate-800 cursor-pointer touch-manipulation"
            >
              <Plus className="w-4 h-4 text-emerald-400 stroke-[3]" />
              <span className="hidden sm:inline">Nova Tarefa</span>
              <span className="sm:hidden">Tarefa</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
