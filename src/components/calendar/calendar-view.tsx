"use client";

import { useState } from "react";
import { Task, Event, Business } from "@/lib/types";
import { EVENT_TYPE_LABELS, PRIORITY_STYLES } from "@/lib/constants";
import {
  format,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  isSameMonth,
  isSameDay,
  isToday,
  isAfter,
  startOfDay,
  addDays,
} from "date-fns";
import { pt } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  CalendarDays,
  ListFilter,
  Calendar as CalendarIcon,
  Repeat,
  CalendarClock,
} from "lucide-react";
import { DayView } from "./day-view";
import { cn } from "@/lib/utils";

/** Ordena por hora de início ("dia inteiro" primeiro). */
function byStartTime(a: Event, b: Event) {
  return (a.start_time || "").localeCompare(b.start_time || "");
}

interface CalendarViewProps {
  tasks: Task[];
  events: Event[];
  businesses: Business[];
  onAddEventOnDate: (dateStr: string, time?: string) => void;
  onAddTaskOnDate?: (dateStr: string) => void;
  onEditEvent?: (event: Event) => void;
  onEditTask?: (task: Task) => void;
  onToggleTask?: (task: Task) => void;
}

export function CalendarView({
  tasks,
  events,
  businesses,
  onAddEventOnDate,
  onAddTaskOnDate,
  onEditEvent,
  onEditTask,
  onToggleTask,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"MONTH" | "WEEK" | "DAY" | "LIST">("MONTH");

  /** Abre o dia completo (vista horária, tipo Google Calendar). */
  const openDay = (d: Date) => {
    setSelectedDay(d);
    setCurrentDate(d);
    setViewMode("DAY");
  };
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());

  const handlePrev = () => {
    if (viewMode === "MONTH") {
      setCurrentDate(subMonths(currentDate, 1));
    } else {
      setCurrentDate(subWeeks(currentDate, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === "MONTH") {
      setCurrentDate(addMonths(currentDate, 1));
    } else {
      setCurrentDate(addWeeks(currentDate, 1));
    }
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDay(today);
  };

  const daysInView = () => {
    if (viewMode === "MONTH") {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(monthStart);
      const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
      const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: startDate, end: endDate });
    } else {
      const startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
      const endDate = endOfWeek(currentDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start: startDate, end: endDate });
    }
  };

  const days = daysInView();

  const selectedDayEvents = events.filter((e) => {
    try {
      return isSameDay(new Date(e.date), selectedDay);
    } catch {
      return false;
    }
  }).sort(byStartTime);

  const selectedDayTasks = tasks.filter((t) => {
    if (!t.due_date) return false;
    try {
      return isSameDay(new Date(t.due_date), selectedDay);
    } catch {
      return false;
    }
  });

  // Upcoming items for the Agenda / List mode
  const upcomingEvents = [...events].sort(
    (a, b) => startOfDay(new Date(a.date)).getTime() - startOfDay(new Date(b.date)).getTime() || byStartTime(a, b)
  );
  const upcomingTasks = [...tasks]
    .filter((t) => t.due_date && t.status !== "DONE")
    .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[640px] text-slate-900 relative w-full max-w-full">
      {/* Executive Multi-color Accent Bar */}
      <div className="h-1.5 w-full bg-[#16365e] absolute top-0 left-0 z-10" />

      {/* Coluna Principal: Grelha do Calendário ou Lista Mobile */}
      <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 pt-1 min-w-0">
        {/* Calendar Header Controls */}
        <div className="p-3 sm:p-5 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shadow-2xs shrink-0">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h2 className="text-sm sm:text-lg font-black text-slate-900 capitalize truncate">
              {format(currentDate, "MMMM 'de' yyyy", { locale: pt })}
            </h2>

            <button
              onClick={handleToday}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white text-teal-700 border border-teal-200 hover:bg-teal-50 transition-colors shrink-0 shadow-2xs"
            >
              Hoje
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl p-0.5 text-xs font-bold bg-white border border-slate-200 shadow-2xs">
              <button
                onClick={() => setViewMode("MONTH")}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 rounded-lg transition-all",
                  viewMode === "MONTH"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Mês
              </button>
              <button
                onClick={() => setViewMode("WEEK")}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 rounded-lg transition-all",
                  viewMode === "WEEK"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Semana
              </button>
              <button
                onClick={() => openDay(selectedDay)}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 rounded-lg transition-all",
                  viewMode === "DAY"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Dia
              </button>
              <button
                onClick={() => setViewMode("LIST")}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 rounded-lg transition-all flex items-center gap-1",
                  viewMode === "LIST"
                    ? "bg-slate-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <ListFilter className="w-3 h-3" />
                <span>Lista</span>
              </button>
            </div>

            {/* Prev/Next buttons */}
            {(viewMode === "MONTH" || viewMode === "WEEK") && (
              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrev}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer touch-manipulation"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer touch-manipulation"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ─── VISTA DE DIA (grelha horária) ─── */}
        {viewMode === "DAY" ? (
          <DayView
            day={selectedDay}
            events={events}
            tasks={tasks}
            businesses={businesses}
            onPrev={() => openDay(addDays(selectedDay, -1))}
            onNext={() => openDay(addDays(selectedDay, 1))}
            onToday={() => openDay(new Date())}
            onAddEventAt={onAddEventOnDate}
            onAddTaskOnDate={onAddTaskOnDate}
            onEditEvent={onEditEvent}
            onEditTask={onEditTask}
            onToggleTask={onToggleTask}
          />
        ) : /* ─── MODO LISTA / AGENDA CONTÍNUA (Perfeito para Mobile) ─── */
        viewMode === "LIST" ? (
          <div className="p-4 sm:p-6 space-y-4 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Próximos Compromissos & Prazos
              </span>
              <button
                onClick={() => onAddEventOnDate(format(new Date(), "yyyy-MM-dd"))}
                className="text-xs font-bold text-teal-700 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Evento</span>
              </button>
            </div>

            {upcomingEvents.length === 0 && upcomingTasks.length === 0 ? (
              <p className="text-xs italic py-8 text-center text-slate-400">
                Sem eventos ou prazos agendados.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((evt) => {
                  const bizColor = evt.business?.color_code || "#0284c7";
                  return (
                    <div
                      key={evt.id}
                      onClick={() => onEditEvent?.(evt)}
                      style={{
                        borderLeftColor: bizColor,
                        borderLeftWidth: "4px",
                      }}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs cursor-pointer transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-700 truncate">
                            {evt.title}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {EVENT_TYPE_LABELS[evt.type] || evt.type}
                          </span>
                          {Boolean(evt.recurrence_id || (evt.recurrence && evt.recurrence !== "NONE")) && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1 shrink-0">
                              <Repeat className="w-2.5 h-2.5" />
                              Recorrente
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-700">
                            {format(new Date(evt.date), "dd 'de' MMMM", { locale: pt })}
                            {evt.start_time ? ` às ${evt.start_time}` : ""}
                          </span>
                          {evt.business && (
                            <>
                              <span>•</span>
                              <span style={{ color: evt.business.color_code }} className="font-bold truncate">
                                {evt.business.name.split("—")[0].trim()}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-teal-700 shrink-0">Editar</span>
                    </div>
                  );
                })}

                {upcomingTasks.map((task) => {
                  const biz = businesses.find((b) => b.id === task.business_id);
                  const bizColor = biz?.color_code || "#475569";
                  const style = PRIORITY_STYLES[task.priority];
                  return (
                    <div
                      key={task.id}
                      onClick={() => onEditTask?.(task)}
                      style={{
                        borderLeftColor: bizColor,
                        borderLeftWidth: "4px",
                      }}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs cursor-pointer transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-700 truncate">
                            {task.title}
                          </span>
                          <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-md", style.badge)}>
                            {style.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span className="font-semibold text-slate-700">
                            Prazo: {format(new Date(task.due_date!), "dd 'de' MMMM", { locale: pt })}
                          </span>
                          {biz && (
                            <>
                              <span>•</span>
                              <span style={{ color: biz.color_code }} className="font-bold truncate">
                                {biz.name.split("—")[0].trim()}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-slate-600 shrink-0">Prazo</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Weekday headers */}
            <div className="grid grid-cols-7 text-[11px] font-black text-center py-2 tracking-wider bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <span>SEG</span>
              <span>TER</span>
              <span>QUA</span>
              <span>QUI</span>
              <span>SEX</span>
              <span>SÁB</span>
              <span>DOM</span>
            </div>

            {/* Days Grid - Clean & Responsive */}
            <div className="grid grid-cols-7 flex-1 divide-x divide-y divide-slate-100 bg-white min-w-0">
              {days.map((day, idx) => {
                const isSelected = isSameDay(day, selectedDay);
                const isCurrentMonth = isSameMonth(day, currentDate);
                const isDayToday = isToday(day);

                const dayEvents = events.filter((e) => {
                  try {
                    return isSameDay(new Date(e.date), day);
                  } catch {
                    return false;
                  }
                }).sort(byStartTime);

                const dayTasks = tasks.filter((t) => {
                  if (!t.due_date) return false;
                  try {
                    return isSameDay(new Date(t.due_date), day);
                  } catch {
                    return false;
                  }
                });

                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedDay(day)}
                    onDoubleClick={() => openDay(day)}
                    title="Clica para ver · duplo clique para abrir o dia"
                    className={cn(
                      "p-1.5 sm:p-2.5 min-h-[58px] sm:min-h-[95px] cursor-pointer transition-colors relative flex flex-col justify-between group select-none min-w-0 overflow-hidden",
                      isSelected
                        ? "bg-teal-50/50 ring-2 ring-inset ring-teal-600"
                        : "hover:bg-slate-50",
                      !isCurrentMonth && "opacity-35 bg-slate-50/40"
                    )}
                  >
                    {/* Day number */}
                    <div className="flex items-center justify-between">
                      <span
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openDay(day);
                        }}
                        title="Abrir o dia"
                        className={cn(
                          "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition-colors hover:ring-2 hover:ring-teal-600/40",
                          isDayToday
                            ? "bg-slate-900 text-white shadow-xs font-black"
                            : isSelected
                            ? "bg-teal-600 text-white font-black"
                            : "text-slate-700 group-hover:text-slate-900"
                        )}
                      >
                        {format(day, "d")}
                      </span>

                      {/* Desktop counter indicator */}
                      {(dayEvents.length > 0 || dayTasks.length > 0) && (
                        <div className="hidden sm:flex items-center gap-1">
                          {dayEvents.length > 0 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                          )}
                          {dayTasks.length > 0 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Mobile indicators (dots only to prevent cell blow-out) */}
                    <div className="flex sm:hidden items-center justify-center gap-1 my-1">
                      {dayEvents.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: e.business?.color_code || "#0284c7" }}
                        />
                      ))}
                      {dayTasks.slice(0, 2).map((t) => (
                        <span
                          key={t.id}
                          className="w-1.5 h-1.5 rounded-full bg-slate-700 shrink-0"
                        />
                      ))}
                    </div>

                    {/* Desktop preview pills with readable text */}
                    <div className="hidden sm:block space-y-1 flex-1 overflow-hidden mt-1">
                      {dayEvents.slice(0, 2).map((e) => {
                        const bizColor = e.business?.color_code || "#0284c7";
                        return (
                          <div
                            key={e.id}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onEditEvent?.(e);
                            }}
                            style={{
                              backgroundColor: `${bizColor}18`,
                              color: bizColor,
                              borderColor: `${bizColor}40`,
                            }}
                            className="px-1.5 py-0.5 rounded text-[10.5px] font-bold border truncate cursor-pointer transition-transform hover:scale-[1.02] flex items-center gap-1"
                            title={`Clica para editar: ${e.title}${e.recurrence_id ? " (Recorrente)" : ""}`}
                          >
                            {Boolean(e.recurrence_id || (e.recurrence && e.recurrence !== "NONE")) && (
                              <Repeat className="w-2.5 h-2.5 shrink-0 opacity-70" />
                            )}
                            <span className="truncate">
                              {e.start_time && `${e.start_time} `}
                              {e.title}
                            </span>
                          </div>
                        );
                      })}

                      {dayTasks.slice(0, 2).map((t) => {
                        const biz = businesses.find((b) => b.id === t.business_id);
                        const bizColor = biz?.color_code || "#475569";
                        return (
                          <div
                            key={t.id}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onEditTask?.(t);
                            }}
                            style={{
                              borderLeftColor: bizColor,
                              borderLeftWidth: "3px",
                            }}
                            className="px-1.5 py-0.5 rounded text-[10.5px] font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 truncate cursor-pointer transition-transform hover:scale-[1.02]"
                            title={`Clica para editar tarefa: ${t.title}`}
                          >
                            {t.title}
                          </div>
                        );
                      })}

                      {dayEvents.length + dayTasks.length > 4 && (
                        <span className="text-[10px] font-semibold text-slate-500 block pl-0.5">
                          +{dayEvents.length + dayTasks.length - 4} mais
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Coluna Direita (ou inferior em Mobile): Detalhe do Dia Selecionado */}
      <div className={cn("w-full lg:w-96 p-4 sm:p-6 flex flex-col bg-slate-50/60 pt-3 min-w-0", viewMode === "DAY" && "hidden")}>
        <div className="pb-4 flex items-center justify-between border-b border-slate-200">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 capitalize">
              {format(selectedDay, "EEEE, d 'de' MMMM", { locale: pt })}
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {selectedDayEvents.length} compromissos • {selectedDayTasks.length} prazos
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => openDay(selectedDay)}
              className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer touch-manipulation"
              title="Abrir o dia hora a hora"
            >
              <CalendarClock className="w-4 h-4" />
              Abrir dia
            </button>
            <button
              onClick={() => onAddEventOnDate(format(selectedDay, "yyyy-MM-dd"))}
              className="h-9 w-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shadow-xs cursor-pointer touch-manipulation"
              title="Agendar neste dia"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Selected Day Agenda Items */}
        <div className="py-4 space-y-5 flex-1 overflow-y-auto">
          {/* Seção Eventos */}
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-2.5">
              Compromissos do Dia
            </span>

            {selectedDayEvents.length === 0 ? (
              <p className="text-xs italic p-3 rounded-xl bg-white border border-slate-200 text-slate-400">
                Sem eventos marcados para este dia.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayEvents.map((evt) => {
                  const bizColor = evt.business?.color_code || "#0284c7";
                  return (
                    <div
                      key={evt.id}
                      onClick={() => onEditEvent?.(evt)}
                      style={{
                        borderLeftColor: bizColor,
                        borderLeftWidth: "4px",
                      }}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-xs cursor-pointer transition-all space-y-1.5 shadow-2xs group"
                      title="Clica para editar compromisso"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors truncate flex items-center gap-1.5">
                          <span className="truncate">{evt.title}</span>
                          {Boolean(evt.recurrence_id || (evt.recurrence && evt.recurrence !== "NONE")) && (
                            <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-0.5 shrink-0" title="Evento de série recorrente">
                              <Repeat className="w-2.5 h-2.5" />
                              Série
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-teal-700 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          Editar ✎
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-800">
                          {evt.start_time
                            ? `${evt.start_time}${evt.end_time ? ` - ${evt.end_time}` : ""}`
                            : "Dia inteiro"}
                        </span>
                        <span>•</span>
                        <span className="font-bold text-slate-600">{EVENT_TYPE_LABELS[evt.type] || evt.type}</span>
                      </div>

                      {evt.business && (
                        <div className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-slate-600">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: evt.business.color_code }}
                          />
                          <span className="truncate">{evt.business.name.split("—")[0].trim()}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Seção Prazos de Tarefas */}
          <div className="pt-2 border-t border-slate-200">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-2.5">
              Prazos de Entrega / Ação
            </span>

            {selectedDayTasks.length === 0 ? (
              <p className="text-xs italic p-3 rounded-xl bg-white border border-slate-200 text-slate-400">
                Nenhum prazo a vencer neste dia.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayTasks.map((task) => {
                  const style = PRIORITY_STYLES[task.priority];
                  const biz = businesses.find((b) => b.id === task.business_id);
                  const bizColor = biz?.color_code || "#475569";
                  return (
                    <div
                      key={task.id}
                      onClick={() => onEditTask?.(task)}
                      style={{
                        borderLeftColor: bizColor,
                        borderLeftWidth: "4px",
                      }}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 hover:shadow-xs cursor-pointer transition-all space-y-1 shadow-2xs group"
                      title="Clica para editar tarefa"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                          {task.title}
                        </span>
                        <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold shrink-0", style.badge)}>
                          {style.label}
                        </span>
                      </div>

                      {task.business && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: task.business.color_code }}
                          />
                          <span className="truncate">{task.business.name.split("—")[0].trim()}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
