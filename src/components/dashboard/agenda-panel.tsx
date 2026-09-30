"use client";

import { Event, Business } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { isToday, isTomorrow, format } from "date-fns";
import { pt } from "date-fns/locale";
import { Calendar, Plus, MapPin, Users, Phone, Clock, ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { getUpcomingEvents } from "@/lib/event-utils";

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

function groupEvents(events: Event[]) {
  const upcomingEvents = getUpcomingEvents(events);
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

function EventItem({ evt, onEdit }: { evt: Event; onEdit?: (evt: Event) => void }) {
  const Icon = getIcon(evt.type);
  const time = evt.start_time ? `${evt.start_time}${evt.end_time ? " — " + evt.end_time : ""}` : "Todo o dia";

  return (
    <div
      onClick={() => onEdit?.(evt)}
      className="p-3 rounded-xl bg-white border border-slate-200/90 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer group shadow-2xs"
      title="Clica para ver ou editar evento"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0 mt-0.5 shadow-2xs group-hover:bg-teal-100 transition-colors">
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[13px] font-bold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
              {evt.title}
            </p>
            <span className="text-[10px] font-bold text-teal-600 opacity-0 group-hover:opacity-100 transition-opacity">
              Editar ✎
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <span className="text-[10.5px] font-mono font-bold px-1.5 py-0.5 rounded-none bg-slate-50 border border-slate-200 text-teal-700">{time}</span>
            <span className="text-slate-300">·</span>
            <span className="text-[11px] text-slate-500 font-medium">
              {EVENT_TYPE_LABELS[evt.type] || evt.type}
            </span>
            {evt.business && (
              <>
                <span className="text-slate-300">·</span>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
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
  const { today, tomorrow, upcoming } = groupEvents(events);
  const hasAnything = today.length + tomorrow.length + upcoming.length > 0;
  const now = new Date();
  const dayNumber = format(now, "d");
  const monthName = format(now, "MMMM", { locale: pt });
  const weekdayName = format(now, "EEEE", { locale: pt });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.02)] overflow-hidden flex flex-col relative">
      {/* Straight jewel gradient header line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-teal-500 to-emerald-500 absolute top-0 left-0" />

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-white pt-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-mono font-black text-sm shadow-2xs">
              {dayNumber}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 tracking-tight">Agenda & Prazos</h3>
              <p className="text-[11px] font-bold text-slate-400 capitalize">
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

      {/* Content */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto flex-1 bg-slate-50/40">
        {!hasAnything ? (
          <div className="py-8 px-4 text-center space-y-3 bg-white rounded-xl border border-dashed border-slate-200 shadow-2xs">
            <div className="w-10 h-10 rounded-xl mx-auto flex items-center justify-center bg-blue-50 text-blue-600 border border-blue-100">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Dia livre para foco total</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Sem reuniões ou visitas agendadas hoje.</p>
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
                <span className="text-[10px] font-black text-teal-700 tracking-wider uppercase block mb-2">
                  Hoje ({today.length})
                </span>
                <div className="space-y-2">
                  {today.map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
            {tomorrow.length > 0 && (
              <div>
                <span className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">
                  Amanhã ({tomorrow.length})
                </span>
                <div className="space-y-2">
                  {tomorrow.map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
            {upcoming.length > 0 && (
              <div>
                <span className="text-[10px] font-black text-slate-500 tracking-wider uppercase block mb-2">
                  Próximos Dias ({upcoming.length})
                </span>
                <div className="space-y-2">
                  {upcoming.slice(0, 4).map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-100 bg-white">
        <Link
          href="/calendar"
          className="text-xs font-bold text-slate-600 hover:text-blue-600 flex items-center justify-between group transition-colors"
        >
          <span>Ver calendário completo</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-blue-600" />
        </Link>
      </div>
    </div>
  );
}
