"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { useCRM } from "@/components/layout/crm-shell";
import { Task, TaskStatus } from "@/lib/types";
import { api } from "@/lib/api-client";
import { PRIORITY_STYLES } from "@/lib/constants";
import { Plus, CheckCircle2, Circle, Search, Trash2, Edit2, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { isTaskDueToday, isTaskOverdue } from "@/lib/task-utils";
import { format, isTomorrow } from "date-fns";
import { pt } from "date-fns/locale";

function fmtDue(d?: string | Date | null) {
  if (!d) return null;
  const date = new Date(d);
  if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
  if (isTomorrow(date)) return { text: "Amanhã", isToday: false, isOverdue: false };
  return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: isTaskOverdue(date) };
}

export default function TasksPage() {
  const { businesses, openNewTaskModal, openEditTaskModal, openMobileMenu, onOpenCommandBar } = useCRM();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterBizId, setFilterBizId] = useState("ALL");
  const [search, setSearch] = useState("");
  const [showDone, setShowDone] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setTasks(await api.getTasks());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
    const h = () => loadTasks();
    window.addEventListener("crm:data-changed", h);
    return () => window.removeEventListener("crm:data-changed", h);
  }, [loadTasks]);

  const handleToggle = async (task: Task) => {
    const next: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    try {
      await api.updateTask(task.id, { status: next });
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadTasks();
    }
  };

  const handleDelete = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.deleteTask(id);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadTasks();
    }
  };

  const filtered = tasks
    .filter((t) => filterBizId === "ALL" || t.business_id === filterBizId)
    .filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()));

  const pending = filtered.filter((t) => t.status !== "DONE");
  const done = filtered.filter((t) => t.status === "DONE");
  const displayed = showDone ? filtered : pending;

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#09090b] text-[#f4f4f6] min-h-screen">
      <Header
        title="Tarefas Executivas"
        subtitle="Gestão centralizada de pendências de todos os negócios — 1 clique para concluir"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal()}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-4">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-2xl bg-[#121215] border border-[#222226] shadow-sm">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717a]" />
            <input
              type="text"
              placeholder="Pesquisar tarefas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-3 rounded-xl text-xs sm:text-sm font-medium focus:outline-none bg-[#18181c] border border-[#27272a] text-[#f4f4f6] placeholder:text-[#71717a] focus:border-[#f59e0b]"
            />
          </div>

          {/* Business filter */}
          <select
            value={filterBizId}
            onChange={(e) => setFilterBizId(e.target.value)}
            className="h-10 px-3.5 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer bg-[#18181c] border border-[#27272a] text-[#f4f4f6]"
          >
            <option value="ALL" className="bg-[#18181c] text-[#f4f4f6]">Todos os negócios</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#18181c] text-[#f4f4f6]">
                {b.name}
              </option>
            ))}
          </select>

          {/* New Task */}
          <button
            onClick={() => openNewTaskModal(filterBizId === "ALL" ? undefined : filterBizId)}
            className="h-10 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#b45309] hover:to-[#d97706] text-white shadow-md active:scale-98 transition-all"
          >
            <Plus className="w-4 h-4" />
            Nova Tarefa
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#a1a1aa] rounded-2xl bg-[#121215] border border-[#222226]">
            A carregar tarefas...
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden bg-[#121215] border border-[#222226] shadow-sm">
            {/* Header */}
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#222226] bg-[#141418]">
              <div>
                <span className="text-sm font-bold text-[#f4f4f6]">
                  Lista de Tarefas
                </span>
                <span className="text-xs ml-2 text-[#a1a1aa]">
                  {pending.length} por fazer · {done.length} feitas
                </span>
              </div>
              {done.length > 0 && (
                <button
                  onClick={() => setShowDone((v) => !v)}
                  className="text-xs font-semibold text-[#a1a1aa] hover:text-[#f4f4f6] transition-colors"
                >
                  {showDone ? "Ocultar concluídas" : `Ver ${done.length} concluídas`}
                </button>
              )}
            </div>

            {/* Task rows */}
            {displayed.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#71717a]">
                {pending.length === 0
                  ? "Tudo feito! ✓ Clica em 'Ver concluídas' para rever o histórico."
                  : "Nenhuma tarefa encontrada."}
              </div>
            ) : (
              <div className="divide-y divide-[#222226]">
                {displayed.map((task) => {
                  const isDone = task.status === "DONE";
                  const ps = PRIORITY_STYLES[task.priority];
                  const due = fmtDue(task.due_date);
                  const biz = businesses.find((b) => b.id === task.business_id);

                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "group flex items-center gap-3.5 px-5 py-3.5 transition-colors",
                        isDone ? "bg-[#0e0e12] opacity-50" : "hover:bg-[#18181c]"
                      )}
                    >
                      {/* Toggle */}
                      <button
                        onClick={() => handleToggle(task)}
                        className="shrink-0 transition-transform active:scale-75"
                        title={isDone ? "Marcar como não feita" : "Marcar como feita"}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-950" />
                        ) : (
                          <Circle className="w-5 h-5 text-[#3f3f46] hover:text-[#f59e0b] transition-colors" />
                        )}
                      </button>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "text-[13.5px] font-semibold text-[#f4f4f6] block",
                            isDone && "line-through text-[#71717a]"
                          )}
                        >
                          {task.title}
                        </span>
                        {task.description && !isDone && (
                          <p className="text-[11px] mt-0.5 text-[#a1a1aa] line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-2 shrink-0">
                        {biz && (
                          <span className="flex items-center gap-1.5 text-xs font-semibold hidden sm:flex px-2 py-0.5 rounded-md bg-[#18181c] border border-[#27272a] text-[#d4d4d8]">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: biz.color_code }} />
                            <span className="max-w-[120px] truncate">{biz.name.split(" ")[0]}</span>
                          </span>
                        )}

                        <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold", ps.badge)}>
                          {ps.label}
                        </span>

                        {due && !isDone && (
                          <span
                            className={cn(
                              "flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded",
                              due.isOverdue
                                ? "bg-rose-950 text-rose-300 border border-rose-800"
                                : due.isToday
                                ? "bg-amber-950 text-amber-300 border border-amber-800"
                                : "bg-[#27272a] text-[#a1a1aa] border border-[#3f3f46]"
                            )}
                          >
                            {due.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-400" /> : <Clock className="w-3 h-3 text-[#f59e0b]" />}
                            <span>{due.text}</span>
                          </span>
                        )}

                        <button
                          onClick={() => openEditTaskModal(task)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#27272a] text-[#a1a1aa]"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#f59e0b]" />
                        </button>
                        <button
                          onClick={() => handleDelete(task.id)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-950/40 text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
