"use client";

import { Event, Business } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { isToday } from "date-fns";
import { Calendar, Plus, MapPin, Users, Phone, Clock, ChevronRight, Repeat } from "lucide-react";
import Link from "next/link";

interface DailyAgendaCardProps {
  events: Event[];
  businesses: Business[];
  onAddEventClick: () => void;
}

export function DailyAgendaCard({ events, onAddEventClick }: DailyAgendaCardProps) {
  const todayEvents = events.filter((e) => {
    try { return isToday(new Date(e.date)); }
    catch { return false; }
  });

  const getEventIcon = (type: string) => {
    switch (type) {
      case "SITE_VISIT": return MapPin;
      case "MEETING": return Users;
      case "CALL": return Phone;
      default: return Clock;
    }
  };

  return (
    <div
      className="rounded-2xl flex flex-col h-full"
      style={{
        background: "#ffffff",
        border: "1px solid #e8e0d4",
        boxShadow: "0 1px 4px rgba(60,40,20,0.06)",
      }}
    >
      {/* Header */}
      <div
        className="px-5 pt-4 pb-3.5 flex items-center justify-between border-b"
        style={{ borderColor: "#f0ebe3" }}
      >
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4" style={{ color: "#8b5e3c" }} />
          <h3
            className="text-[13px] font-bold"
            style={{ color: "#1c1612", letterSpacing: "-0.01em" }}
          >
            Agenda de Hoje
          </h3>
        </div>
        <button
          onClick={onAddEventClick}
          className="h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
          style={{ color: "#6b5e52", background: "#f5f2ee", border: "1px solid #e8e0d4" }}
        >
          <Plus className="w-3 h-3" style={{ color: "#8b5e3c" }} />
          <span>Adicionar</span>
        </button>
      </div>

      {/* Events */}
      <div className="px-4 py-3 flex-1 overflow-y-auto space-y-2">
        {todayEvents.length === 0 ? (
          <div className="py-10 text-center">
            <div
              className="w-10 h-10 rounded-2xl mx-auto mb-3 flex items-center justify-center"
              style={{ background: "#fdf7f0", border: "1px solid #edddc8" }}
            >
              <Calendar className="w-5 h-5" style={{ color: "#c49a6c" }} />
            </div>
            <p className="text-[12px] font-semibold" style={{ color: "#6b5e52" }}>
              Sem compromissos hoje
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "#c8bfb5" }}>
              Dia livre para foco total
            </p>
          </div>
        ) : (
          todayEvents.map((evt) => {
            const Icon = getEventIcon(evt.type);
            const timeLabel = evt.start_time
              ? `${evt.start_time}${evt.end_time ? ` — ${evt.end_time}` : ""}`
              : "Todo o dia";

            return (
              <div
                key={evt.id}
                className="p-3 rounded-xl transition-colors"
                style={{
                  background: "#fdf9f6",
                  border: "1px solid #f0ebe3",
                }}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: "#fdf7f0", border: "1px solid #edddc8" }}
                  >
                    <Icon className="w-3.5 h-3.5" style={{ color: "#8b5e3c" }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p
                        className="text-[12.5px] font-semibold truncate"
                        style={{ color: "#1c1612" }}
                      >
                        {evt.title}
                      </p>
                      {Boolean(evt.recurrence_id || (evt.recurrence && evt.recurrence !== "NONE")) && (
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-0.5 shrink-0" title="Evento de série recorrente">
                          <Repeat className="w-2.5 h-2.5" />
                          Série
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: "#8b5e3c" }}
                      >
                        {timeLabel}
                      </span>
                      <span style={{ color: "#e8e0d4" }}>·</span>
                      <span className="text-[11px]" style={{ color: "#9c8e82" }}>
                        {EVENT_TYPE_LABELS[evt.type] || evt.type}
                      </span>
                      {evt.business && (
                        <>
                          <span style={{ color: "#e8e0d4" }}>·</span>
                          <span className="flex items-center gap-1 text-[11px]" style={{ color: "#6b5e52" }}>
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ background: evt.business.color_code }}
                            />
                            <span className="truncate max-w-[100px]">{evt.business.name}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-5 pb-4 pt-3 border-t" style={{ borderColor: "#f0ebe3" }}>
        <Link
          href="/calendar"
          className="text-[12px] font-semibold flex items-center justify-between group transition-colors"
          style={{ color: "#8b5e3c" }}
        >
          <span>Ver calendário completo</span>
          <ChevronRight
            className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
          />
        </Link>
      </div>
    </div>
  );
}
