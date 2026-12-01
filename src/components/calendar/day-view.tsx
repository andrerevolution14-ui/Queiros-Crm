"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format, isSameDay, isToday } from "date-fns";
import { pt } from "date-fns/locale";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, ListPlus, Repeat } from "lucide-react";
import type { Business, Event, Task } from "@/lib/types";
import { EVENT_TYPE_LABELS, PRIORITY_STYLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const DAY_START = 6; // 06:00
const DAY_END = 24; // até à meia-noite
const HOUR_PX = 64;

function toMinutes(t?: string | null): number | null {
  if (!t) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

interface Placed {
  evt: Event;
  start: number;
  end: number;
  col: number;
  cols: number;
}

/** Distribui eventos sobrepostos em colunas (como o Google Calendar). */
function layoutEvents(events: Event[]): Placed[] {
  const items = events
    .map((evt) => {
      const start = toMinutes(evt.start_time) ?? 0;
      let end = toMinutes(evt.end_time) ?? start + 60;
      if (end <= start) end = start + 30;
      return { evt, start, end, col: 0, cols: 1 };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);

  let cluster: Placed[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const n = Math.max(1, ...cluster.map((c) => c.col + 1));
    cluster.forEach((c) => (c.cols = n));
    cluster = [];
  };
  for (const it of items) {
    if (it.start >= clusterEnd && cluster.length) flush();
    const used = new Set(cluster.filter((c) => c.end > it.start).map((c) => c.col));
    let col = 0;
    while (used.has(col)) col++;
    it.col = col;
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.end);
  }
  if (cluster.length) flush();
  return items;
}

interface DayViewProps {
  day: Date;
  events: Event[];
  tasks: Task[];
  businesses: Business[];
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onAddEventAt: (dateStr: string, time?: string) => void;
  onAddTaskOnDate?: (dateStr: string) => void;
  onEditEvent?: (event: Event) => void;
  onEditTask?: (task: Task) => void;
  onToggleTask?: (task: Task) => void;
}

export function DayView({
  day,
  events,
  tasks,
  businesses,
  onPrev,
  onNext,
  onToday,
  onAddEventAt,
  onAddTaskOnDate,
  onEditEvent,
  onEditTask,
  onToggleTask,
}: DayViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [nowMin, setNowMin] = useState<number | null>(null);
  const dateStr = format(day, "yyyy-MM-dd");

  const dayEvents = useMemo(
    () => events.filter((e) => { try { return isSameDay(new Date(e.date), day); } catch { return false; } }),
    [events, day]
  );
  const timed = dayEvents.filter((e) => toMinutes(e.start_time) !== null);
  const allDay = dayEvents.filter((e) => toMinutes(e.start_time) === null);
  const dayTasks = tasks.filter((t) => {
    if (!t.due_date) return false;
    try { return isSameDay(new Date(t.due_date), day); } catch { return false; }
  });
  const placed = useMemo(() => layoutEvents(timed), [timed]);

  // relógio "agora" (linha vermelha) — atualiza a cada minuto
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      setNowMin(n.getHours() * 60 + n.getMinutes());
    };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);

  // abrir o dia já posicionado na hora certa
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const firstEvt = placed[0]?.start;
    const target = isToday(day) ? new Date().getHours() * 60 - 60 : firstEvt != null ? firstEvt - 30 : 8 * 60;
    el.scrollTop = Math.max(0, ((target - DAY_START * 60) / 60) * HOUR_PX);
  }, [day, placed]);

  const hours = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i);
  const bizColor = (id?: string | null) => businesses.find((b) => b.id === id)?.color_code || "#475569";

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Cabeçalho do dia */}
      <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1">
            <button type="button" onClick={onPrev} className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Dia anterior">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={onNext} className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer" title="Dia seguinte">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 capitalize truncate">
              {format(day, "EEEE, d 'de' MMMM", { locale: pt })}
            </h3>
            <p className="text-xs text-slate-500">
              {dayEvents.length} {dayEvents.length === 1 ? "bloco" : "blocos"} · {dayTasks.filter((t) => t.status !== "DONE").length} prazos em aberto
            </p>
          </div>
          {!isToday(day) && (
            <button type="button" onClick={onToday} className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
              Hoje
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onAddTaskOnDate && (
            <button type="button" onClick={() => onAddTaskOnDate(dateStr)} className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
              <ListPlus className="w-4 h-4" /> Tarefa neste dia
            </button>
          )}
          <button type="button" onClick={() => onAddEventAt(dateStr)} className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
            <CalendarPlus className="w-4 h-4" /> Novo bloco
          </button>
        </div>
      </div>

      {/* Dia inteiro + prazos */}
      {(allDay.length > 0 || dayTasks.length > 0) && (
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-2">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 w-full sm:w-auto sm:mr-2 sm:self-center">
            Dia inteiro / prazos
          </span>
          {allDay.map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => onEditEvent?.(e)}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: e.business?.color_code || "#1f4e8c" }}
            >
              {e.title}
            </button>
          ))}
          {dayTasks.map((t) => {
            const done = t.status === "DONE";
            return (
              <div
                key={t.id}
                className={cn("flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs", done && "opacity-60")}
                style={{ borderLeft: `3px solid ${bizColor(t.business_id)}` }}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask?.(t)}
                  className={cn("w-5 h-5 rounded-full flex items-center justify-center cursor-pointer", done ? "glass-check-on text-white" : "glass-check text-transparent")}
                  title={done ? "Reabrir" : "Marcar como feita"}
                >
                  <Check className="w-3 h-3" strokeWidth={3} />
                </button>
                <button type="button" onClick={() => onEditTask?.(t)} className={cn("font-semibold text-slate-800 cursor-pointer", done && "line-through")}>
                  {t.title}
                </button>
                <span className={cn("ml-1 px-1.5 rounded text-[9.5px] font-bold uppercase", PRIORITY_STYLES[t.priority].badge)}>
                  {PRIORITY_STYLES[t.priority].label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Grelha horária */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto min-h-[420px] max-h-[calc(100vh-300px)]">
        <div className="relative flex" style={{ height: hours.length * HOUR_PX }}>
          {/* coluna das horas */}
          <div className="w-14 sm:w-16 shrink-0 relative">
            {hours.map((h, i) => (
              <span key={h} className="absolute right-2 -translate-y-1/2 text-[10.5px] font-medium text-slate-400 tabular-nums" style={{ top: i * HOUR_PX }}>
                {i === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
              </span>
            ))}
          </div>

          {/* área dos blocos */}
          <div className="flex-1 relative border-l border-slate-200">
            {hours.map((h, i) => (
              <div key={h} className="absolute left-0 right-0" style={{ top: i * HOUR_PX, height: HOUR_PX }}>
                <div className="absolute inset-x-0 top-0 border-t border-slate-200" />
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-100" />
                {/* clicar numa meia-hora vazia cria um bloco a essa hora */}
                {[0, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onAddEventAt(dateStr, `${String(h).padStart(2, "0")}:${m === 0 ? "00" : "30"}`)}
                    className="group/slot absolute inset-x-0 h-1/2 text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/5 active:scale-100!"
                    style={{ top: m === 0 ? 0 : "50%" }}
                    title={`Adicionar às ${String(h).padStart(2, "0")}:${m === 0 ? "00" : "30"}`}
                  >
                    <span className="hidden group-hover/slot:inline text-[10.5px] font-semibold text-slate-500 pl-3">
                      + {String(h).padStart(2, "0")}:{m === 0 ? "00" : "30"}
                    </span>
                  </button>
                ))}
              </div>
            ))}

            {/* blocos (eventos) */}
            {placed.map(({ evt, start, end, col, cols }) => {
              const top = ((Math.max(start, DAY_START * 60) - DAY_START * 60) / 60) * HOUR_PX;
              const height = Math.max(22, ((end - Math.max(start, DAY_START * 60)) / 60) * HOUR_PX - 2);
              const color = evt.business?.color_code || "#1f4e8c";
              const recurring = Boolean(evt.recurrence_id || (evt.recurrence && evt.recurrence !== "NONE"));
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onEditEvent?.(evt)}
                  className="absolute rounded-lg px-2 py-1 text-left text-white overflow-hidden cursor-pointer shadow-sm hover:brightness-110 active:scale-100!"
                  style={{
                    top,
                    height,
                    left: `calc(${(col / cols) * 100}% + 4px)`,
                    width: `calc(${100 / cols}% - 8px)`,
                    backgroundColor: color,
                  }}
                  title={evt.title}
                >
                  <div className="text-[12px] font-semibold leading-tight truncate flex items-center gap-1">
                    {recurring && <Repeat className="w-3 h-3 shrink-0 opacity-80" />}
                    {evt.title}
                  </div>
                  {height > 36 && (
                    <div className="text-[10.5px] opacity-85 truncate">
                      {evt.start_time}
                      {evt.end_time ? ` – ${evt.end_time}` : ""} · {EVENT_TYPE_LABELS[evt.type] || evt.type}
                      {evt.business ? ` · ${evt.business.name}` : ""}
                    </div>
                  )}
                </button>
              );
            })}

            {/* linha "agora" */}
            {isToday(day) && nowMin !== null && nowMin >= DAY_START * 60 && (
              <div className="absolute left-0 right-0 pointer-events-none z-10" style={{ top: ((nowMin - DAY_START * 60) / 60) * HOUR_PX }}>
                <div className="relative border-t-2 border-rose-500">
                  <span className="absolute -left-1.5 -top-[5px] w-2.5 h-2.5 rounded-full bg-rose-500" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
