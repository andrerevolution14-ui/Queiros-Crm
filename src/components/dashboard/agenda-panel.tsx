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
      className="p-3 rounded-xl bg-[#faf8f5] border border-[#eae5dc] hover:border-[#d97706]/40 hover:bg-white hover:shadow-xs transition-all cursor-pointer group"
      title="Clica para ver ou editar evento"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-[#d97706] shrink-0 mt-0.5 shadow-2xs group-hover:bg-[#fde68a] transition-colors">
          <Icon className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[13px] font-bold text-[#1c1917] truncate group-hover:text-[#b45309] transition-colors">
              {evt.title}
            </p>
            <span className="text-[10px] font-semibold text-[#a8a29e] opacity-0 group-hover:opacity-100 transition-opacity">
              Editar ✎
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#d97706]">{time}</span>
            <span className="text-[#ded8cd]">·</span>
            <span className="text-[11px] text-[#78716c]">
              {EVENT_TYPE_LABELS[evt.type] || evt.type}
            </span>
            {evt.business && (
              <>
                <span className="text-[#ded8cd]">·</span>
                <span className="flex items-center gap-1 text-[11px] text-[#57534e]">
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
    <div className="bg-white rounded-2xl border border-[#eae5dc] shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-4 sm:px-5 sm:py-4 flex items-center justify-between border-b border-[#f0ece4] bg-[#fdfcf9]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-[#d97706] shadow-2xs">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#1c1917]">Agenda & Prazos</h3>
            <p className="text-[11px] text-[#78716c]">Reuniões e visitas</p>
          </div>
        </div>
        <button
          onClick={onAddEvent}
          className="h-8 px-3 rounded-xl bg-[#fef3c7] hover:bg-[#fde68a] text-[#92400e] text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5 text-[#d97706]" />
          <span>Evento</span>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto flex-1">
        {!hasAnything ? (
          <div className="py-10 text-center">
            <div className="w-10 h-10 rounded-2xl mx-auto mb-2 flex items-center justify-center bg-[#faf8f5] text-[#a8a29e] border border-[#eae5dc]">
              <Calendar className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-[#57534e]">Sem compromissos hoje</p>
            <p className="text-[11px] text-[#a8a29e] mt-0.5">Agenda livre para foco total</p>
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
                <span className="text-[10px] font-bold text-[#78716c] tracking-wider uppercase block mb-2">
                  Amanhã
                </span>
                <div className="space-y-2">
                  {tomorrow.map((e) => <EventItem key={e.id} evt={e} onEdit={onEditEvent} />)}
                </div>
              </div>
            )}
            {upcoming.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-[#78716c] tracking-wider uppercase block mb-2">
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
      <div className="px-4 py-3 border-t border-[#f0ece4] bg-[#faf8f5]">
        <Link
          href="/calendar"
          className="text-xs font-bold text-[#57534e] hover:text-[#d97706] flex items-center justify-between group transition-colors"
        >
          <span>Ver calendário completo</span>
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
