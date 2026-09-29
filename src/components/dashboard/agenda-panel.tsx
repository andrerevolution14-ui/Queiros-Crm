"use client";

import { Event, Business } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { isToday, isTomorrow, format } from "date-fns";
import { pt } from "date-fns/locale";
import { Calendar, Plus, MapPin, Users, Phone, Clock, ChevronRight } from "lucide-react";
import Link from "next/link";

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
  const today: Event[] = [], tomorrow: Event[] = [], upcoming: Event[] = [];
  events.forEach((e) => {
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
      className="p-3 rounded-xl bg-white border border-[#e4e4e7] hover:border-black/30 hover:bg-[#f8fafc] transition-all cursor-pointer group shadow-2xs"
      title="Clica para ver ou editar evento"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-[#d97706] shrink-0 mt-0.5 shadow-2xs group-hover:bg-amber-100 transition-colors">
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[13px] font-bold text-[#09090b] truncate group-hover:text-[#d97706] transition-colors">
              {evt.title}
            </p>
            <span className="text-[10px] font-semibold text-[#71717a] opacity-0 group-hover:opacity-100 transition-opacity">
              Editar ✎
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#d97706]">{time}</span>
            <span className="text-[#d4d4d8]">·</span>
            <span className="text-[11px] text-[#52525b]">
              {EVENT_TYPE_LABELS[evt.type] || evt.type}
            </span>
            {evt.business && (
              <>
                <span className="text-[#d4d4d8]">·</span>
                <span className="flex items-center gap-1 text-[11px] text-[#52525b]">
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

  return (
    <div className="bg-white rounded-2xl border border-[#e4e4e7] shadow-xs overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-4 sm:px-5 sm:py-4 flex items-center justify-between border-b border-[#f4f4f5] bg-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-[#d97706] shadow-2xs">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#09090b]">Agenda & Prazos</h3>
            <p className="text-[11px] text-[#71717a]">Reuniões e visitas</p>
          </div>
        </div>
        <button
          onClick={onAddEvent}
          className="h-8 px-3 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs border border-black"
        >
          <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
          <span>Evento</span>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto flex-1">
        {!hasAnything ? (
          <div className="py-10 text-center">
            <div className="w-10 h-10 rounded-2xl mx-auto mb-2 flex items-center justify-center bg-[#f8fafc] text-[#71717a] border border-[#e4e4e7]">
              <Calendar className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-[#52525b]">Sem compromissos hoje</p>
            <p className="text-[11px] text-[#71717a] mt-0.5">Agenda livre para foco total</p>
          </div>
        ) : (
          <>
            {today.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#d97706] tracking-wider uppercase block mb-2">
                  Hoje
                </span>
                <div className="space-y-2">
                  {today.map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
            {tomorrow.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#71717a] tracking-wider uppercase block mb-2">
                  Amanhã
                </span>
                <div className="space-y-2">
                  {tomorrow.map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
            {upcoming.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#71717a] tracking-wider uppercase block mb-2">
                  Próximos Dias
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
      <div className="px-4 py-3 border-t border-[#f4f4f5] bg-[#f8fafc]">
        <Link
          href="/calendar"
          className="text-xs font-bold text-[#52525b] hover:text-[#d97706] flex items-center justify-between group transition-colors"
        >
          <span>Ver calendário completo</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
