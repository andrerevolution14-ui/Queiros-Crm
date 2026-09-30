"use client";

import { useCRM } from "@/components/layout/crm-shell";
import { Header } from "@/components/layout/header";
import { BusinessCommandGrid } from "@/components/dashboard/business-command-grid";
import { AgendaPanel } from "@/components/dashboard/agenda-panel";
import { TasksViewContent } from "@/components/tasks/tasks-view-content";
import { CalendarView } from "@/components/calendar/calendar-view";
import { NoteEditor } from "@/components/notes/note-editor";

export default function DashboardPage() {
  const {
    activeTab,
    setActiveTab,
    businesses,
    tasks,
    events,
    notes,
    isLoading,
    toggleTask,
    deleteTask,
    openNewTaskModal,
    openEditTaskModal,
    openNewEventModal,
    openEditEventModal,
    openMobileMenu,
    onOpenCommandBar,
    saveNote,
    deleteNote,
  } = useCRM();

  // Instant 0ms View Switching without Server Roundtrip
  if (activeTab === "tasks") {
    return <TasksViewContent />;
  }

  if (activeTab === "calendar") {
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

  if (activeTab === "notes") {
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

  // activeTab === "dashboard"
  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Dashboard Executivo"
        subtitle="Segundo cérebro empresarial — visão analítica, negócios e foco diário"
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal()}
        onNewEventClick={() => openNewEventModal()}
        onNewNoteClick={() => setActiveTab("notes")}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-3 sm:p-6 lg:p-8 flex-1 max-w-[1600px] mx-auto w-full space-y-3.5 sm:space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 sm:gap-6 items-start">
          <BusinessCommandGrid
            businesses={businesses}
            tasks={tasks}
            notes={notes}
            events={events}
            isLoading={isLoading}
            onToggleTask={toggleTask}
            onNewTask={(bizId) => openNewTaskModal(bizId)}
            onEditTask={openEditTaskModal}
            onDeleteTask={deleteTask}
            onOpenNote={() => setActiveTab("notes")}
            onAddEvent={() => openNewEventModal()}
            onEditEvent={openEditEventModal}
          />

          <div className="hidden xl:flex flex-col gap-4">
            <AgendaPanel
              events={events}
              businesses={businesses}
              onAddEvent={() => openNewEventModal()}
              onEditEvent={openEditEventModal}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
