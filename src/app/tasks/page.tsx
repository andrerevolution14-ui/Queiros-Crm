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
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Tarefas Executivas"
        subtitle="Gestão centralizada de pendências de todos os negócios — 1 clique para concluir"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal()}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-4">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 rounded-xl bg-white border border-[#e2e8f0] shadow-xs">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar tarefas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none bg-[#f8fafc] border border-[#cbd5e1] text-slate-900 placeholder:text-slate-400 focus:border-[#0d9488]"
            />
          </div>

          {/* Business filter */}
          <select
            value={filterBizId}
            onChange={(e) => setFilterBizId(e.target.value)}
            className="h-10 px-3.5 rounded-lg text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer bg-[#f8fafc] border border-[#cbd5e1] text-slate-800 focus:border-[#0d9488]"
          >
            <option value="ALL" className="bg-white text-slate-900">Todos os negócios</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id} className="bg-white text-slate-900">
                {b.name}
              </option>
            ))}
          </select>

          {/* New Task */}
          <button
            onClick={() => openNewTaskModal(filterBizId === "ALL" ? undefined : filterBizId)}
            className="h-10 px-4 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap bg-[#0d9488] hover:bg-[#0f766e] text-white shadow-xs active:scale-98 transition-all border border-[#0d9488]"
          >
            <Plus className="w-4 h-4 text-white stroke-[3]" />
            Nova Tarefa
          </button>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500 rounded-xl bg-white border border-[#e2e8f0]">
            A carregar tarefas...
          </div>
        ) : (
          <div className="rounded-xl overflow-hidden bg-white border border-[#e2e8f0] shadow-xs relative">
            {/* Straight accent header line */}
            <div className="h-1.5 w-full bg-[#0d9488] absolute top-0 left-0" />

            {/* Header */}
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#e2e8f0] bg-white pt-5">
              <div>
                <span className="text-sm font-extrabold text-[#0f172a]">
                  Lista de Tarefas
                </span>
                <span className="text-xs ml-2 text-slate-500">
                  {pending.length} por fazer · {done.length} feitas
                </span>
              </div>
              {done.length > 0 && (
                <button
                  onClick={() => setShowDone((v) => !v)}
                  className="text-xs font-semibold text-[#0d9488] hover:underline transition-colors"
                >
                  {showDone ? "Ocultar concluídas" : `Ver ${done.length} concluídas`}
                </button>
              )}
            </div>

            {/* Task rows */}
            {displayed.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                {pending.length === 0
                  ? "Tudo feito! ✓ Clica em 'Ver concluídas' para rever o histórico."
                  : "Nenhuma tarefa encontrada."}
              </div>
            ) : (
              <div className="divide-y divide-[#e2e8f0]">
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
                        isDone ? "bg-[#f8fafc]/50 opacity-50" : "hover:bg-[#f8fafc]"
                      )}
                    >
                      {/* Toggle */}
                      <button
                        onClick={() => handleToggle(task)}
                        className="shrink-0 transition-transform active:scale-75"
                        title={isDone ? "Marcar como não feita" : "Marcar como feita"}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-[#0d9488]" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 hover:text-[#0d9488] transition-colors" />
                        )}
                      </button>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "text-[13.5px] font-semibold text-slate-900 block",
                            isDone && "line-through text-slate-400"
                          )}
                        >
                          {task.title}
                        </span>
                        {task.description && !isDone && (
                          <p className="text-[11px] mt-0.5 text-slate-500 line-clamp-1">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-2 shrink-0">
                        {biz && (
                          <span className="flex items-center gap-1.5 text-xs font-semibold hidden sm:flex px-2 py-0.5 rounded-md bg-[#f8fafc] border border-[#e2e8f0] text-slate-600">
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
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : due.isToday
                                ? "bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]"
                                : "bg-white text-slate-600 border border-[#e2e8f0]"
                            )}
                          >
                            {due.isOverdue ? <AlertCircle className="w-3 h-3 text-[#0d9488]" /> : <Clock className="w-3 h-3 text-[#0d9488]" />}
                            <span>{due.text}</span>
                          </span>
                        )}

                        <button
                          onClick={() => openEditTaskModal(task)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-200 text-slate-500 hover:text-[#0d9488]"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#0d9488]" />
                        </button>
                        <button
                          onClick={() => handleDelete(task.id)}
                          className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 text-red-600"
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
