"use client";

import { useState } from "react";
import { Task, Business } from "@/lib/types";
import { PRIORITY_STYLES, STATUS_LABELS } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue } from "@/lib/task-utils";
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
  activeBusinessId,
}: GlobalTaskListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<string>(activeBusinessId || "ALL");
  const [showDone, setShowDone] = useState(false);
  const [activeMenuTaskId, setActiveMenuTaskId] = useState<string | null>(null);

  const filteredTasks = tasks.filter((t) => {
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
    <div className="bg-white rounded-2xl border border-[#e4e4e7] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#f4f4f5] bg-white">
        <div>
          <h2 className="text-[15px] font-bold text-[#09090b]">{title}</h2>
          <p className="text-xs text-[#71717a] mt-0.5">{subtitle}</p>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#71717a]" />
            <input
              type="text"
              placeholder="Pesquisar tarefas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8.5 pl-9 pr-3 rounded-xl text-xs font-medium focus:outline-none w-40 sm:w-48 bg-[#f4f4f5] border border-[#e4e4e7] text-[#09090b] placeholder:text-[#71717a] focus:border-[#d97706]"
            />
          </div>

          {/* Business Filter */}
          {!hideBusinessFilter && (
            <div className="relative">
              <select
                value={selectedBusiness}
                onChange={(e) => setSelectedBusiness(e.target.value)}
                className="h-8.5 pl-3 pr-7 rounded-xl text-xs font-semibold focus:outline-none appearance-none cursor-pointer bg-[#f4f4f5] border border-[#e4e4e7] text-[#52525b]"
              >
                <option value="ALL">Todos os Negócios</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white text-[#09090b]">
                    {b.name}
                  </option>
                ))}
              </select>
              <Filter className="w-3.5 h-3.5 absolute right-2.5 top-2.5 pointer-events-none text-[#71717a]" />
            </div>
          )}

          {/* Toggle Show Done */}
          <button
            onClick={() => setShowDone(!showDone)}
            className={cn(
              "h-8.5 px-3 rounded-xl text-xs font-semibold transition-colors",
              showDone
                ? "bg-amber-50 text-[#d97706] border border-amber-200"
                : "bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7] hover:text-[#09090b]"
            )}
          >
            {showDone ? "Ocultar Concluídas" : "Ver Concluídas"}
          </button>
        </div>
      </div>

      {/* Task list rows */}
      <div className="divide-y divide-[#f4f4f5]">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-9 h-9 mx-auto mb-2 text-[#d97706] opacity-30" />
            <p className="text-sm font-semibold text-[#52525b]">
              Nenhuma tarefa pendente encontrada.
            </p>
            <p className="text-xs text-[#71717a] mt-1">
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
                  isDone ? "bg-[#f4f4f5]/60 opacity-60" : "hover:bg-[#f8fafc]"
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
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-300 hover:text-[#d97706] transition-colors" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "text-[13.5px] font-semibold text-[#09090b] block",
                          isDone && "line-through text-[#71717a]"
                        )}
                      >
                        {task.title}
                      </span>

                      {/* Business Badge */}
                      {task.business && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#f4f4f5] border border-[#e4e4e7] text-[#52525b] shrink-0">
                          <span
                            className="w-2 h-2 rounded-full shadow-2xs"
                            style={{ backgroundColor: task.business.color_code }}
                          />
                          <span className="truncate max-w-[140px]">{task.business.name}</span>
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-[11px] line-clamp-1 mt-0.5 text-[#71717a]">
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
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]"
                      )}
                    >
                      {dueInfo.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-600" /> : <Clock className="w-3 h-3 text-[#d97706]" />}
                      <span>{dueInfo.text}</span>
                    </div>
                  )}

                  {/* Context Menu Button */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveMenuTaskId(activeMenuTaskId === task.id ? null : task.id)}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#f4f4f5] text-[#71717a]"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {activeMenuTaskId === task.id && (
                      <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-white border border-[#e4e4e7] py-1 shadow-xl">
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onEditTask(task);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#09090b] hover:bg-[#f4f4f5] flex items-center gap-2"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#d97706]" />
                          <span>Editar</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onDeleteTask(task.id);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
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
