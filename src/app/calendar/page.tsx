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
        api.getTasks(),
        api.getEvents(),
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
    loadCalendarData();
    const handleDataChange = () => loadCalendarData();
    window.addEventListener("crm:data-changed", handleDataChange);
    return () => window.removeEventListener("crm:data-changed", handleDataChange);
  }, [loadCalendarData]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f7f5f0]">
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
          <div className="p-12 text-center text-xs text-[#78716c] rounded-2xl bg-white border border-[#eae5dc]">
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
