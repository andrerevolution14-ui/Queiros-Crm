"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { useCRM } from "@/components/layout/crm-shell";
import { Task, Event, TaskStatus, Note } from "@/lib/types";
import { api } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { isToday } from "date-fns";
import { BusinessCommandGrid } from "@/components/dashboard/business-command-grid";
import { AgendaPanel } from "@/components/dashboard/agenda-panel";

export default function DashboardPage() {
  const router = useRouter();
  const {
    businesses,
    openNewTaskModal,
    openEditTaskModal,
    openNewEventModal,
    openEditEventModal,
    openMobileMenu,
    onOpenCommandBar,
  } = useCRM();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [t, e, n] = await Promise.all([api.getTasks(), api.getEvents(), api.getNotes()]);
      setTasks(t);
      setEvents(e);
      setNotes(n);
    } catch (err) {
      console.error("Erro ao carregar dashboard:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handler = () => loadData();
    window.addEventListener("crm:data-changed", handler);
    return () => window.removeEventListener("crm:data-changed", handler);
  }, [loadData]);

  // Toggle: TODO ↔ DONE (1-click immediate response)
  const handleToggleTask = async (task: Task) => {
    const next: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)));
    try {
      await api.updateTask(task.id, { status: next });
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadData();
    }
  };

  const handleDeleteTask = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.deleteTask(id);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadData();
    }
  };

  const todayEvents = events.filter((e) => {
    try {
      return isToday(new Date(e.date));
    } catch {
      return false;
    }
  });

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f7f5f0]">
      <Header
        title="Dashboard Executivo"
        subtitle="Segundo cérebro empresarial — visão analítica, negócios e foco diário"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal()}
        onNewEventClick={() => openNewEventModal()}
        onNewNoteClick={() => router.push("/notes")}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-3 sm:p-6 lg:p-8 flex-1 max-w-[1600px] mx-auto w-full space-y-3.5 sm:space-y-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-64 rounded-2xl bg-white border border-[#eae5dc] shadow-sm">
            <div className="text-center">
              <div className="w-9 h-9 rounded-xl mx-auto mb-3 bg-[#fef3c7] border border-[#fde68a] animate-pulse flex items-center justify-center text-[#d97706] font-bold">
                𝕮
              </div>
              <p className="text-xs font-semibold text-[#78716c]">
                A carregar o seu Command Center...
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Faixa Rápida de Compromissos de Hoje para Mobile (sem scroll) */}
            {todayEvents.length > 0 && (
              <div className="xl:hidden p-3 rounded-2xl bg-gradient-to-r from-[#fef3c7] via-[#fffbeb] to-white border border-[#fde68a] flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-[#92400e] shrink-0 text-sm">
                    📅
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#b45309] uppercase tracking-wider block">
                      Hoje ({todayEvents.length} compromisso{todayEvents.length === 1 ? "" : "s"}):
                    </span>
                    <p className="text-xs font-bold text-[#1c1917] truncate">
                      {todayEvents[0].title}
                      {todayEvents[0].start_time ? ` às ${todayEvents[0].start_time}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openEditEventModal(todayEvents[0])}
                  className="text-xs font-bold text-[#92400e] hover:text-[#b45309] shrink-0 bg-white/90 px-3 py-1.5 rounded-xl border border-[#fde68a] shadow-2xs transition-colors"
                >
                  Ver ↗
                </button>
              </div>
            )}

            {/* Grade Principal: Negócios & Agenda */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 sm:gap-6 items-start">
            {/* Meus Negócios */}
            <BusinessCommandGrid
              businesses={businesses}
              tasks={tasks}
              notes={notes}
              onToggleTask={handleToggleTask}
              onNewTask={(bizId) => openNewTaskModal(bizId)}
              onEditTask={openEditTaskModal}
              onDeleteTask={handleDeleteTask}
              onOpenNote={(note) => router.push("/notes")}
            />

            {/* Agenda & Prazos */}
            <div className="flex flex-col gap-4">
              <AgendaPanel
                events={events}
                businesses={businesses}
                onAddEvent={() => openNewEventModal()}
                onEditEvent={openEditEventModal}
              />
            </div>
          </div>
        </>
      )}
      </main>
    </div>
  );
}
