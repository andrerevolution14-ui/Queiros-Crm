"use client";

import { useEffect } from "react";
import { useCRM, ActiveTab } from "./crm-shell";
import { DashboardViewContent } from "@/components/dashboard/dashboard-view-content";
import { TasksViewContent } from "@/components/tasks/tasks-view-content";
import { CalendarView } from "@/components/calendar/calendar-view";
import { NoteEditor } from "@/components/notes/note-editor";
import { BusinessClientView } from "@/components/businesses/business-client-view";
import { Header } from "./header";

interface AppViewOrchestratorProps {
  initialTab?: ActiveTab;
  initialBizId?: string;
}

export function AppViewOrchestrator({
  initialTab,
  initialBizId,
}: AppViewOrchestratorProps = {}) {
  const {
    activeTab,
    selectedBizId,
    setActiveTab,
    businesses,
    tasks,
    events,
    notes,
    openNewTaskModal,
    openEditTaskModal,
    openNewEventModal,
    openEditEventModal,
    openMobileMenu,
    onOpenCommandBar,
    saveNote,
    deleteNote,
  } = useCRM();

  useEffect(() => {
    if (initialTab && initialTab !== activeTab) {
      setActiveTab(initialTab, initialBizId);
    }
  }, [initialTab, initialBizId, activeTab, setActiveTab]);

  const effectiveTab = activeTab || initialTab || "dashboard";
  const effectiveBizId = selectedBizId || initialBizId;

  if (effectiveTab === "tasks") {
    return <TasksViewContent />;
  }

  if (effectiveTab === "calendar") {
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
        <main className="p-3 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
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

  if (effectiveTab === "notes") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
        <Header
          title="Base de Conhecimento & Notas"
          subtitle="Repositório de ideias, guiões WhatsApp, materiais e estratégias de negócios"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <main className="p-3 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
          <NoteEditor
            notes={notes}
            businesses={businesses}
            onSaveNote={saveNote}
            onDeleteNote={deleteNote}
          />
        </main>
      </div>
    );
  }

  if (effectiveTab === "business" && effectiveBizId) {
    const matchedBiz = businesses.find((b) => b.id === effectiveBizId) || null;
    return <BusinessClientView id={effectiveBizId} initialBusiness={matchedBiz} />;
  }

  // Default: Dashboard
  return <DashboardViewContent />;
}
