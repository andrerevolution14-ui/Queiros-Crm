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
    <div className="bg-white rounded-2xl border border-[#eae5dc] shadow-sm overflow-hidden flex flex-col lg:flex-row min-h-[720px]">
      {/* Coluna Principal: Grelha do Calendário */}
      <div className="flex-1 flex flex-col border-b lg:border-b-0 lg:border-r border-[#eae5dc]">
        {/* Calendar Header Controls */}
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-b border-[#f0ece4] bg-[#fdfcf9]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-[#d97706] shadow-2xs">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#1c1917] capitalize">
              {format(currentDate, "MMMM 'de' yyyy", { locale: pt })}
            </h2>

            <button
              onClick={handleToday}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-[#fef3c7] text-[#92400e] border border-[#fde68a] hover:bg-[#fde68a] transition-colors"
            >
              Hoje
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl p-0.5 text-xs font-semibold bg-[#faf8f5] border border-[#ded8cd]">
              <button
                onClick={() => setViewMode("MONTH")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-colors",
                  viewMode === "MONTH"
                    ? "bg-white text-[#1c1917] font-bold shadow-2xs"
                    : "text-[#78716c] hover:text-[#1c1917]"
                )}
              >
                Mês
              </button>
              <button
                onClick={() => setViewMode("WEEK")}
                className={cn(
                  "px-3 py-1.5 rounded-lg transition-colors",
                  viewMode === "WEEK"
                    ? "bg-white text-[#1c1917] font-bold shadow-2xs"
                    : "text-[#78716c] hover:text-[#1c1917]"
                )}
              >
                Semana
              </button>
            </div>

            {/* Prev/Next buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrev}
                className="p-1.5 rounded-lg bg-[#faf8f5] border border-[#ded8cd] text-[#57534e] hover:bg-[#f0ece4] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                className="p-1.5 rounded-lg bg-[#faf8f5] border border-[#ded8cd] text-[#57534e] hover:bg-[#f0ece4] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 text-xs font-bold text-center py-2.5 tracking-wider bg-[#faf8f5] border-b border-[#eae5dc] text-[#8c827a]">
          <span>SEG</span>
          <span>TER</span>
          <span>QUA</span>
          <span>QUI</span>
          <span>SEX</span>
          <span>SÁB</span>
          <span>DOM</span>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 flex-1 divide-x divide-y divide-[#f0ece4] bg-white">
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
                    ? "bg-[#fef9ee] ring-2 ring-inset ring-[#d97706]/40"
                    : "hover:bg-[#faf8f5]",
                  !isCurrentMonth && "opacity-35 bg-[#fcfbf9]"
                )}
              >
                {/* Day number */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={cn(
                      "text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition-colors",
                      isDayToday
                        ? "bg-[#d97706] text-white shadow-2xs font-extrabold"
                        : isSelected
                        ? "bg-[#fef3c7] text-[#92400e]"
                        : "text-[#57534e] group-hover:text-[#1c1917]"
                    )}
                  >
                    {format(day, "d")}
                  </span>

                  {(dayEvents.length > 0 || dayTasks.length > 0) && (
                    <div className="flex items-center gap-1">
                      {dayEvents.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-[#d97706]" title="Eventos" />
                      )}
                      {dayTasks.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-sky-500" title="Prazos" />
                      )}
                    </div>
                  )}
                </div>

                {/* Day preview pills */}
                <div className="space-y-1 flex-1 overflow-hidden">
                  {dayEvents.slice(0, 2).map((e) => (
                    <div
                      key={e.id}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onEditEvent?.(e);
                      }}
                      className="px-1.5 py-0.5 rounded text-[10.5px] font-semibold bg-[#fef3c7] hover:bg-[#fde68a] text-[#92400e] border border-[#fde68a] truncate cursor-pointer transition-colors"
                      title={`Clica para editar: ${e.title}`}
                    >
                      {e.start_time && `${e.start_time} `}
                      {e.title}
                    </div>
                  ))}

                  {dayTasks.slice(0, 2).map((t) => (
                    <div
                      key={t.id}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onEditTask?.(t);
                      }}
                      className="px-1.5 py-0.5 rounded text-[10.5px] font-semibold bg-[#f0f9ff] hover:bg-[#e0f2fe] text-[#0369a1] border border-[#bae6fd] truncate cursor-pointer transition-colors"
                      title={`Clica para editar tarefa: ${t.title}`}
                    >
                      {t.title}
                    </div>
                  ))}

                  {dayEvents.length + dayTasks.length > 4 && (
                    <span className="text-[10px] font-semibold text-[#8c827a] block pl-0.5">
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
      <div className="w-full lg:w-88 p-5 sm:p-6 flex flex-col bg-[#faf8f5]">
        <div className="pb-4 flex items-center justify-between border-b border-[#eae5dc]">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#1c1917] capitalize">
              {format(selectedDay, "EEEE, d 'de' MMMM", { locale: pt })}
            </h3>
            <p className="text-xs font-medium text-[#78716c] mt-0.5">
              {selectedDayEvents.length} compromissos • {selectedDayTasks.length} prazos
            </p>
          </div>

          <button
            onClick={() => onAddEventOnDate(format(selectedDay, "yyyy-MM-dd"))}
            className="p-2 rounded-xl bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#b45309] hover:to-[#d97706] text-white transition-all shadow-xs"
            title="Agendar neste dia"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Day Agenda Items */}
        <div className="py-4 space-y-5 flex-1 overflow-y-auto">
          {/* Seção Eventos */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8c827a] block mb-2.5">
              Compromissos & Reuniões
            </span>

            {selectedDayEvents.length === 0 ? (
              <p className="text-xs italic p-3 rounded-xl bg-white border border-[#eae5dc] text-[#8c827a]">
                Sem eventos marcados para este dia.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayEvents.map((evt) => (
                  <div
                    key={evt.id}
                    onClick={() => onEditEvent?.(evt)}
                    className="p-3.5 rounded-xl bg-white border border-[#eae5dc] hover:border-[#d97706]/50 hover:shadow-xs cursor-pointer transition-all space-y-1.5 shadow-2xs group"
                    title="Clica para editar compromisso"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="text-xs sm:text-sm font-bold text-[#1c1917] group-hover:text-[#b45309] transition-colors truncate">
                        {evt.title}
                      </div>
                      <span className="text-[10px] font-semibold text-[#a8a29e] opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        Editar ✎
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#78716c]">
                      <Clock className="w-3.5 h-3.5 text-[#d97706]" />
                      <span className="font-semibold text-[#1c1917]">
                        {evt.start_time
                          ? `${evt.start_time}${evt.end_time ? ` - ${evt.end_time}` : ""}`
                          : "Dia inteiro"}
                      </span>
                      <span>•</span>
                      <span>{EVENT_TYPE_LABELS[evt.type] || evt.type}</span>
                    </div>

                    {evt.business && (
                      <div className="flex items-center gap-1.5 pt-1 text-xs font-semibold text-[#57534e]">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: evt.business.color_code }}
                        />
                        <span>{evt.business.name}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seção Prazos de Tarefas */}
          <div className="pt-2 border-t border-[#eae5dc]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8c827a] block mb-2.5">
              Prazos de Entrega / Ação
            </span>

            {selectedDayTasks.length === 0 ? (
              <p className="text-xs italic p-3 rounded-xl bg-white border border-[#eae5dc] text-[#8c827a]">
                Nenhum prazo a vencer neste dia.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayTasks.map((task) => {
                  const style = PRIORITY_STYLES[task.priority];
                  return (
                    <div
                      key={task.id}
                      onClick={() => onEditTask?.(task)}
                      className="p-3.5 rounded-xl bg-white border border-[#eae5dc] hover:border-[#d97706]/50 hover:shadow-xs cursor-pointer transition-all space-y-1 shadow-2xs group"
                      title="Clica para editar tarefa"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#1c1917] group-hover:text-[#b45309] transition-colors truncate">
                          {task.title}
                        </span>
                        <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold shrink-0", style.badge)}>
                          {style.label}
                        </span>
                      </div>

                      {task.business && (
                        <div className="flex items-center gap-1.5 text-xs text-[#78716c]">
                          <span
                            className="w-2 h-2 rounded-full"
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
