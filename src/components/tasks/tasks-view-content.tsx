"use client";

import { useState } from "react";
import { Header } from "@/components/layout/header";
import { useCRM } from "@/components/layout/crm-shell";
import { Task } from "@/lib/types";
import { PRIORITY_STYLES } from "@/lib/constants";
import {
  Plus, CheckCircle2, Circle, Search, Trash2, Edit2,
  Clock, AlertCircle, Flame, Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isTaskDueToday, isTaskOverdue, sortTasksByPriorityAndDueDate } from "@/lib/task-utils";
import { format, isTomorrow } from "date-fns";
import { pt } from "date-fns/locale";
import { useEffect } from "react";

function fmtDue(d?: string | Date | null, isMounted?: boolean) {
  if (!d) return null;
  try {
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    if (isMounted) {
      if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
      if (isTomorrow(date)) return { text: "Amanhã", isToday: false, isOverdue: false };
      return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: isTaskOverdue(date) };
    }
    return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: false };
  } catch {
    return null;
  }
}

function fmtCreated(d?: string | Date | null) {
  if (!d) return null;
  try {
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    return format(date, "dd MMM", { locale: pt });
  } catch {
    return null;
  }
}

export function TasksViewContent() {
  const {
    businesses,
    tasks,
    isLoading,
    toggleTask,
    deleteTask,
    openNewTaskModal,
    openEditTaskModal,
    openMobileMenu,
    onOpenCommandBar,
  } = useCRM();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [filterBizId, setFilterBizId] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activeListTab, setActiveListTab] = useState<"PENDING" | "DONE">("PENDING");

  const handleToggle = (task: Task) => toggleTask(task);
  const handleDelete = (id: string) => deleteTask(id);

  // Ordenação estrita: prioridade mais alta primeiro (Urgente -> Alta -> Média -> Baixa)
  const sortedTasks = sortTasksByPriorityAndDueDate(tasks);

  const filtered = sortedTasks
    .filter((t) => {
      if (filterBizId === "ALL") return true;
      if (filterBizId === "GENERAL") return !t.business_id;
      return t.business_id === filterBizId;
    })
    .filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase()));

  const pending = filtered.filter((t) => t.status !== "DONE");
  const done = filtered.filter((t) => t.status === "DONE");
  const displayed = activeListTab === "DONE" ? done : pending;

  // Global KPIs
  const allPending = tasks.filter((t) => t.status !== "DONE");
  const allUrgent = tasks.filter((t) => t.status !== "DONE" && (t.priority === "URGENT" || t.priority === "HIGH"));
  const allDone = tasks.filter((t) => t.status === "DONE");

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Tarefas Executivas"
        subtitle="Gestão centralizada de pendências de todas as frentes — 1 clique para concluir"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal(filterBizId === "ALL" ? undefined : filterBizId)}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-3 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-4 sm:space-y-6">
        {/* ─── Executive Metric KPI Cards ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-gradient-to-r from-amber-500 to-orange-500 absolute top-0 left-0" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Tarefas Ativas</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-amber-900">
                {isLoading ? "..." : allPending.length}
              </span>
              <span className="text-xs font-semibold text-amber-700">pendências</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-rose-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-gradient-to-r from-rose-500 to-red-600 absolute top-0 left-0" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">Prioridade Alta</span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-rose-900">
                {isLoading ? "..." : allUrgent.length}
              </span>
              <span className="text-xs font-semibold text-rose-700">foco crítico</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-gradient-to-r from-emerald-500 to-teal-600 absolute top-0 left-0" />
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Concluídas</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-emerald-900">
                {isLoading ? "..." : allDone.length}
              </span>
              <span className="text-xs font-semibold text-emerald-700">finalizadas</span>
            </div>
          </div>
        </div>

        {/* ─── Search & Quick Action Controls ─── */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquisar tarefas por título..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-10 pr-3 rounded-xl text-xs sm:text-sm font-medium focus:outline-none bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-800 focus:bg-white transition-colors"
              />
            </div>

            <button
              onClick={() => openNewTaskModal(filterBizId === "ALL" ? undefined : filterBizId)}
              className="h-10 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap bg-slate-900 hover:bg-slate-800 text-white shadow-xs active:scale-98 transition-all cursor-pointer touch-manipulation"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Tarefa</span>
            </button>
          </div>

          {/* Business Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
            <button
              onClick={() => setFilterBizId("ALL")}
              className={cn(
                "h-8 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer touch-manipulation border shrink-0",
                filterBizId === "ALL"
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
              )}
            >
              <span>Todas as frentes</span>
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold",
                  filterBizId === "ALL" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {tasks.length}
              </span>
            </button>

            <button
              onClick={() => setFilterBizId("GENERAL")}
              className={cn(
                "h-8 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer touch-manipulation border shrink-0",
                filterBizId === "GENERAL"
                  ? "bg-slate-800 text-white border-slate-800 shadow-xs"
                  : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
              )}
            >
              <span>📋 Geral</span>
              <span
                className={cn(
                  "px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold",
                  filterBizId === "GENERAL" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {tasks.filter((t) => !t.business_id).length}
              </span>
            </button>

            {businesses.map((b) => {
              const count = tasks.filter((t) => t.business_id === b.id).length;
              const isActive = filterBizId === b.id;
              return (
                <button
                  key={b.id}
                  onClick={() => setFilterBizId(b.id)}
                  style={{
                    backgroundColor: isActive ? b.color_code : undefined,
                    borderColor: isActive ? b.color_code : undefined,
                  }}
                  className={cn(
                    "h-8 px-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer touch-manipulation border shrink-0",
                    isActive
                      ? "text-white shadow-xs"
                      : "bg-white text-slate-700 hover:bg-slate-50 border-slate-200"
                  )}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: isActive ? "#ffffff" : b.color_code }}
                  />
                  <span>{b.name.split("—")[0].trim()}</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold",
                      isActive ? "bg-black/20 text-white" : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── Task List Table Card ─── */}
        <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs relative">
          <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-indigo-600 absolute top-0 left-0" />

          {/* Table Header & Segmented Tabs */}
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-white pt-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveListTab("PENDING")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer touch-manipulation flex items-center gap-1.5",
                  activeListTab === "PENDING"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                )}
              >
                <span>Ações Pendentes ({pending.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveListTab("DONE")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer touch-manipulation flex items-center gap-1.5",
                  activeListTab === "DONE"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Concluídas ({done.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeListTab === "DONE" && done.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    done.forEach((t) => deleteTask(t.id));
                  }}
                  className="px-2.5 py-1 rounded-xl text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer touch-manipulation flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar Concluídas ({done.length})</span>
                </button>
              )}

              <div className="text-xs font-semibold text-slate-500">
                {activeListTab === "PENDING"
                  ? `${pending.length} tarefas a aguardar resolução`
                  : `${done.length} tarefas finalizadas`}
              </div>
            </div>
          </div>

          {/* Task rows */}
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100/80 animate-pulse flex items-center px-4 gap-3">
                  <div className="w-5 h-5 rounded-full bg-slate-200" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 bg-slate-200 rounded w-1/3" />
                    <div className="h-2.5 bg-slate-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayed.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-70" />
              <p className="font-semibold text-slate-600 text-sm">
                {pending.length === 0
                  ? "Tudo em dia! Sem pendências nesta frente."
                  : "Nenhuma tarefa encontrada para este filtro."}
              </p>
              {pending.length === 0 && done.length > 0 && (
                <button
                  onClick={() => setActiveListTab("DONE")}
                  className="text-xs font-bold text-teal-600 hover:underline"
                >
                  Rever tarefas concluídas ({done.length})
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {displayed.map((task) => {
                const isDone = task.status === "DONE";
                const ps = PRIORITY_STYLES[task.priority];
                const due = fmtDue(task.due_date, mounted);
                const biz = businesses.find((b) => b.id === task.business_id);

                return (
                  <div
                    key={task.id}
                    style={{
                      borderLeftColor: biz?.color_code || "#94a3b8",
                      borderLeftWidth: "4px",
                    }}
                    className={cn(
                      "group flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 transition-all",
                      isDone ? "bg-slate-50/60 opacity-60" : "hover:bg-slate-50/80"
                    )}
                  >
                    {/* Toggle Button with 44px Touch Target */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggle(task);
                      }}
                      className="shrink-0 -m-2 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-transform active:scale-80 cursor-pointer touch-manipulation"
                      title={isDone ? "Marcar como pendente" : "Marcar como concluída"}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 hover:text-emerald-600 transition-colors" />
                      )}
                    </button>

                    {/* Content Clickable */}
                    <div
                      className="min-w-0 flex-1 cursor-pointer select-none"
                      onClick={() => handleToggle(task)}
                    >
                      <span
                        className={cn(
                          "text-xs sm:text-[13.5px] font-bold text-slate-900 block",
                          isDone && "line-through text-slate-400 font-normal"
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
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {biz ? (
                        <span
                          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-lg border shadow-2xs"
                          style={{
                            backgroundColor: `${biz.color_code}15`,
                            color: biz.color_code,
                            borderColor: `${biz.color_code}40`,
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: biz.color_code }} />
                          <span className="max-w-[130px] truncate">{biz.name.split("—")[0].trim()}</span>
                        </span>
                      ) : (
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-lg border shadow-2xs bg-slate-100 text-slate-700 border-slate-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                          <span>Geral</span>
                        </span>
                      )}

                      <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider", ps.badge)}>
                        {ps.label}
                      </span>

                      {due && !isDone ? (
                        <span
                          suppressHydrationWarning
                          className={cn(
                            "flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-md",
                            due.isOverdue
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : due.isToday
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                          )}
                        >
                          {due.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-600" /> : <Clock className="w-3 h-3 text-slate-500" />}
                          <span suppressHydrationWarning>{due.text}</span>
                        </span>
                      ) : task.created_at ? (
                        <span suppressHydrationWarning className="flex items-center gap-1 text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          <span suppressHydrationWarning>{fmtCreated(task.created_at)}</span>
                        </span>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => openEditTaskModal(task)}
                        className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer touch-manipulation"
                        title="Editar tarefa"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task.id)}
                        className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer touch-manipulation"
                        title="Eliminar tarefa"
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
      </main>
    </div>
  );
}
