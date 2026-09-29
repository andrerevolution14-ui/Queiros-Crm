"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { GlobalTaskList } from "@/components/dashboard/global-task-list";
import { NoteEditor } from "@/components/notes/note-editor";
import { useCRM } from "@/components/layout/crm-shell";
import { Task, Note, Event, WeeklyProgress, Business, TaskStatus } from "@/lib/types";
import { calculateWeeklyProgress } from "@/lib/task-utils";
import { api } from "@/lib/api-client";
import { PRIORITY_STYLES, EVENT_TYPE_LABELS, PRECONFIGURED_BUSINESSES } from "@/lib/constants";
import {
  INITIAL_OPEN_PROJECTS,
  OpenProject,
  BUSINESS_EXTERNAL_CRM_LINKS,
} from "@/lib/business-projects";
import {
  CheckSquare,
  FileText,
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
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface BusinessClientViewProps {
  id: string;
  initialBusiness: Business | null;
}

export function BusinessClientView({ id, initialBusiness }: BusinessClientViewProps) {
  const { businesses, openNewTaskModal, openEditTaskModal, openNewEventModal, openMobileMenu, onOpenCommandBar } = useCRM();

  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(initialBusiness);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [openProjects, setOpenProjects] = useState<OpenProject[]>(INITIAL_OPEN_PROJECTS);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectStatus, setNewProjectStatus] = useState("");
  const [newProjectValue, setNewProjectValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "PROJECTS" | "ALL_TASKS" | "NOTES" | "AGENDA">("OVERVIEW");

  const [progress, setProgress] = useState<WeeklyProgress>({
    total: 0,
    completed: 0,
    inProgress: 0,
    percentage: 0,
    urgentsRemaining: 0,
    streakDays: 0,
    xpPoints: 0,
    level: 1,
  });

  const loadBusinessData = useCallback(async () => {
    try {
      const [fetchedTasks, fetchedNotes, fetchedEvents] = await Promise.all([
        api.getTasks({ business_id: id }),
        api.getNotes({ business_id: id }),
        api.getEvents(),
      ]);

      const bizEvents = fetchedEvents.filter((e) => e.business_id === id);
      setTasks(fetchedTasks);
      setNotes(fetchedNotes);
      setEvents(bizEvents);
      setProgress(calculateWeeklyProgress(fetchedTasks));
    } catch (e) {
      console.error("Erro ao carregar dados do negócio:", e);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const biz = businesses.find((b) => b.id === id);
    if (biz) {
      setCurrentBusiness(biz);
    } else if (initialBusiness) {
      setCurrentBusiness(initialBusiness);
    }
    loadBusinessData();

    const handleDataChange = () => loadBusinessData();
    window.addEventListener("crm:data-changed", handleDataChange);
    return () => window.removeEventListener("crm:data-changed", handleDataChange);
  }, [businesses, id, initialBusiness, loadBusinessData]);

  // 1-click toggle: TODO ↔ DONE
  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";

    const updatedTasks = tasks.map((t) =>
      t.id === task.id ? { ...t, status: nextStatus } : t
    );
    setTasks(updatedTasks);
    setProgress(calculateWeeklyProgress(updatedTasks));

    try {
      await api.updateTask(task.id, { status: nextStatus });
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadBusinessData();
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    try {
      await api.deleteTask(taskId);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch {
      loadBusinessData();
    }
  };

  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => {
    if (data.id) {
      await api.updateNote(data.id, data);
    } else {
      await api.createNote({
        title: data.title,
        content: data.content,
        business_id: id,
      });
    }
    await loadBusinessData();
  };

  const handleDeleteNote = async (noteId: string) => {
    await api.deleteNote(noteId);
    await loadBusinessData();
  };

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

  const pendingTasks = tasks.filter((t) => t.status !== "DONE");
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
        ? "bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]"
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
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0d9488] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Dashboard</span>
          </Link>
        </div>

        {/* ═══ 1. PAINEL DE LEITURA EM 3 SEGUNDOS (INSTANT SNAPSHOT) ═══ */}
        <div className="bg-white rounded-xl p-5 sm:p-6 border border-[#e2e8f0] shadow-xs relative overflow-hidden">
          {/* Straight accent header line combining sharp and rounded design */}
          <div className="h-1.5 w-full bg-[#0d9488] absolute top-0 left-0" />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] pt-1">
            <div className="flex items-start sm:items-center gap-3.5">
              <span
                className="w-4 h-4 rounded-full mt-1 sm:mt-0 shrink-0 shadow-sm"
                style={{ backgroundColor: bizColor }}
              />
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[#0f172a]">{bizName}</h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]">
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
                  className="h-9 px-3.5 rounded-lg bg-[#f8fafc] hover:bg-[#f1f5f9] text-[#0d9488] border border-[#cbd5e1] text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs"
                  title={externalCrm.label}
                >
                  <span>{externalCrm.label}</span>
                  <ExternalLink className="w-4 h-4 text-[#0d9488]" />
                </a>
              )}

              <button
                onClick={() => openNewTaskModal(id)}
                className="h-9 px-4 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-xs active:scale-98 border border-[#0d9488]"
              >
                <Plus className="w-4 h-4 text-white stroke-[3]" />
                <span>Nova Tarefa</span>
              </button>
            </div>
          </div>

          {/* 2 Blocos de Diagnóstico Instantâneo (Removidos Taxa de Conclusão e Urgência/Risco) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-5">
            <div className="rounded-lg p-4 bg-[#f8fafc] border border-[#e2e8f0]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Tarefas Pendentes
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#0f172a]">
                  {pendingTasks.length}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  ({tasks.length - pendingTasks.length} feitas)
                </span>
              </div>
            </div>

            <div className="rounded-lg p-4 bg-[#f8fafc] border border-[#e2e8f0]">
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
            <div className="mt-4 p-4 rounded-lg bg-[#f0fdfa] border border-[#99f6e4] flex items-start sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#ccfbf1] border border-[#5eead4] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4 text-[#0d9488]" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0d9488] block">
                    Atenção Imediata Necessária
                  </span>
                  <span className="text-[13px] font-bold text-[#0f172a]">
                    {mostUrgentTask.title}
                  </span>
                  {mostUrgentTask.due_date && (
                    <span className="text-xs text-[#0d9488] ml-2 font-medium">
                      (Prazo: {format(new Date(mostUrgentTask.due_date), "dd 'de' MMMM")})
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleToggleTaskStatus(mostUrgentTask)}
                className="h-8 px-3.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold shrink-0 transition-colors shadow-xs"
              >
                Marcar Feita ✓
              </button>
            </div>
          )}
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab("OVERVIEW")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0",
              activeTab === "OVERVIEW"
                ? "border-[#0d9488] text-[#0d9488]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            )}
          >
            Visão Geral Estratégica
          </button>

          <button
            onClick={() => setActiveTab("PROJECTS")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5",
              activeTab === "PROJECTS"
                ? "border-[#0d9488] text-[#0d9488]"
                : "border-transparent text-slate-500 hover:text-slate-900"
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
            onClick={() => setActiveTab("ALL_TASKS")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5",
              activeTab === "ALL_TASKS"
                ? "border-[#0d9488] text-[#0d9488]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            )}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Tarefas ({pendingTasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("NOTES")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5",
              activeTab === "NOTES"
                ? "border-[#0d9488] text-[#0d9488]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            )}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Notas & Recursos ({notes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("AGENDA")}
            className={cn(
              "px-4 py-2.5 text-xs font-bold border-b-2 transition-all shrink-0 flex items-center gap-1.5",
              activeTab === "AGENDA"
                ? "border-[#0d9488] text-[#0d9488]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            )}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Agenda ({events.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500 rounded-xl bg-white border border-[#e2e8f0] shadow-xs">
            A carregar dados do negócio...
          </div>
        ) : activeTab === "OVERVIEW" ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-4">
              <GlobalTaskList
                tasks={tasks}
                businesses={businesses}
                onToggleStatus={handleToggleTaskStatus}
                onEditTask={openEditTaskModal}
                onDeleteTask={handleDeleteTask}
                hideBusinessFilter={true}
                activeBusinessId={id}
                title={`Tarefas Prioritárias de ${bizName}`}
                subtitle="Ordenadas por urgência e prazo"
              />
            </div>

            <div className="lg:col-span-1 space-y-5">
              {/* Projetos Abertos / Obras Card */}
              <div className="bg-white rounded-xl p-5 border border-[#e2e8f0] shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#e2e8f0]">
                  <div className="flex items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-[#0d9488]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      {id === "biz-construcao" ? "Obras em Curso" : "Projetos & Oportunidades"}
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab("PROJECTS")}
                    className="text-xs font-bold text-[#0d9488] hover:underline"
                  >
                    Ver Todos ({bizProjects.length})
                  </button>
                </div>

                <div className="space-y-2">
                  {bizProjects.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">Nenhum projeto em curso.</p>
                  ) : (
                    bizProjects.slice(0, 3).map((p) => (
                      <div key={p.id} className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-900 truncate">{p.name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold border bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]">
                            {p.status}
                          </span>
                        </div>
                        {p.estimatedValue && (
                          <div className="text-[11px] font-semibold text-[#0d9488]">
                            {p.estimatedValue}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Compromissos Card */}
              <div className="bg-white rounded-xl p-5 border border-[#e2e8f0] shadow-xs">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#e2e8f0]">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#0d9488]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Compromissos ({bizName})
                    </h3>
                  </div>
                  <button
                    onClick={() => openNewEventModal()}
                    className="p-1 text-[#0d9488] hover:text-[#0f766e]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="py-3 space-y-2.5">
                  {events.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">
                      Nenhum evento agendado para este negócio.
                    </p>
                  ) : (
                    events.slice(0, 3).map((e) => (
                      <div
                        key={e.id}
                        className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] space-y-1"
                      >
                        <div className="text-xs font-bold text-slate-900">{e.title}</div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <Clock className="w-3 h-3 text-[#0d9488]" />
                          <span>{format(new Date(e.date), "dd MMM")}</span>
                          <span>•</span>
                          <span>{e.start_time || "Dia todo"}</span>
                          <span>•</span>
                          <span>{EVENT_TYPE_LABELS[e.type] || e.type}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Base de Conhecimento Card */}
              <div className="bg-white rounded-xl p-5 border border-[#e2e8f0] shadow-xs">
                <div className="flex items-center justify-between pb-3.5 border-b border-[#e2e8f0]">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0d9488]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Conhecimento & Recursos
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveTab("NOTES")}
                    className="text-xs font-bold text-[#0d9488] hover:underline"
                  >
                    Ver Todas
                  </button>
                </div>

                <div className="py-3 space-y-2.5">
                  {notes.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">
                      Nenhuma nota vinculada a este negócio.
                    </p>
                  ) : (
                    notes.slice(0, 3).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => setActiveTab("NOTES")}
                        className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] cursor-pointer hover:border-[#0d9488]/50 transition-colors"
                      >
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {n.title}
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                          {(n.content || "").replace(/[#*`-]/g, "")}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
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
                    className="h-8.5 px-3.5 rounded-lg bg-[#f8fafc] text-[#0d9488] border border-[#cbd5e1] text-xs font-bold flex items-center gap-1.5 hover:bg-[#f1f5f9] transition-colors"
                  >
                    <span>{externalCrm.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#0d9488]" />
                  </a>
                )}

                <button
                  onClick={() => setIsAddingProject(!isAddingProject)}
                  className="h-8.5 px-4 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-xs border border-[#0d9488]"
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
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#0d9488]"
                  />
                  <input
                    type="text"
                    placeholder="Fase / Estado (ex: Montagem LGS)"
                    value={newProjectStatus}
                    onChange={(e) => setNewProjectStatus(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#0d9488]"
                  />
                  <input
                    type="text"
                    placeholder="Valor / Margem Estimada (ex: +45.000 €)"
                    value={newProjectValue}
                    onChange={(e) => setNewProjectValue(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-[#0d9488]"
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
                    className="h-8 px-4 rounded-lg text-xs font-extrabold bg-[#0d9488] text-white hover:bg-[#0f766e] transition-colors"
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
                  className="p-4 rounded-lg bg-[#f8fafc] hover:bg-white border border-[#e2e8f0] hover:border-[#0d9488]/50 hover:shadow-xs transition-all space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 leading-snug">
                      {p.name}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10.5px] font-semibold border shrink-0 bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]">
                      {p.status}
                    </span>
                  </div>

                  {p.location && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-[#0d9488]" />
                      <span>{p.location}</span>
                    </div>
                  )}

                  {p.estimatedValue && (
                    <div className="pt-2 border-t border-[#e2e8f0] flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-medium">{p.category}</span>
                      <span className="font-bold text-[#0d9488]">{p.estimatedValue}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === "ALL_TASKS" ? (
          <GlobalTaskList
            tasks={tasks}
            businesses={businesses}
            onToggleStatus={handleToggleTaskStatus}
            onEditTask={openEditTaskModal}
            onDeleteTask={handleDeleteTask}
            hideBusinessFilter={true}
            activeBusinessId={id}
            title={`Lista Completa de Tarefas (${bizName})`}
            subtitle="Todas as tarefas concluídas e por concluir"
          />
        ) : activeTab === "NOTES" ? (
          <NoteEditor
            notes={notes}
            businesses={businesses}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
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
                className="h-8.5 px-3.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-extrabold transition-all shadow-xs border border-[#0d9488]"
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
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]">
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
