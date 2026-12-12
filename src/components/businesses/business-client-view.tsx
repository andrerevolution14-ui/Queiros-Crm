"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { GlobalTaskList } from "@/components/dashboard/global-task-list";
import { NoteEditor } from "@/components/notes/note-editor";
import { GlassProgress } from "@/components/tasks/task-steps";
import { WaitingPanel } from "@/components/waiting/waiting-panel";
import { SheetsView } from "@/components/sheets/sheets-view";
import { SituationsView } from "@/components/situations/situations-view";
import { BusinessMark } from "@/components/brand/business-logo";
import { getBusinessBrand } from "@/lib/business-brands";
import { useCRM } from "@/components/layout/crm-shell";
import { Task, Note, Event, WeeklyProgress, Business, TaskStatus, Website } from "@/lib/types";
import { calculateWeeklyProgress, sortTasksByPriorityAndDueDate } from "@/lib/task-utils";
import { PRIORITY_STYLES, EVENT_TYPE_LABELS, PRECONFIGURED_BUSINESSES } from "@/lib/constants";
import {
  INITIAL_OPEN_PROJECTS,
  OpenProject,
  BUSINESS_EXTERNAL_CRM_LINKS,
} from "@/lib/business-projects";
import { WebsiteCard } from "@/components/websites/website-card";
import { WebsiteModal } from "@/components/websites/website-modal";
import {
  CheckSquare,
  CheckCircle2,
  FileText,
  FileSpreadsheet,
  FolderKanban,
  Calendar,
  Plus,
  AlertTriangle,
  Clock,
  CalendarDays,
  Zap,
  ArrowLeft,
  BookOpen,
  FolderGit2,
  ExternalLink,
  MapPin,
  Edit2,
  Trash2,
  Globe,
} from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface BusinessClientViewProps {
  id: string;
  initialBusiness: Business | null;
}

