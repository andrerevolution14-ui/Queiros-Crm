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
    <div className="bg-[#121215] rounded-2xl border border-[#222226] shadow-md overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#222226] bg-[#141418]">
        <div>
          <h2 className="text-[15px] font-bold text-[#f4f4f6]">{title}</h2>
          <p className="text-xs text-[#a1a1aa] mt-0.5">{subtitle}</p>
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
              className="h-8.5 pl-9 pr-3 rounded-xl text-xs font-medium focus:outline-none w-40 sm:w-48 bg-[#18181c] border border-[#27272a] text-[#f4f4f6] placeholder:text-[#71717a] focus:border-amber-500"
            />
          </div>

          {/* Business Filter */}
          {!hideBusinessFilter && (
            <div className="relative">
              <select
                value={selectedBusiness}
                onChange={(e) => setSelectedBusiness(e.target.value)}
                className="h-8.5 pl-3 pr-7 rounded-xl text-xs font-semibold focus:outline-none appearance-none cursor-pointer bg-[#18181c] border border-[#27272a] text-[#d4d4d8]"
              >
                <option value="ALL">Todos os Negócios</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#18181c] text-[#f4f4f6]">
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
                ? "bg-amber-950/40 text-amber-300 border border-amber-800/40"
                : "bg-[#18181c] text-[#a1a1aa] border border-[#27272a] hover:text-[#f4f4f6]"
            )}
          >
            {showDone ? "Ocultar Concluídas" : "Ver Concluídas"}
          </button>
        </div>
      </div>

      {/* Task list rows */}
      <div className="divide-y divide-[#222226]">
        {filteredTasks.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-9 h-9 mx-auto mb-2 text-amber-400 opacity-30" />
            <p className="text-sm font-semibold text-[#d4d4d8]">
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
                  isDone ? "bg-[#141418]/60 opacity-60" : "hover:bg-[#18181c]"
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
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-950" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#3f3f46] hover:text-amber-400 transition-colors" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "text-[13.5px] font-semibold text-[#f4f4f6] block",
                          isDone && "line-through text-[#71717a]"
                        )}
                      >
                        {task.title}
                      </span>

                      {/* Business Badge */}
                      {task.business && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#1c1c22] border border-[#27272a] text-[#d4d4d8] shrink-0">
                          <span
                            className="w-2 h-2 rounded-full shadow-xs"
                            style={{ backgroundColor: task.business.color_code }}
                          />
                          <span className="truncate max-w-[140px]">{task.business.name}</span>
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-[11px] line-clamp-1 mt-0.5 text-[#a1a1aa]">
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
                          ? "bg-rose-950/40 text-rose-300 border border-rose-800/40"
                          : dueInfo.isToday
                          ? "bg-amber-950/40 text-amber-300 border border-amber-800/40"
                          : "bg-[#1c1c22] text-[#d4d4d8] border border-[#27272a]"
                      )}
                    >
                      {dueInfo.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-400" /> : <Clock className="w-3 h-3 text-amber-400" />}
                      <span>{dueInfo.text}</span>
                    </div>
                  )}

                  {/* Context Menu Button */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveMenuTaskId(activeMenuTaskId === task.id ? null : task.id)}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#27272a] text-[#a1a1aa]"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {activeMenuTaskId === task.id && (
                      <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-[#18181c] border border-[#27272a] py-1 shadow-xl">
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onEditTask(task);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#f4f4f6] hover:bg-[#27272a] flex items-center gap-2"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Editar</span>
                        </button>
                        <button
                          onClick={() => {
                            setActiveMenuTaskId(null);
                            onDeleteTask(task.id);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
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
