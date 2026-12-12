"use client";

import { useEffect } from "react";
import { useCRM, ActiveTab } from "./crm-shell";
import { DashboardViewContent } from "@/components/dashboard/dashboard-view-content";
import { TasksViewContent } from "@/components/tasks/tasks-view-content";
import { CalendarView } from "@/components/calendar/calendar-view";
import { GoalsView } from "@/components/goals/goals-view";
import { FinancesView } from "@/components/finances/finances-view";
import { FutureFinancesView } from "@/components/finances/future-finances-view";
import { NoteEditor } from "@/components/notes/note-editor";
import { WebsitesView } from "@/components/websites/websites-view";
import { DocumentsView } from "@/components/documents/documents-view";
import { BusinessClientView } from "@/components/businesses/business-client-view";
import { Header } from "./header";
import { StudyView } from "@/components/study/study-view";
import { SheetsView } from "@/components/sheets/sheets-view";
import { SituationsView } from "@/components/situations/situations-view";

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
    toggleTask,
    openNewEventModal,
    openEditEventModal,
    openMobileMenu,
    onOpenCommandBar,
    saveNote,
    deleteNote,
  } = useCRM();

  // A vista segue o estado do cliente (muda logo no clique); o URL vem a seguir.
  const effectiveTab = activeTab || initialTab || "dashboard";
  const effectiveBizId = (effectiveTab === "business" ? selectedBizId : null) || initialBizId;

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
            onAddEventOnDate={(dateStr, time) => openNewEventModal(dateStr, time)}
            onAddTaskOnDate={(dateStr) => openNewTaskModal(undefined, dateStr)}
            onToggleTask={toggleTask}
            onEditEvent={openEditEventModal}
            onEditTask={openEditTaskModal}
          />
        </main>
      </div>
    );
  }

  if (effectiveTab === "goals") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
        <Header
          title="Objetivos Trimestrais"
          subtitle="Planeamento estratégico, metas por negócio e arquivo de vitórias concluídas"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <GoalsView />
      </div>
    );
  }

  if (effectiveTab === "finances") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
        <Header
          title="Lucro Realizado & Deals"
          subtitle="Registo de transações financeiras, margens de obras e comissões por negócio"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <FinancesView />
      </div>
    );
  }

  if (effectiveTab === "vindouros") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
        <Header
          title="Lucros Vindouros & Manifestação"
          subtitle="Visualização antecipada de conquistas, margens projetadas e atração de negócios"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <FutureFinancesView />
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

  if (effectiveTab === "websites") {
    return <WebsitesView />;
  }

  if (effectiveTab === "situacoes") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
        <Header
          title="Situações"
          subtitle="Mini-projetos: o que se passa, o que falta e o histórico de cada assunto"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <SituationsView />
      </div>
    );
  }

  if (effectiveTab === "folhas") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
        <Header
          title="Folhas"
          subtitle="Tabelas, listas e orçamentos com fórmulas"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <SheetsView />
      </div>
    );
  }

  if (effectiveTab === "estudar") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
        <Header
          title="A Estudar"
          subtitle="Temas para aprofundar quando houver tempo"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <StudyView />
      </div>
    );
  }

  if (effectiveTab === "documents") {
    return (
      <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
        <Header
          title="Documentos & Relatórios"
          subtitle="Arquivo seguro de relatórios operacionais com cópia automática no Google Drive"
          onOpenMobileMenu={openMobileMenu}
          onOpenSearch={onOpenCommandBar}
        />
        <DocumentsView />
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