export function BusinessClientView({ id, initialBusiness }: BusinessClientViewProps) {
  const {
    businesses,
    tasks: globalTasks,
    getSubtasks,
    sheets,
    situations,
    events: globalEvents,
    notes: globalNotes,
    websites,
    saveWebsite,
    deleteWebsite,
    reorderWebsites,
    toggleTask,
    deleteTask,
    saveNote,
    deleteNote,
    openNewTaskModal,
    openEditTaskModal,
    openNewEventModal,
    openMobileMenu,
    onOpenCommandBar,
    setActiveTab: setCRMTab,
  } = useCRM();

  const currentBusiness = businesses.find((b) => b.id === id) || initialBusiness;
  const bizTasks = globalTasks.filter((t) => t.business_id === id);
  const pendingTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status !== "DONE"));
  const doneTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status === "DONE"));
  const tasks = [...pendingTasks, ...doneTasks];
  const events = globalEvents.filter((e) => e.business_id === id);
  const notes = globalNotes.filter((n) => n.business_id === id);
  const bizWebsites = websites.filter((w) => w.business_id === id);
  const bizSheets = sheets.filter((s) => s.business_id === id);
  const bizSituations = situations.filter((s) => s.business_id === id && s.status !== "CLOSED");
  const progress = calculateWeeklyProgress(tasks);

  const [openProjects, setOpenProjects] = useState<OpenProject[]>(INITIAL_OPEN_PROJECTS);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectStatus, setNewProjectStatus] = useState("");
  const [newProjectValue, setNewProjectValue] = useState("");
  const [isWebsiteModalOpen, setIsWebsiteModalOpen] = useState(false);
  const [websiteToEdit, setWebsiteToEdit] = useState<Website | null>(null);
  const [bizDraggedSiteId, setBizDraggedSiteId] = useState<string | null>(null);
  const [bizDropTargetId, setBizDropTargetId] = useState<string | null>(null);

  const handleReorderBizWebsites = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const currentBizIds = bizWebsites.map((w) => w.id);
    const fromIndex = currentBizIds.indexOf(fromId);
    const toIndex = currentBizIds.indexOf(toId);
    if (fromIndex === -1 || toIndex === -1) return;

    const newBizIds = [...currentBizIds];
    const [moved] = newBizIds.splice(fromIndex, 1);
    newBizIds.splice(toIndex, 0, moved);

    const allIds = websites.map((w) => w.id);
    let bizIdx = 0;
    const finalAllIds = allIds.map((siteId) => {
      if (currentBizIds.includes(siteId)) {
        return newBizIds[bizIdx++];
      }
      return siteId;
    });

    await reorderWebsites(finalAllIds);
  };

  const handleMoveBizSite = async (siteId: string, direction: "UP" | "DOWN") => {
    const index = bizWebsites.findIndex((w) => w.id === siteId);
    if (index === -1) return;
    const targetIndex = direction === "UP" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= bizWebsites.length) return;
    await handleReorderBizWebsites(siteId, bizWebsites[targetIndex].id);
  };
  const [activeTab, setActiveTab] = useState<"ALL_TASKS" | "COMPLETED_TASKS" | "PROJECTS" | "WEBSITES" | "NOTES" | "SHEETS" | "SITUATIONS" | "AGENDA">("ALL_TASKS");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "completed" || tab === "COMPLETED_TASKS") {
        setActiveTab("COMPLETED_TASKS");
      }
    }
  }, []);

  const handleToggleTaskStatus = (task: Task) => toggleTask(task);

  // Progresso agregado dos passos das tarefas em aberto deste negócio
  const stepTotals = pendingTasks.reduce(
    (acc, t) => {
      const steps = getSubtasks(t.id);
      acc.total += steps.length;
      acc.done += steps.filter((st) => st.status === "DONE").length;
      return acc;
    },
    { total: 0, done: 0, pct: 0 }
  );
  stepTotals.pct = stepTotals.total ? Math.round((stepTotals.done / stepTotals.total) * 100) : 0;
  const handleDeleteTask = (taskId: string) => deleteTask(taskId);

  const matchedBusiness =
    currentBusiness ||
    initialBusiness ||
    businesses.find((b) => b.id === id) ||
    PRECONFIGURED_BUSINESSES.find(
      (b) =>
        b.id === id ||
        b.id.toLowerCase() === id?.toLowerCase() ||
        b.name.toLowerCase().includes(id?.replace("biz-", "").toLowerCase())
    ) ||
    PRECONFIGURED_BUSINESSES[0];

  const bizName = matchedBusiness.name;
  const bizDescription = matchedBusiness.description || "Gestão e operações estratégicas";
  const bizColor = matchedBusiness.color_code || "#d97706";

  const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[id];
  const bizProjects = openProjects.filter((p) => p.businessId === id);

  const urgentTasks = pendingTasks.filter((t) => t.priority === "URGENT" || t.priority === "HIGH");
  const mostUrgentTask = urgentTasks[0] || pendingTasks[0];
  const nextEvent = events[0];

  const handleCreateProject = () => {
    if (!newProjectName.trim()) return;
    const isConstruction = id === "biz-construcao";
    const newProj: OpenProject = {
      id: `proj-${Date.now()}`,
      businessId: id,
      name: newProjectName.trim(),
      category: isConstruction ? "Obra em Curso" : "Oportunidade",
      status: newProjectStatus.trim() || (isConstruction ? "Em Curso" : "Em Análise"),
      estimatedValue: newProjectValue.trim() || undefined,
      stageColor: isConstruction
        ? "bg-[#f1f5fa] text-[#1f4e8c] border-[#c6d4e6]"
        : "bg-emerald-100 text-emerald-800 border-emerald-300",
    };
    setOpenProjects((prev) => [newProj, ...prev]);
    setNewProjectName("");
    setNewProjectStatus("");
    setNewProjectValue("");
    setIsAddingProject(false);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title={bizName}
        subtitle={bizDescription}
        onOpenMobileMenu={openMobileMenu}
        onNewTaskClick={() => openNewTaskModal(id)}
        onNewEventClick={() => openNewEventModal()}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-5 flex-1 max-w-[1600px] mx-auto w-full">
        {/* Back breadcrumb */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCRMTab("dashboard")}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1f4e8c] transition-colors cursor-pointer touch-manipulation py-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Dashboard</span>
          </button>
        </div>

        {/* ═══ 1. PAINEL DE LEITURA EM 3 SEGUNDOS (INSTANT SNAPSHOT) ═══ */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs relative overflow-hidden">
          {/* Accent header line with business color */}
          <div
            className="h-1.5 w-full absolute top-0 left-0"
            style={{ backgroundColor: bizColor }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 pt-1">
            <div className="flex items-start sm:items-center gap-3.5">
              {getBusinessBrand(id) ? (
                <span className="brand-tile w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center">
                  <BusinessMark bizId={id} />
                </span>
              ) : (
                <span
                  className="w-5 h-5 rounded-full mt-1 sm:mt-0 shrink-0 shadow-sm ring-4 ring-white/70"
                  style={{ backgroundColor: bizColor }}
                />
              )}
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">{bizName}</h2>
                  <span
                    className="text-xs font-bold px-2.5 py-0.5 rounded-full border shadow-2xs"
                    style={{
                      backgroundColor: `${bizColor}15`,
                      color: bizColor,
                      borderColor: `${bizColor}40`,
                    }}
                  >
                    {pendingTasks.length} {pendingTasks.length === 1 ? "tarefa aberta" : "tarefas abertas"}
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-500 mt-0.5 max-w-3xl">
                  {bizDescription}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
              {externalCrm && (
                <a
                  href={externalCrm.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs"
                  title={externalCrm.label}
                >
                  <span>{externalCrm.label}</span>
                  <ExternalLink className="w-4 h-4 text-slate-500" />
                </a>
              )}

              <button
                onClick={() => openNewTaskModal(id)}
                style={{ backgroundColor: bizColor, borderColor: bizColor }}
                className="h-9 px-4 rounded-xl text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border cursor-pointer touch-manipulation"
              >
                <Plus className="w-4 h-4 text-white stroke-[3]" />
                <span>Nova Tarefa</span>
              </button>
            </div>
          </div>

          {/* 3 Blocos de Diagnóstico Instantâneo (Sem misturar concluídas em pendentes) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 pt-5">
            <div className="rounded-xl p-4 bg-[#f8fafc] border border-[#e2e8f0]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Tarefas Pendentes
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#0f172a]">
                  {pendingTasks.length}
                </span>
                <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  ações ativas
                </span>
              </div>
            </div>

            <div className="rounded-xl p-4 bg-[#f8fafc] border border-[#e2e8f0]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Progresso dos Passos
              </div>
              {stepTotals.total > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-teal-700">{stepTotals.pct}%</span>
                    <span className="text-xs font-semibold text-slate-500">
                      {stepTotals.done}/{stepTotals.total} passos feitos
                    </span>
                  </div>
                  <GlassProgress value={stepTotals.pct} />
                </div>
              ) : (
                <div className="text-xs font-medium text-slate-500 mt-1.5 leading-relaxed">
                  Abre uma tarefa e divide-a em passos para veres aqui o progresso.
                </div>
              )}
            </div>

            <div className="rounded-xl p-4 bg-[#f8fafc] border border-[#e2e8f0]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Próximo Evento
              </div>
              <div className="text-xs font-bold text-[#0f172a] truncate mt-1">
                {nextEvent ? nextEvent.title : "Nenhum agendado"}
              </div>
              <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                {nextEvent ? `${format(new Date(nextEvent.date), "dd MMM")} às ${nextEvent.start_time || "Todo o dia"}` : "Sem reuniões marcadas"}
              </div>
            </div>
          </div>

          {/* Alerta de Ação Imediata */}
          {mostUrgentTask && (mostUrgentTask.priority === "URGENT" || mostUrgentTask.priority === "HIGH") && mostUrgentTask.status !== "DONE" && (
            <div className="mt-4 p-3 sm:p-4 rounded-xl bg-amber-50/80 border border-amber-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-7 h-7 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0 text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-200/70 border border-amber-300 px-1.5 py-0.5 rounded shrink-0">
                    Atenção Imediata
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {mostUrgentTask.title}
                  </span>
                  {mostUrgentTask.due_date && (
                    <span className="text-[11px] font-semibold text-amber-900 shrink-0">
                      • {format(new Date(mostUrgentTask.due_date), "dd MMM")}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleToggleTaskStatus(mostUrgentTask)}
                className="h-7 sm:h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 transition-all shadow-2xs active:scale-95 cursor-pointer touch-manipulation self-end sm:self-auto flex items-center gap-1"
              >
                <CheckSquare className="w-3 h-3 text-emerald-400" />
                <span>Feita ✓</span>
              </button>
            </div>
          )}
        </div>

        {/* À espera de — o que está pendente de terceiros neste negócio */}
        <WaitingPanel businessId={id} />

        {/* Tab Controls */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab("ALL_TASKS")}
            style={{
              borderColor: activeTab === "ALL_TASKS" ? bizColor : "transparent",
              color: activeTab === "ALL_TASKS" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "ALL_TASKS"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Tarefas ({pendingTasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("SITUATIONS")}
            style={{
              borderColor: activeTab === "SITUATIONS" ? bizColor : "transparent",
              color: activeTab === "SITUATIONS" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "SITUATIONS" ? "font-black" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>Situações ({bizSituations.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("COMPLETED_TASKS")}
            style={{
              borderColor: activeTab === "COMPLETED_TASKS" ? "#10b981" : "transparent",
              color: activeTab === "COMPLETED_TASKS" ? "#059669" : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "COMPLETED_TASKS"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Concluídas</span>
          </button>

          <button
            onClick={() => setActiveTab("PROJECTS")}
            style={{
              borderColor: activeTab === "PROJECTS" ? bizColor : "transparent",
              color: activeTab === "PROJECTS" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "PROJECTS"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>
              {id === "biz-construcao"
                ? `Obras em Curso (${bizProjects.length})`
                : `Projetos & Oportunidades (${bizProjects.length})`}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("WEBSITES")}
            style={{
              borderColor: activeTab === "WEBSITES" ? bizColor : "transparent",
              color: activeTab === "WEBSITES" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "WEBSITES"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Websites & Links ({bizWebsites.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("NOTES")}
            style={{
              borderColor: activeTab === "NOTES" ? bizColor : "transparent",
              color: activeTab === "NOTES" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "NOTES"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Notas & Recursos ({notes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("SHEETS")}
            style={{
              borderColor: activeTab === "SHEETS" ? bizColor : "transparent",
              color: activeTab === "SHEETS" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "SHEETS" ? "font-black" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Folhas ({bizSheets.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("AGENDA")}
            style={{
              borderColor: activeTab === "AGENDA" ? bizColor : "transparent",
              color: activeTab === "AGENDA" ? bizColor : undefined,
            }}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5 cursor-pointer touch-manipulation",
              activeTab === "AGENDA"
                ? "font-black"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Agenda ({events.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "ALL_TASKS" ? (
          <GlobalTaskList
            tasks={pendingTasks}
            businesses={businesses}
            onToggleStatus={handleToggleTaskStatus}
            onEditTask={openEditTaskModal}
            onDeleteTask={handleDeleteTask}
            hideBusinessFilter={true}
            activeBusinessId={id}
            hideHeader={true}
          />
        ) : activeTab === "COMPLETED_TASKS" ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-base font-black text-slate-900">
                    Tarefas Concluídas — {bizName}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Arquivo das tarefas finalizadas nesta frente — abre uma para rever os passos
                </p>
              </div>

              {doneTasks.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                        if (confirm("Eliminar definitivamente todas as tarefas concluídas desta frente?")) {
                        doneTasks.forEach((t) => handleDeleteTask(t.id));
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer touch-manipulation flex items-center gap-1.5"
                    title="Eliminar todas as tarefas concluídas desta frente"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar todas</span>
                  </button>
                </div>
              )}
            </div>

            {doneTasks.length === 0 ? (
              <div className="py-14 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">Nenhuma tarefa concluída ainda</p>
                <p className="text-xs text-slate-400">
                  As tarefas marcadas como feitas nesta frente ficam arquivadas aqui para consulta.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("ALL_TASKS")}
                  className="mt-2 text-xs font-bold text-teal-700 hover:underline cursor-pointer touch-manipulation"
                >
                  Ver tarefas pendentes →
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {doneTasks.map((task) => {
                  const pStyle = PRIORITY_STYLES[task.priority];
                  const formattedDate = format(new Date(task.updated_at), "dd MMM, HH:mm", { locale: pt });
                  return (
                    <div
                      key={task.id}
                      className="p-3 sm:p-4 rounded-xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleToggleTaskStatus(task)}
                          className="shrink-0 -m-1.5 p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center text-emerald-600 hover:text-slate-400 transition-colors cursor-pointer touch-manipulation"
                          title="Clique para reativar tarefa"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </button>

                        <div
                          className="min-w-0 flex-1 cursor-pointer select-none"
                          onClick={() => openEditTaskModal(task)}
                          title="Abrir tarefa e passos"
                        >
                          <span className="text-xs sm:text-sm font-medium line-through text-slate-500 block truncate">
                            {task.title}
                          </span>
                          {task.description && (
                            <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                              {task.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={cn("px-1.5 py-0.2 text-[9.5px] font-bold uppercase rounded", pStyle.badge)}>
                              {pStyle.label}
                            </span>
                            <span className="text-[11px] font-medium text-slate-400">
                              Finalizada a {formattedDate}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTaskStatus(task)}
                          className="h-7 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors cursor-pointer touch-manipulation shadow-2xs"
                          title="Reativar e colocar em aberto"
                        >
                          Reativar
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTaskModal(task)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-slate-200 transition-colors cursor-pointer touch-manipulation"
                          title="Editar tarefa"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1.5 rounded-lg text-rose-400 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer touch-manipulation"
                          title="Eliminar tarefa permanentemente"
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
        ) : activeTab === "PROJECTS" ? (
          <div className="bg-white rounded-xl p-6 space-y-6 border border-[#e2e8f0] shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e2e8f0]">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {id === "biz-construcao"
                    ? `Obras em Curso & Projetos de Construção (${bizProjects.length})`
                    : `Projetos Abertos & Oportunidades (${bizProjects.length})`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pipeline ativo de deals, obras em execução e oportunidades em análise
                </p>
              </div>

              <div className="flex items-center gap-2">
                {externalCrm && (
                  <a
                    href={externalCrm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8.5 px-3.5 rounded-lg bg-[#f8fafc] text-[#1f4e8c] border border-[#cbd5e1] text-xs font-bold flex items-center gap-1.5 hover:bg-[#f1f5f9] transition-colors"
                  >
                    <span>{externalCrm.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#1f4e8c]" />
                  </a>
                )}

                <button
                  onClick={() => setIsAddingProject(!isAddingProject)}
                  className="h-8.5 px-4 rounded-lg bg-[#1f4e8c] hover:bg-[#193f72] text-white text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-xs border border-[#1f4e8c]"
                >
                  <Plus className="w-4 h-4 text-white stroke-[3]" />
                  <span>
                    {isAddingProject
                      ? "Cancelar"
                      : id === "biz-construcao"
                      ? "Nova Obra"
                      : "Nova Oportunidade"}
                  </span>
                </button>
              </div>
            </div>

            {/* Inline add form */}
            {isAddingProject && (
              <div className="p-4 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] space-y-3 animate-in">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  {id === "biz-construcao"
                    ? "Registar Nova Obra em Curso"
                    : "Registar Novo Projeto / Oportunidade"}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder={
                      id === "biz-construcao"
                        ? "Nome da Obra (ex: Obra Moradia Cascais)"
                        : "Nome do Deal (ex: Apartamento Parede)"
                    }
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#1f4e8c]"
                  />
                  <input
                    type="text"
                    placeholder="Fase / Estado (ex: Montagem LGS)"
                    value={newProjectStatus}
                    onChange={(e) => setNewProjectStatus(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#1f4e8c]"
                  />
                  <input
                    type="text"
                    placeholder="Valor / Margem Estimada (ex: +45.000 €)"
                    value={newProjectValue}
                    onChange={(e) => setNewProjectValue(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#1f4e8c]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingProject(false)}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 border border-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateProject}
                    className="h-8 px-4 rounded-lg text-xs font-extrabold bg-[#1f4e8c] text-white hover:bg-[#193f72] transition-colors"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            )}

            {/* Grid of open projects */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bizProjects.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-lg bg-[#f8fafc] hover:bg-white border border-[#e2e8f0] hover:border-[#1f4e8c]/50 hover:shadow-xs transition-all space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 leading-snug">
                      {p.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0 bg-[#f1f5fa] text-[#1f4e8c] border-[#c6d4e6]">
                      {p.status}
                    </span>
                  </div>

                  {p.location && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-[#1f4e8c]" />
                      <span>{p.location}</span>
                    </div>
                  )}

                  {p.estimatedValue && (
                    <div className="pt-2 border-t border-[#e2e8f0] flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">{p.category}</span>
                      <span className="font-bold text-[#1f4e8c]">{p.estimatedValue}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === "WEBSITES" ? (
          <div className="space-y-3">
            {/* Compact Header bar */}
            <div className="bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900">
                    Websites & Plataformas de {bizName}
                  </h3>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-2xs"
                    style={{
                      backgroundColor: `${bizColor}15`,
                      color: bizColor,
                      borderColor: `${bizColor}35`,
                    }}
                  >
                    {bizWebsites.length} {bizWebsites.length === 1 ? "site" : "sites"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Links diretos e estado de operação de cada site deste negócio
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setWebsiteToEdit(null);
                  setIsWebsiteModalOpen(true);
                }}
                style={{ backgroundColor: bizColor, borderColor: bizColor }}
                className="h-8 px-3.5 rounded-xl text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border cursor-pointer touch-manipulation self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5 text-white stroke-[3]" />
                <span>Adicionar Website</span>
              </button>
            </div>

            {/* Websites Cards Grid - 4 columns on large screens */}
            {bizWebsites.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-2.5 border border-teal-100">
                  <Globe className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-black text-slate-900">
                  Ainda não há websites registados para este negócio
                </h4>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto mt-0.5 mb-3.5">
                  Adicione o link do site oficial, landing pages de campanhas ou ferramentas web de {bizName}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWebsiteToEdit(null);
                    setIsWebsiteModalOpen(true);
                  }}
                  style={{ backgroundColor: bizColor }}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl text-white text-xs font-black shadow-xs active:scale-98 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Registar Primeiro Website</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {bizWebsites.map((site, idx) => (
                  <WebsiteCard
                    key={site.id}
                    website={site}
                    business={matchedBusiness}
                    hideBusinessTag={true}
                    draggable={true}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", site.id);
                      e.dataTransfer.effectAllowed = "move";
                      setBizDraggedSiteId(site.id);
                    }}
                    onDragEnd={() => {
                      setBizDraggedSiteId(null);
                      setBizDropTargetId(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (bizDropTargetId !== site.id && bizDraggedSiteId !== site.id) {
                        setBizDropTargetId(site.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (bizDropTargetId === site.id) {
                        setBizDropTargetId(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = e.dataTransfer.getData("text/plain") || bizDraggedSiteId;
                      setBizDraggedSiteId(null);
                      setBizDropTargetId(null);
                      if (sourceId && sourceId !== site.id) {
                        handleReorderBizWebsites(sourceId, site.id);
                      }
                    }}
                    isDragging={bizDraggedSiteId === site.id}
                    isDropTarget={bizDropTargetId === site.id}
                    onMoveUp={() => handleMoveBizSite(site.id, "UP")}
                    onMoveDown={() => handleMoveBizSite(site.id, "DOWN")}
                    canMoveUp={idx > 0}
                    canMoveDown={idx < bizWebsites.length - 1}
                    onEdit={(w) => {
                      setWebsiteToEdit(w);
                      setIsWebsiteModalOpen(true);
                    }}
                    onDelete={(siteId) => deleteWebsite(siteId)}
                  />
                ))}
              </div>
            )}

            {/* Modal for adding/editing website */}
            <WebsiteModal
              isOpen={isWebsiteModalOpen}
              onClose={() => setIsWebsiteModalOpen(false)}
              onSave={saveWebsite}
              onDelete={deleteWebsite}
              businesses={businesses}
              initialWebsite={websiteToEdit}
              defaultBusinessId={id}
            />
          </div>
        ) : activeTab === "SITUATIONS" ? (
          <SituationsView businessId={id} />
        ) : activeTab === "SHEETS" ? (
          <SheetsView businessId={id} />
        ) : activeTab === "NOTES" ? (
          <NoteEditor
            notes={globalNotes}
            businesses={businesses}
            onSaveNote={saveNote}
            onDeleteNote={deleteNote}
            initialSelectedBusinessId={id}
          />
        ) : (
          <div className="bg-white rounded-xl p-6 space-y-4 border border-[#e2e8f0] shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-slate-900">
                Agenda e Prazos do Negócio ({bizName})
              </h3>
              <button
                onClick={() => openNewEventModal()}
                className="h-8.5 px-3.5 rounded-lg bg-[#1f4e8c] hover:bg-[#193f72] text-white text-xs font-extrabold transition-all shadow-xs border border-[#1f4e8c]"
              >
                + Adicionar Evento
              </button>
            </div>

            {events.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center italic">
                Nenhum evento agendado para este negócio.
              </p>
            ) : (
              <div className="divide-y divide-[#e2e8f0]">
                {events.map((e) => (
                  <div key={e.id} className="py-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{e.title}</div>
                      <div className="text-xs text-slate-500 font-medium mt-0.5">
                        {new Date(e.date).toLocaleDateString("pt-PT")} • {e.start_time || "Dia todo"}
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#f1f5fa] text-[#1f4e8c] border border-[#c6d4e6]">
                      {EVENT_TYPE_LABELS[e.type] || e.type}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
