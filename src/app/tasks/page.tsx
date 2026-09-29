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
    <div className="flex-1 flex flex-col min-w-0 bg-black text-white min-h-screen">
      <Header
        title="Tarefas Executivas"
        subtitle="Gestão centralizada de pendências de todos os negócios — 1 clique para concluir"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal()}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-4">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-2xl bg-[#0d0d12] border border-[#1f1f26] shadow-md">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#71717a]" />
            <input
              type="text"
              placeholder="Pesquisar tarefas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-3 rounded-xl text-xs sm:text-sm font-medium focus:outline-none bg-[#141419] border border-[#272732] text-white placeholder:text-[#71717a] focus:border-[#f59e0b]"
            />
          </div>

          {/* Business filter */}
          <select
            value={filterBizId}
            onChange={(e) => setFilterBizId(e.target.value)}
            className="h-10 px-3.5 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer bg-[#141419] border border-[#272732] text-white focus:border-[#f59e0b]"
          >
            <option value="ALL" className="bg-[#141419] text-white">Todos os negócios</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#141419] text-white">
                {b.name}
              </option>
            ))}
          </select>

          {/* New Task */}
          <button
            onClick={() => openNewTaskModal(filterBizId === "ALL" ? undefined : filterBizId)}
            className="h-10 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap bg-[#f59e0b] hover:bg-[#ea580c] text-black shadow-sm active:scale-98 transition-all border border-[#f59e0b]"
          >
            <Plus className="w-4 h-4 text-black stroke-[3]" />
            Nova Tarefa
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#a1a1aa] rounded-2xl bg-[#0d0d12] border border-[#1f1f26]">
            A carregar tarefas...
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden bg-[#0d0d12] border border-[#1f1f26] shadow-md">
            {/* Header */}
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#1f1f26] bg-[#0d0d12]">
              <div>
                <span className="text-sm font-bold text-white">
                  Lista de Tarefas
                </span>
                <span className="text-xs ml-2 text-[#a1a1aa]">
                  {pending.length} por fazer · {done.length} feitas
                </span>
              </div>
              {done.length > 0 && (
                <button
                  onClick={() => setShowDone((v) => !v)}
                  className="text-xs font-semibold text-[#f59e0b] hover:underline transition-colors"
                >
                  {showDone ? "Ocultar concluídas" : `Ver ${done.length} concluídas`}
                </button>
              )}
            </div>

            {/* Task rows */}
            {displayed.length === 0 ? (
              <div className="py-16 text-center text-xs text-[#a1a1aa]">
                {pending.length === 0
                  ? "Tudo feito! ✓ Clica em 'Ver concluídas' para rever o histórico."
                  : "Nenhuma tarefa encontrada."}
              </div>
            ) : (
              <div className="divide-y divide-[#1f1f26]">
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
                        isDone ? "bg-[#141419]/40 opacity-50" : "hover:bg-[#141419]"
                      )}
                    >
                      {/* Toggle */}
                      <button
                        onClick={() => handleToggle(task)}
                        className="shrink-0 transition-transform active:scale-75"
                        title={isDone ? "Marcar como não feita" : "Marcar como feita"}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-[#f59e0b] fill-[#2a1705]" />
                        ) : (
                          <Circle className="w-5 h-5 text-zinc-600 hover:text-[#f59e0b] transition-colors" />
                        )}
                      </button>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "text-[13.5px] font-semibold text-white block",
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
                          <span className="flex items-center gap-1.5 text-xs font-semibold hidden sm:flex px-2 py-0.5 rounded-md bg-[#141419] border border-[#272732] text-[#a1a1aa]">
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
                                ? "bg-[#2a1705] text-[#ea580c] border border-[#ea580c]/50"
                                : due.isToday
                                ? "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/50"
                                : "bg-[#141419] text-[#a1a1aa] border border-[#272732]"
                            )}
                          >
                            {due.isOverdue ? <AlertCircle className="w-3 h-3 text-[#ea580c]" /> : <Clock className="w-3 h-3 text-[#f59e0b]" />}
                            <span>{due.text}</span>
                          </span>
                        )}

                        <button
                          onClick={() => openEditTaskModal(task)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b]"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#f59e0b]" />
                        </button>
                        <button
                          onClick={() => handleDelete(task.id)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#2a1705] text-[#ea580c]"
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
