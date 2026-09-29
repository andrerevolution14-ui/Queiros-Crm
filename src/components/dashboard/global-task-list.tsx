"use client";

import { useState } from "react";
import { Task, Business } from "@/lib/types";
import { PRIORITY_STYLES, STATUS_LABELS } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue, sortTasksByPriorityAndDueDate } from "@/lib/task-utils";
import { format, isTomorrow } from "date-fns";
import { pt } from "date-fns/locale";
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  MoreVertical,
  Trash2,
  Edit2,
  Search,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GlobalTaskListProps {
  tasks: Task[];
  businesses: Business[];
  onToggleStatus: (task: Task) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  title?: string;
  subtitle?: string;
  hideBusinessFilter?: boolean;
  hideHeader?: boolean;
  activeBusinessId?: string;
}

export function GlobalTaskList({
  tasks,
  businesses,
  onToggleStatus,
  onEditTask,
  onDeleteTask,
  title = "Tarefas Prioritárias",
  subtitle = "Ordenadas estritamente por Prioridade e Data Limite",
  hideBusinessFilter = false,
  hideHeader = false,
  activeBusinessId,
}: GlobalTaskListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<string>(activeBusinessId || "ALL");
  const [showDone, setShowDone] = useState(false);
  const [activeMenuTaskId, setActiveMenuTaskId] = useState<string | null>(null);

  const sortedTasks = sortTasksByPriorityAndDueDate(tasks);

  const filteredTasks = sortedTasks.filter((t) => {
    if (!showDone && t.status === "DONE") return false;
    if (selectedBusiness !== "ALL" && t.business_id !== selectedBusiness) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchBiz = t.business?.name.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchBiz) return false;
    }

    return true;
  });

  const formatDueDate = (dateStr?: string | Date | null) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    if (isTaskDueToday(date)) {
      return { text: "Hoje", isToday: true, isOverdue: false };
    }
    if (isTomorrow(date)) {
      return { text: "Amanhã", isToday: false, isOverdue: false };
    }
    const overdue = isTaskOverdue(date);
    return {
      text: format(date, "dd MMM", { locale: pt }),
      isToday: false,
      isOverdue: overdue,
    };
  };

  return (
    <div className="luxury-card rounded-2xl overflow-hidden text-slate-900 relative">
      {/* Accent header line */}
      <div className="h-1 w-full bg-gradient-to-r from-slate-900 via-teal-600 to-slate-900 absolute top-0 left-0" />

      {/* Header (optional based on hideHeader) */}
      <div className={cn(
        "p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 bg-white pt-5",
        hideHeader && "justify-end py-3"
      )}>
        {!hideHeader && (
          <div>
            <h2 className="text-[15px] font-bold text-slate-900 tracking-tight">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        )}

        {/* Filters and Search Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar tarefas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8.5 pl-9 pr-3 rounded-lg text-xs font-medium focus:outline-none w-40 sm:w-48 bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white transition-colors"
            />
          </div>

          {/* Business Filter */}
          {!hideBusinessFilter && (
            <div className="relative">
              <select
                value={selectedBusiness}
                onChange={(e) => setSelectedBusiness(e.target.value)}
                className="h-8.5 pl-3 pr-7 rounded-lg text-xs font-medium focus:outline-none appearance-none cursor-pointer bg-slate-50 border border-slate-200 text-slate-700 focus:border-teal-600 focus:bg-white transition-colors"
              >
                <option value="ALL" className="bg-white text-slate-900">Todos os Negócios</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white text-slate-900">
                    {b.name}
                  </option>
                ))}
              </select>
              <Filter className="w-3.5 h-3.5 absolute right-2.5 top-2.5 pointer-events-none text-slate-400" />
            </div>
          )}

          {/* Toggle Show Done */}
          <button
            onClick={() => setShowDone(!showDone)}
            className={cn(
              "h-8.5 px-3 rounded-lg text-xs font-medium transition-colors",
              showDone
                ? "bg-teal-50 text-teal-700 border border-teal-200"
                : "bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300"
            )}
          >
            {showDone ? "Ocultar Concluídas" : "Ver Concluídas"}
          </button>
        </div>
      </div>

      {/* Task list rows */}
      <div className="divide-y divide-slate-100">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-9 h-9 mx-auto mb-2 text-[#0d9488] opacity-40" />
            <p className="text-sm font-bold text-slate-700">
              Nenhuma tarefa pendente encontrada.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Todas as prioridades estão em dia ou os filtros aplicados não retornaram resultados.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const priorityStyle = PRIORITY_STYLES[task.priority];
            const dueInfo = formatDueDate(task.due_date);
            const isDone = task.status === "DONE";

            return (
              <div
                key={task.id}
                className={cn(
                  "px-4 py-3 sm:px-5 flex items-start sm:items-center justify-between gap-3 group transition-colors",
                  isDone ? "bg-[#f8fafc]/50 opacity-50" : "hover:bg-[#f8fafc]"
                )}
              >
                {/* Checkbox and title */}
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => onToggleStatus(task)}
                    className="mt-0.5 sm:mt-0 shrink-0 transition-transform active:scale-75"
                    title={isDone ? "Marcar como a fazer" : "Marcar como concluída"}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0d9488]" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-400 hover:text-[#0d9488] transition-colors" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "text-[13.5px] font-semibold text-slate-900 block",
                          isDone && "line-through text-slate-400"
                        )}
                      >
                        {task.title}
                      </span>

                      {/* Business Badge */}
                      {task.business && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#f8fafc] border border-[#e2e8f0] text-slate-600 shrink-0">
                          <span
                            className="w-2 h-2 rounded-full shadow-2xs"
                            style={{ backgroundColor: task.business.color_code }}
                          />
                          <span className="truncate max-w-[140px]">{task.business.name}</span>
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-[11px] line-clamp-1 mt-0.5 text-slate-500">
                        {task.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Priority, Due Date & Actions */}
                <div className="flex items-center gap-2.5 shrink-0">
                  {/* Priority Tag */}
                  <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold", priorityStyle.badge)}>
                    {priorityStyle.label}
                  </span>

                    {/* Due Date Indicator */}
                    {dueInfo && !isDone && (
                      <div
                        className={cn(
                          "flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded",
                          dueInfo.isOverdue
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : dueInfo.isToday
                            ? "bg-teal-50 text-teal-800 border border-teal-200"
                            : "bg-slate-50 text-slate-600 border border-slate-200"
                        )}
                      >
                        {dueInfo.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-600" /> : <Clock className="w-3 h-3 text-slate-500" />}
                        <span>{dueInfo.text}</span>
                      </div>
                    )}

                  {/* Context Menu Button */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveMenuTaskId(activeMenuTaskId === task.id ? null : task.id)}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-200 text-slate-500"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {activeMenuTaskId === task.id && (
                      <div className="absolute right-0 top-7 z-30 w-32 rounded-lg bg-white border border-[#e2e8f0] py-1 shadow-xl">
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onEditTask(task);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-[#f8fafc] hover:text-[#0d9488] flex items-center gap-2"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#0d9488]" />
                          <span>Editar</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onDeleteTask(task.id);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
