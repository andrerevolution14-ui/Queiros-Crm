"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { CalendarView } from "@/components/calendar/calendar-view";
import { useCRM } from "@/components/layout/crm-shell";
import { Task, Event } from "@/lib/types";
import { api } from "@/lib/api-client";

export default function CalendarPage() {
  const {
    businesses,
    openNewEventModal,
    openEditEventModal,
    openNewTaskModal,
    openEditTaskModal,
    openMobileMenu,
    onOpenCommandBar,
  } = useCRM();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadCalendarData = useCallback(async () => {
    try {
      const [fetchedTasks, fetchedEvents] = await Promise.all([
        api.getTasks().catch(() => []),
        api.getEvents().catch(() => []),
      ]);
      setTasks(fetchedTasks);
      setEvents(fetchedEvents);
    } catch (e) {
      console.error("Erro ao carregar dados do calendário:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    loadCalendarData();
    const handleDataChange = () => loadCalendarData();
    window.addEventListener("crm:data-changed", handleDataChange);
    return () => window.removeEventListener("crm:data-changed", handleDataChange);
  }, [loadCalendarData]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Agenda & Calendário"
        subtitle="Sincronização de reuniões, visitas a obras e prazos de todos os negócios"
        onOpenMobileMenu={openMobileMenu}
        onNewEventClick={() => openNewEventModal()}
        onNewTaskClick={() => openNewTaskModal()}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500 rounded-xl bg-white border border-[#e2e8f0] shadow-xs">
            A carregar calendário e agenda...
          </div>
        ) : (
          <CalendarView
            tasks={tasks}
            events={events}
            businesses={businesses}
            onAddEventOnDate={(dateStr) => openNewEventModal(dateStr)}
            onAddTaskOnDate={(dateStr) => openNewTaskModal()}
            onEditEvent={openEditEventModal}
            onEditTask={openEditTaskModal}
          />
        )}
      </main>
    </div>
  );
}
