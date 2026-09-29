"use client";

import { useState, useEffect } from "react";
import { Plus, CalendarPlus, FileEdit, Menu, Search, Command } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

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
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    try {
      const formatted = format(new Date(), "EEE, d 'de' MMMM", { locale: pt });
      setDateStr(formatted.charAt(0).toUpperCase() + formatted.slice(1));
    } catch {
      setDateStr(new Date().toLocaleDateString("pt-PT"));
    }
  }, []);

  return (
    <header className="h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#e4e4e7]">
      {/* Left: Mobile Menu + Page Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="p-1.5 sm:p-2 rounded-xl lg:hidden text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#09090b] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div>
          <h1 className="text-[15px] sm:text-[17px] font-bold text-[#09090b] tracking-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11.5px] text-[#71717a] hidden sm:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Center: Global Search Bar (Cmd+K / Ctrl+K) */}
      {onOpenSearch && (
        <button
          onClick={onOpenSearch}
          className="hidden md:flex items-center gap-2.5 h-9.5 px-3.5 rounded-xl bg-[#f4f4f5] border border-[#e4e4e7] hover:border-[#f59e0b] text-[#71717a] text-xs font-medium transition-all w-72 lg:w-96 shadow-2xs group"
        >
          <Search className="w-4 h-4 text-[#71717a] group-hover:text-[#f59e0b] transition-colors" />
          <span className="flex-1 text-left text-[#71717a] group-hover:text-[#09090b] transition-colors">
            Pesquisar em tudo...
          </span>
          <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-white text-[#52525b] border border-[#e4e4e7] flex items-center gap-0.5 shadow-2xs">
            <Command className="w-3 h-3 inline" /> K
          </span>
        </button>
      )}

      {/* Right: Date + Quick Action Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        {dateStr && (
          <span className="text-xs font-semibold hidden xl:inline-block px-3 py-1.5 rounded-xl bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]">
            {dateStr}
          </span>
        )}

        <div className="flex items-center gap-1 sm:gap-1.5">
          {onNewNoteClick && (
            <button
              onClick={onNewNoteClick}
              className="h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-white border border-[#e4e4e7] hover:border-black text-[#09090b] text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <FileEdit className="w-3.5 h-3.5 text-[#d97706]" />
              <span className="hidden sm:inline">Nota</span>
            </button>
          )}

          {onNewEventClick && (
            <button
              onClick={onNewEventClick}
              className="h-8.5 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-white border border-[#e4e4e7] hover:border-black text-[#09090b] text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-[#d97706]" />
              <span className="hidden sm:inline">Evento</span>
            </button>
          )}

          {onNewTaskClick && (
            <button
              onClick={onNewTaskClick}
              className="h-8.5 sm:h-9 px-3 sm:px-4 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95 border border-black"
            >
              <Plus className="w-4 h-4 text-[#f59e0b]" />
              <span className="hidden sm:inline">Nova Tarefa</span>
              <span className="sm:hidden">Tarefa</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
