"use client";

import { useCRM } from "@/components/layout/crm-shell";
import { Header } from "@/components/layout/header";
import { BusinessCommandGrid } from "@/components/dashboard/business-command-grid";
import { AgendaPanel } from "@/components/dashboard/agenda-panel";
import { StudyPanel } from "@/components/study/study-view";
import { WaitingPanel } from "@/components/waiting/waiting-panel";
import { SituationsPanel } from "@/components/situations/situations-view";

export function DashboardViewContent() {
  const {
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
    setActiveTab,
  } = useCRM();

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Visão Geral"
        subtitle="Resumo do dia · negócios, prazos e agenda"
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

          <div className="flex flex-col gap-4">
            <SituationsPanel />
            <WaitingPanel />
            <div className="hidden xl:block">
              <AgendaPanel
                events={events}
                businesses={businesses}
                onAddEvent={() => openNewEventModal()}
                onEditEvent={openEditEventModal}
              />
            </div>
            <StudyPanel />
          </div>
        </div>
      </main>
    </div>
  );
}
