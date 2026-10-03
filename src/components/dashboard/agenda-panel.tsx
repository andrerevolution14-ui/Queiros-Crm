"use client";

import { Event, Business } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { isToday, isTomorrow, format } from "date-fns";
import { pt } from "date-fns/locale";
import { Calendar, Plus, MapPin, Users, Phone, Clock, ChevronRight, Repeat, Filter } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { getAgendaUpcomingEvents } from "@/lib/event-utils";

interface AgendaPanelProps {
  events: Event[];
  businesses: Business[];
  onAddEvent: () => void;
  onEditEvent?: (event: Event) => void;
}

function getIcon(type: string) {
  switch (type) {
    case "SITE_VISIT": return MapPin;
    case "MEETING": return Users;
    case "CALL": return Phone;
    default: return Clock;
  }
}

function formatEventDateLabel(dateStr: string | Date): string {
  try {
    const d = new Date(dateStr);
    const weekday = format(d, "EEE", { locale: pt }).replace(".", "");
    const day = format(d, "d");
    const month = format(d, "MMM", { locale: pt }).replace(".", "");
    return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${day} ${month.charAt(0).toUpperCase() + month.slice(1)}`;
  } catch {
    return "";
  }
}

function groupEvents(events: Event[], viewMode: "next_weekly" | "today_only") {
  const upcomingEvents = getAgendaUpcomingEvents(events, {
    onlyToday: viewMode === "today_only",
  });
  const today: Event[] = [], tomorrow: Event[] = [], upcoming: Event[] = [];
  upcomingEvents.forEach((e) => {
    try {
      const d = new Date(e.date);
      if (isToday(d)) today.push(e);
      else if (isTomorrow(d)) tomorrow.push(e);
      else upcoming.push(e);
    } catch {}
  });
  return { today, tomorrow, upcoming };
}

function EventItem({
  evt,
  onEdit,
  showDate = false,
}: {
  evt: Event;
  onEdit?: (evt: Event) => void;
  showDate?: boolean;
}) {
  const Icon = getIcon(evt.type);
  const time = evt.start_time ? `${evt.start_time}${evt.end_time ? " — " + evt.end_time : ""}` : "Todo o dia";
  const isRecurring = Boolean(evt.recurrence_id || (evt.recurrence && evt.recurrence !== "NONE"));
  const dateLabel = showDate ? formatEventDateLabel(evt.date) : null;

  return (
    <div
      onClick={() => onEdit?.(evt)}
      className="p-3 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm transition-all cursor-pointer group shadow-2xs"
      title="Clica para ver ou editar evento"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0 mt-0.5 shadow-2xs group-hover:bg-teal-100 transition-colors">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate group-hover:text-teal-600 dark:group-hover:text-teal-300 transition-colors flex items-center gap-1.5">
              <span className="truncate">{evt.title}</span>
              {isRecurring && (
                <span
                  className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex items-center gap-1 shrink-0"
                  title="Série recorrente: apenas o próximo aviso semanal é apresentado no painel"
                >
                  <Repeat className="w-2.5 h-2.5" />
                  <span>1x sem</span>
                </span>
              )}
            </p>
            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Editar ✎
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            {dateLabel && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
                {dateLabel}
              </span>
            )}
            <span className="text-[10.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-teal-700 dark:text-teal-300">
              {time}
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
              {EVENT_TYPE_LABELS[evt.type] || evt.type}
            </span>
            {evt.business && (
              <>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: evt.business.color_code }} />
                  <span className="truncate max-w-[90px]">{evt.business.name}</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgendaPanel({ events, onAddEvent, onEditEvent }: AgendaPanelProps) {
  const [viewMode, setViewMode] = useState<"next_weekly" | "today_only">("next_weekly");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("crm-agenda-view-filter");
      if (saved === "today_only" || saved === "next_weekly") {
        setViewMode(saved);
      }
    } catch {}
  }, []);

  const handleSetViewMode = (mode: "next_weekly" | "today_only") => {
    setViewMode(mode);
    try {
      localStorage.setItem("crm-agenda-view-filter", mode);
    } catch {}
  };

  const { today, tomorrow, upcoming } = groupEvents(events, viewMode);
  const hasAnything = today.length + tomorrow.length + upcoming.length > 0;
  const now = new Date();
  const dayNumber = format(now, "d");
  const monthName = format(now, "MMMM", { locale: pt });
  const weekdayName = format(now, "EEEE", { locale: pt });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.02)] overflow-hidden flex flex-col relative">
      {/* Straight jewel gradient header line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-teal-500 to-emerald-500 absolute top-0 left-0" />

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-700 dark:text-blue-300 font-mono font-black text-sm shadow-2xs">
              {dayNumber}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight">Agenda & Prazos</h3>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 capitalize">
                {weekdayName}, {monthName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAddEvent}
            className="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-all shadow-xs active:opacity-85 touch-manipulation cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Evento</span>
          </button>
        </div>
      </div>

      {/* Filter Mode Switcher (1x por semana vs Apenas no dia) */}
      <div className="px-4 py-2 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Filter className="w-3 h-3 text-slate-400" />
          <span>Modo de visualização:</span>
        </span>
        <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/60 dark:border-slate-700">
          <button
            type="button"
            onClick={() => handleSetViewMode("next_weekly")}
            className={cn(
              "px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer touch-manipulation",
              viewMode === "next_weekly"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
            title="Mostra no máximo 1 ocorrência por semana de cada série recorrente"
          >
            1x por semana
          </button>
          <button
            type="button"
            onClick={() => handleSetViewMode("today_only")}
            className={cn(
              "px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-all cursor-pointer touch-manipulation",
              viewMode === "today_only"
                ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
            title="Avisa apenas no dia específico em que o evento ocorre"
          >
            Apenas no dia
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto flex-1 bg-slate-50/40 dark:bg-slate-900/40">
        {!hasAnything ? (
          <div className="py-8 px-4 text-center space-y-3 bg-white dark:bg-slate-800/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 shadow-2xs">
            <div className="w-10 h-10 rounded-xl mx-auto flex items-center justify-center bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 border border-blue-100 dark:border-blue-800">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {viewMode === "today_only" ? "Sem compromissos para hoje" : "Dia livre para foco total"}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-0.5">
                {viewMode === "today_only"
                  ? "Os eventos semanais surgirão aqui no respetivo dia marcado."
                  : "Sem reuniões ou visitas agendadas hoje."}
              </p>
            </div>
            <button
              type="button"
              onClick={onAddEvent}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all inline-block shadow-xs active:opacity-85 touch-manipulation cursor-pointer"
            >
              + Agendar Reunião ou Visita
            </button>
          </div>
        ) : (
          <>
            {today.length > 0 && (
              <div>
                <span className="text-[10px] font-black text-teal-700 dark:text-teal-400 tracking-wider uppercase block mb-2">
                  Hoje ({today.length})
                </span>
                <div className="space-y-2">
                  {today.map((e) => (
                    <EventItem key={e.id} evt={e} onEdit={onEditEvent} showDate={false} />
                  ))}
                </div>
              </div>
            )}
            {tomorrow.length > 0 && (
              <div>
                <span className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">
                  Amanhã ({tomorrow.length})
                </span>
                <div className="space-y-2">
                  {tomorrow.map((e) => (
                    <EventItem key={e.id} evt={e} onEdit={onEditEvent} showDate={false} />
                  ))}
                </div>
              </div>
            )}
            {upcoming.length > 0 && (
              <div>
                <span className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">
                  Próximos Dias ({upcoming.length})
                </span>
                <div className="space-y-2">
                  {upcoming.slice(0, 6).map((e) => (
                    <EventItem key={e.id} evt={e} onEdit={onEditEvent} showDate={true} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
        <Link
          href="/calendar"
          className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 flex items-center justify-between group transition-colors"
        >
          <span>Ver calendário completo</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-blue-600 dark:text-blue-400" />
        </Link>
      </div>
    </div>
  );
}
