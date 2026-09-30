"use client";

import { useEffect } from "react";
import { Header } from "@/components/layout/header";
import { CalendarView } from "@/components/calendar/calendar-view";
import { useCRM } from "@/components/layout/crm-shell";

export default function CalendarPage() {
  const {
    businesses,
    tasks,
    events,
    openNewEventModal,
    openEditEventModal,
    openNewTaskModal,
    openEditTaskModal,
    openMobileMenu,
    onOpenCommandBar,
    setActiveTab,
  } = useCRM();

  useEffect(() => {
    setActiveTab("calendar");
  }, [setActiveTab]);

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
        <CalendarView
          tasks={tasks}
          events={events}
          businesses={businesses}
          onAddEventOnDate={(dateStr) => openNewEventModal(dateStr)}
          onAddTaskOnDate={() => openNewTaskModal()}
          onEditEvent={openEditEventModal}
          onEditTask={openEditTaskModal}
        />
      </main>
    </div>
  );
}
