"use client";

import { Header } from "@/components/layout/header";
import { useCRM } from "@/components/layout/crm-shell";
import { useRouter } from "next/navigation";
import { BusinessCommandGrid } from "@/components/dashboard/business-command-grid";
import { AgendaPanel } from "@/components/dashboard/agenda-panel";

export default function DashboardPage() {
  const router = useRouter();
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
  } = useCRM();

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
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
        {/* Grade Principal: Negócios & Agenda */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 sm:gap-6 items-start">
          {/* Meus Negócios */}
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
            onOpenNote={() => router.push("/notes")}
            onAddEvent={() => openNewEventModal()}
            onEditEvent={openEditEventModal}
          />

          {/* Agenda & Prazos (Desktop) */}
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
