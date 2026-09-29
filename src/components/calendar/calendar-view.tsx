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
} from "date-fns";
import { pt } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CalendarViewProps {
  tasks: Task[];
  events: Event[];
  businesses: Business[];
  onAddEventOnDate: (dateStr: string) => void;
  onAddTaskOnDate?: (dateStr: string) => void;
  onEditEvent?: (event: Event) => void;
  onEditTask?: (task: Task) => void;
}

export function CalendarView({
  tasks,
  events,
  businesses,
  onAddEventOnDate,
  onEditEvent,
  onEditTask,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<"MONTH" | "WEEK">("MONTH");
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
  });

  const selectedDayTasks = tasks.filter((t) => {
    if (!t.due_date) return false;
    try {
      return isSameDay(new Date(t.due_date), selectedDay);
    } catch {
      return false;
    }
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[720px] text-slate-900 relative">
      {/* Executive Multi-color Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-indigo-600 absolute top-0 left-0 z-10" />

      {/* Coluna Principal: Grelha do Calendário */}
      <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-[#e2e8f0] pt-1">
        {/* Calendar Header Controls */}
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-[#e2e8f0] bg-[#f8fafc]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#f0fdfa] border border-[#99f6e4] flex items-center justify-center text-[#0d9488] shadow-2xs">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 capitalize">
              {format(currentDate, "MMMM 'de' yyyy", { locale: pt })}
            </h2>

            <button
              onClick={handleToday}
              className="text-xs font-bold px-3 py-1 rounded-md bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4] hover:bg-[#ccfbf1] transition-colors"
            >
              Hoje
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg p-0.5 text-xs font-semibold bg-white border border-[#cbd5e1] shadow-2xs">
              <button
                onClick={() => setViewMode("MONTH")}
                className={cn(
                  "px-3 py-1.5 rounded-md transition-colors",
                  viewMode === "MONTH"
                    ? "bg-[#f0fdfa] text-[#0d9488] font-bold border border-[#99f6e4] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Mês
              </button>
              <button
                onClick={() => setViewMode("WEEK")}
                className={cn(
                  "px-3 py-1.5 rounded-md transition-colors",
                  viewMode === "WEEK"
                    ? "bg-[#f0fdfa] text-[#0d9488] font-bold border border-[#99f6e4] shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Semana
              </button>
            </div>

            {/* Prev/Next buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrev}
                className="p-1.5 rounded-md bg-white border border-[#cbd5e1] text-slate-600 hover:bg-[#f1f5f9] hover:text-[#0d9488] transition-colors shadow-2xs"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                className="p-1.5 rounded-md bg-white border border-[#cbd5e1] text-slate-600 hover:bg-[#f1f5f9] hover:text-[#0d9488] transition-colors shadow-2xs"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 text-xs font-bold text-center py-2.5 tracking-wider bg-[#f8fafc] border-b border-[#e2e8f0] text-slate-500">
          <span>SEG</span>
          <span>TER</span>
          <span>QUA</span>
          <span>QUI</span>
          <span>SEX</span>
          <span>SÁB</span>
          <span>DOM</span>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 flex-1 divide-x divide-y divide-[#e2e8f0] bg-white">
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
            });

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
                className={cn(
                  "p-2 sm:p-2.5 min-h-[95px] cursor-pointer transition-colors relative flex flex-col justify-between group",
                  isSelected
                    ? "bg-[#f0fdfa]/60 ring-2 ring-inset ring-[#0d9488]"
                    : "hover:bg-[#f8fafc]",
                  !isCurrentMonth && "opacity-35 bg-slate-50/70"
                )}
              >
                {/* Day number */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={cn(
                      "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition-colors",
                      isDayToday
                        ? "bg-[#0d9488] text-white shadow-xs font-black"
                        : isSelected
                        ? "bg-[#ccfbf1] text-[#0d9488] font-black"
                        : "text-slate-700 group-hover:text-slate-900"
                    )}
                  >
                    {format(day, "d")}
                  </span>

                  {(dayEvents.length > 0 || dayTasks.length > 0) && (
                    <div className="flex items-center gap-1">
                      {dayEvents.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-[#0d9488]" title="Eventos" />
                      )}
                      {dayTasks.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-slate-700" title="Prazos" />
                      )}
                    </div>
                  )}
                </div>

                {/* Day preview pills */}
                <div className="space-y-1 flex-1 overflow-hidden">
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
                        className="px-1.5 py-0.5 rounded text-[10.5px] font-bold border truncate cursor-pointer transition-transform hover:scale-[1.02]"
                        title={`Clica para editar: ${e.title}`}
                      >
                        {e.start_time && `${e.start_time} `}
                        {e.title}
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
      </div>

      {/* Coluna Direita: Detalhe do Dia Selecionado */}
      <div className="w-full lg:w-88 p-5 sm:p-6 flex flex-col bg-[#f8fafc] pt-2">
        <div className="pb-4 flex items-center justify-between border-b border-[#e2e8f0]">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 capitalize">
              {format(selectedDay, "EEEE, d 'de' MMMM", { locale: pt })}
            </h3>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              {selectedDayEvents.length} compromissos • {selectedDayTasks.length} prazos
            </p>
          </div>

          <button
            onClick={() => onAddEventOnDate(format(selectedDay, "yyyy-MM-dd"))}
            className="p-2 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white transition-all shadow-xs"
            title="Agendar neste dia"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Selected Day Agenda Items */}
        <div className="py-4 space-y-5 flex-1 overflow-y-auto">
          {/* Seção Eventos */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2.5">
              Compromissos & Reuniões
            </span>

            {selectedDayEvents.length === 0 ? (
              <p className="text-xs italic p-3 rounded-lg bg-white border border-[#e2e8f0] text-slate-400">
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
                        <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors truncate">
                          {evt.title}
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
                          <span className="truncate">{evt.business.name}</span>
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
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2.5">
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
                          <span className="truncate">{task.business.name}</span>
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
