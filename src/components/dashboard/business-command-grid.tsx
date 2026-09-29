"use client";

import { Task, Business, Note } from "@/lib/types";
import { PRIORITY_STYLES } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue } from "@/lib/task-utils";
import {
  INITIAL_OPEN_PROJECTS,
  OpenProject,
  BUSINESS_EXTERNAL_CRM_LINKS,
} from "@/lib/business-projects";
import { format, isTomorrow } from "date-fns";
import { pt } from "date-fns/locale";
import {
  CheckCircle2, Circle, Plus, ArrowUpRight, Clock,
  AlertCircle, Building2, HardHat, Home, RefreshCw,
  Sun, MoreHorizontal, Trash2, Edit2,
  FolderGit2, ExternalLink, MapPin, FileText,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api-client";

interface Props {
  businesses: Business[];
  tasks: Task[];
  notes?: Note[];
  onToggleTask: (task: Task) => void;
  onNewTask: (bizId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenNote?: (note: Note) => void;
}

function getIcon(name: string) {
  if (name.includes("Wholetailing")) return RefreshCw;
  if (name.includes("Construção")) return HardHat;
  if (name.includes("Promoção")) return Building2;
  if (name.includes("Fix")) return Home;
  if (name.includes("Renováveis")) return Sun;
  return Building2;
}

function getShortName(name: string) {
  if (name.includes("Wholetailing")) return "Wholetailing";
  if (name.includes("Construção")) return "Construção";
  if (name.includes("Promoção")) return "Promoção Imob.";
  if (name.includes("Fix")) return "Fix & Flip";
  if (name.includes("Renováveis")) return "Renováveis";
  return name;
}

function fmtDue(d?: string | Date | null) {
  if (!d) return null;
  const date = new Date(d);
  if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
  if (isTomorrow(date)) return { text: "Amanhã", isToday: false, isOverdue: false };
  return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: isTaskOverdue(date) };
}

export function BusinessCommandGrid({
  businesses,
  tasks,
  notes = [],
  onToggleTask,
  onNewTask,
  onEditTask,
  onDeleteTask,
}: Props) {
  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);
  const [showDone, setShowDone] = useState<Record<string, boolean>>({});
  const [quickInputBizId, setQuickInputBizId] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState("");
  const [isSubmittingQuick, setIsSubmittingQuick] = useState(false);
  const [selectedNotePreview, setSelectedNotePreview] = useState<Note | null>(null);
  const [mobileLayout, setMobileLayout] = useState<"grid" | "list">("grid");

  // Open projects state
  const [openProjects, setOpenProjects] = useState<OpenProject[]>(INITIAL_OPEN_PROJECTS);
  const [newProjectBizId, setNewProjectBizId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectStatus, setNewProjectStatus] = useState("");
  const [newProjectValue, setNewProjectValue] = useState("");

  const handleQuickAdd = async (bizId: string) => {
    if (!quickTitle.trim() || isSubmittingQuick) return;
    try {
      setIsSubmittingQuick(true);
      await api.createTask({
        title: quickTitle.trim(),
        business_id: bizId,
        priority: "MEDIUM",
        status: "TODO",
      });
      setQuickTitle("");
      setQuickInputBizId(null);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    } catch (e) {
      console.error("Erro ao criar tarefa rápida:", e);
    } finally {
      setIsSubmittingQuick(false);
    }
  };

  const handleCreateOpenProject = (bizId: string) => {
    if (!newProjectName.trim()) return;
    const isConstruction = bizId === "biz-construcao";
    const category = isConstruction ? "Obra em Curso" : "Oportunidade";
    const newProj: OpenProject = {
      id: `proj-${Date.now()}`,
      businessId: bizId,
      name: newProjectName.trim(),
      category,
      status: newProjectStatus.trim() || (isConstruction ? "Em Curso" : "Em Análise"),
      estimatedValue: newProjectValue.trim() || undefined,
      stageColor: isConstruction
        ? "bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]"
        : "bg-emerald-50 text-emerald-800 border-emerald-200",
    };
    setOpenProjects((prev) => [newProj, ...prev]);
    setNewProjectName("");
    setNewProjectStatus("");
    setNewProjectValue("");
    setNewProjectBizId(null);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white p-3.5 sm:px-6 rounded-xl border border-[#e2e8f0] shadow-xs relative overflow-hidden pt-4">
        <div className="h-1 w-full bg-[#0d9488] absolute top-0 left-0" />
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-6 rounded-sm bg-[#0d9488]" />
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#0f172a]">
              Os Meus Negócios & Foco Estratégico
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500 hidden xs:block">
              Tarefas diretas, projetos abertos e CRM integrado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#0d9488] bg-[#f0fdfa] px-3 py-1 rounded-full border border-[#99f6e4] self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#0d9488] animate-pulse" />
          <span>{businesses.length} Frentes Ativas</span>
        </div>
      </div>

      {/* ═══ MOBILE VIEW TOGGLE: GRADE OU LISTA (AMBAS MOSTRAM TAREFAS SEM ABRIR) ═══ */}
      <div className="flex sm:hidden items-center justify-between gap-1 p-1 bg-[#f1f5f9] rounded-xl border border-[#e2e8f0]">
        <button
          type="button"
          onClick={() => setMobileLayout("grid")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "grid"
              ? "bg-[#0d9488] text-white shadow-xs font-extrabold"
              : "text-slate-600 hover:text-[#0d9488]"
          )}
        >
          <span>▦ Em Grade</span>
          <span className={cn("text-[10px]", mobileLayout === "grid" ? "text-white/90 font-bold" : "text-slate-400")}>
            (com tarefas)
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileLayout("list")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "list"
              ? "bg-[#0d9488] text-white shadow-xs font-extrabold"
              : "text-slate-600 hover:text-[#0d9488]"
          )}
        >
          <span>≡ Em Lista</span>
          <span className={cn("text-[10px]", mobileLayout === "list" ? "text-white/90 font-bold" : "text-slate-400")}>
            (expandida)
          </span>
        </button>
      </div>

      {/* ═══ 1. MOBILE GRADE VIEW (2 COLUNAS COM TAREFAS DIRETAS SEM ABRIR) ═══ */}
      {mobileLayout === "grid" && (
        <div className="grid grid-cols-2 gap-2.5 sm:hidden">
          {businesses.map((biz) => {
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
            const topTasks = pendingTasks.slice(0, 3);
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

            return (
              <div
                key={biz.id}
                className="bg-white border border-[#e2e8f0] rounded-xl p-3 flex flex-col justify-between hover:border-[#cbd5e1] transition-all shadow-xs relative overflow-hidden group min-h-[210px]"
              >
                {/* Straight Top Accent Line */}
                <div
                  className="h-1.5 w-full absolute top-0 left-0 bg-[#0d9488]"
                />

                {/* Card Top: Icon + Name + Link */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs bg-[#f0fdfa] border border-[#99f6e4] text-[#0d9488]"
                    >
                      <BizIcon className="w-4 h-4 text-[#0d9488]" />
                    </div>

                    <div className="flex items-center gap-1">
                      {externalCrm && (
                        <a
                          href={externalCrm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-1.5 py-0.5 rounded-md bg-[#f0fdfa] text-[#0d9488] text-[10px] font-bold border border-[#99f6e4]"
                          title={externalCrm.label}
                        >
                          CRM ↗
                        </a>
                      )}
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="w-6 h-6 rounded-md border border-[#cbd5e1] text-slate-500 hover:text-[#0d9488] hover:bg-[#f8fafc] flex items-center justify-center transition-colors"
                        title="Ver página completa"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <Link
                    href={`/businesses/${biz.id}`}
                    className="font-bold text-xs text-slate-900 hover:text-[#0d9488] transition-colors line-clamp-1 block"
                  >
                    {shortName}
                  </Link>

                  {/* ═══ TAREFAS VISÍVEIS DIRETAMENTE NO BLOCO (SEM PRECISAR DE ABRIR) ═══ */}
                  <div className="pt-2 border-t border-[#e2e8f0] space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#0d9488] uppercase tracking-wider">
                        Tarefas ({pendingTasks.length})
                      </span>
                    </div>

                    {topTasks.length === 0 ? (
                      <div className="py-2 text-center text-[10.5px] text-slate-400 italic bg-[#f8fafc] rounded-lg border border-[#e2e8f0]">
                        Sem tarefas ✓
                      </div>
                    ) : (
                      topTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-start gap-1.5 p-1.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-left"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(t)}
                            className="mt-0.5 shrink-0 transition-transform active:scale-75 text-[#0d9488] hover:text-[#0f766e]"
                            title="Marcar concluída"
                          >
                            <Circle className="w-3.5 h-3.5 text-[#0d9488]" />
                          </button>
                          <span className="text-[11px] font-semibold text-slate-900 line-clamp-2 leading-tight flex-1">
                            {t.title}
                          </span>
                        </div>
                      ))
                    )}

                    {pendingTasks.length > 3 && (
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[10px] font-bold text-[#0d9488] hover:underline block text-center pt-0.5"
                      >
                        +{pendingTasks.length - 3} mais tarefas
                      </Link>
                    )}
                  </div>
                </div>

                {/* Footer Quick Action */}
                <div className="pt-2.5 mt-2 border-t border-[#e2e8f0]">
                  <button
                    onClick={() => onNewTask(biz.id)}
                    className="w-full py-1.5 px-2 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-[11px] font-extrabold flex items-center justify-center gap-1 transition-all active:scale-95 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-white stroke-[3]" />
                    <span>Nova Tarefa</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ 2. MOBILE LISTA VIEW (EXPANDIDA COM TAREFAS COMPLETAS) ═══ */}
      {mobileLayout === "list" && (
        <div className="space-y-3 sm:hidden">
          {businesses.map((biz) => {
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const doneTasks = bizTasks.filter((t) => t.status === "DONE");
            const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
            const isDoneVisible = showDone[biz.id] ?? false;
            const displayed = isDoneVisible ? bizTasks : pendingTasks;
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

            return (
              <div
                key={biz.id}
                className="bg-white rounded-xl border border-[#e2e8f0] shadow-xs overflow-hidden"
              >
                {/* Accent top line */}
                <div className="h-1.5 w-full bg-[#0d9488]" />

                {/* Header */}
                <div className="p-3.5 border-b border-[#e2e8f0] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 shadow-2xs bg-[#f0fdfa] border border-[#99f6e4] text-[#0d9488]"
                    >
                      <BizIcon className="w-4.5 h-4.5 text-[#0d9488]" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="font-bold text-sm text-slate-900 hover:text-[#0d9488] transition-colors truncate block"
                      >
                        {shortName}
                      </Link>
                      <span className="text-[11px] font-semibold text-[#0d9488]">
                        {pendingTasks.length} {pendingTasks.length === 1 ? "tarefa pendente" : "tarefas pendentes"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 rounded-lg bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4] text-xs font-bold flex items-center gap-1"
                      >
                        <span>CRM</span>
                        <ExternalLink className="w-3 h-3 text-[#0d9488]" />
                      </a>
                    )}
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-2.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-extrabold flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-white" />
                      <span>Tarefa</span>
                    </button>
                  </div>
                </div>

                {/* Task List under the business */}
                <div className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs pb-1">
                    <span className="text-[11px] font-bold text-[#0d9488] uppercase tracking-wider">
                      Tarefas a Fazer
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-semibold text-[#0d9488] hover:underline"
                      >
                        {isDoneVisible ? `Ocultar feitas` : `Ver ${doneTasks.length} feitas`}
                      </button>
                    )}
                  </div>

                  {displayed.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2 text-center bg-[#f8fafc] rounded-lg border border-[#e2e8f0]">
                      Nenhuma tarefa pendente neste negócio.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {displayed.map((task) => {
                        const isDone = task.status === "DONE";
                        const pStyle = PRIORITY_STYLES[task.priority];
                        const due = fmtDue(task.due_date);

                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "flex items-start gap-2.5 p-2.5 rounded-lg border transition-all",
                              isDone ? "bg-[#f8fafc]/50 border-[#e2e8f0] opacity-50" : "bg-[#f8fafc] border-[#e2e8f0]"
                            )}
                          >
                            <button
                              onClick={() => onToggleTask(task)}
                              className="mt-0.5 shrink-0 transition-transform active:scale-75"
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4.5 h-4.5 text-[#0d9488]" />
                              ) : (
                                <Circle className="w-4.5 h-4.5 text-[#0d9488] hover:text-[#0f766e]" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-xs font-semibold text-slate-900 block leading-snug",
                                  isDone && "line-through text-slate-400"
                                )}
                              >
                                {task.title}
                              </span>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span className={cn("px-1.5 py-0.2 rounded text-[9.5px] font-semibold", pStyle.badge)}>
                                  {pStyle.label}
                                </span>
                                {due && !isDone && (
                                  <span className={cn(
                                    "text-[9.5px] font-semibold px-1.5 py-0.2 rounded",
                                    due.isOverdue ? "bg-red-50 text-red-700 border border-red-200" : "bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]"
                                  )}>
                                    {due.text}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline quick task */}
                  <div className="pt-2">
                    {quickInputBizId === biz.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          placeholder="Tarefa rápida... Prime Enter"
                          value={quickTitle}
                          onChange={(e) => setQuickTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleQuickAdd(biz.id);
                            if (e.key === "Escape") { setQuickInputBizId(null); setQuickTitle(""); }
                          }}
                          className="flex-1 h-8 px-2.5 rounded-lg text-xs bg-white border border-[#0d9488] text-slate-900 focus:outline-none"
                        />
                        <button
                          onClick={() => handleQuickAdd(biz.id)}
                          disabled={isSubmittingQuick || !quickTitle.trim()}
                          className="h-8 px-2.5 rounded-lg bg-[#0d9488] text-white text-xs font-extrabold hover:bg-[#0f766e]"
                        >
                          Ok
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                        className="w-full py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-[#0d9488] bg-[#f8fafc] border border-dashed border-[#cbd5e1] flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#0d9488]" />
                        <span>Adicionar tarefa rápida</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ DESKTOP & TABLET VIEW: FULL EXECUTIVE BUSINESS COMMAND CARDS ═══ */}
      <div className="hidden sm:grid sm:grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {businesses.map((biz) => {
          const BizIcon = getIcon(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const doneTasks = bizTasks.filter((t) => t.status === "DONE");
          const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
          const isDoneVisible = showDone[biz.id] ?? false;
          const displayed = isDoneVisible ? bizTasks : pendingTasks;
          const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];
          const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

          return (
            <div
              key={biz.id}
              className="bg-white rounded-xl border border-[#e2e8f0] hover:border-[#cbd5e1] shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col relative"
            >
              {/* Straight accent header line combining sharp and rounded design */}
              <div className="h-1.5 w-full bg-[#0d9488]" />

              {/* Card Header & Status Summary */}
              <div className="p-4 sm:p-5 border-b border-[#e2e8f0] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Icon */}
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-2xs bg-[#f0fdfa] border border-[#99f6e4] text-[#0d9488]"
                    >
                      <BizIcon className="w-5 h-5 text-[#0d9488]" />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[15px] font-bold text-slate-900 hover:text-[#0d9488] transition-colors truncate block"
                      >
                        {biz.name}
                      </Link>
                      <p className="text-[12px] text-slate-500 line-clamp-1 mt-0.5">
                        {biz.description}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 rounded-lg bg-[#f0fdfa] hover:bg-[#ccfbf1] text-[#0d9488] border border-[#99f6e4] text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                        title={externalCrm.label}
                      >
                        <span>{biz.id === "biz-wholetailing" ? "CRM" : "Portal Obras"}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#0d9488]" />
                      </a>
                    )}

                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-3 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors shadow-xs"
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5 text-white" />
                      <span>Tarefa</span>
                    </button>

                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-8 w-8 rounded-lg border border-[#cbd5e1] text-slate-500 hover:text-[#0d9488] hover:bg-[#f8fafc] flex items-center justify-center transition-colors"
                      title="Ver página completa"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* ═══ PROJETOS ABERTOS & OPORTUNIDADES (DEALS / OBRAS EM CURSO) ═══ */}
                <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-3.5 h-3.5 text-[#0d9488]" />
                      <span className="text-[11px] font-bold text-slate-900 uppercase tracking-wider">
                        {biz.id === "biz-construcao"
                          ? "Obras em Curso (Projetos Ativos)"
                          : "Projetos Abertos & Oportunidades"}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]">
                        {bizProjects.length}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        setNewProjectBizId(newProjectBizId === biz.id ? null : biz.id)
                      }
                      className="text-[11px] font-bold text-[#0d9488] hover:text-[#0f766e] transition-colors"
                    >
                      {newProjectBizId === biz.id ? "Cancelar" : "+ Adicionar"}
                    </button>
                  </div>

                  {/* Form to add project inline */}
                  {newProjectBizId === biz.id && (
                    <div className="p-2.5 rounded-lg bg-white border border-[#99f6e4] space-y-2 mt-2 animate-in shadow-xs">
                      <input
                        type="text"
                        placeholder={
                          biz.id === "biz-construcao"
                            ? "Ex: Obra Moradia Cascais..."
                            : "Ex: Deal Apartamento Parede..."
                        }
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#f8fafc] border border-[#cbd5e1] text-xs font-medium text-slate-900 focus:outline-none focus:border-[#0d9488]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Fase / Estado (ex: Licenciamento)"
                          value={newProjectStatus}
                          onChange={(e) => setNewProjectStatus(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#f8fafc] border border-[#cbd5e1] text-xs font-medium text-slate-900 focus:outline-none focus:border-[#0d9488]"
                        />
                        <input
                          type="text"
                          placeholder="Valor / Margem (opcional)"
                          value={newProjectValue}
                          onChange={(e) => setNewProjectValue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#f8fafc] border border-[#cbd5e1] text-xs font-medium text-slate-900 focus:outline-none focus:border-[#0d9488]"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNewProjectBizId(null)}
                          className="h-7 px-2.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-200 border border-slate-300"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateOpenProject(biz.id)}
                          className="h-7 px-3 rounded-lg text-xs font-bold bg-[#0d9488] text-white hover:bg-[#0f766e]"
                        >
                          Guardar Projeto
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Project items list */}
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                    {bizProjects.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic py-1">
                        Nenhum projeto ou oportunidade em curso.
                      </p>
                    ) : (
                      bizProjects.map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-lg bg-white hover:bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {p.name}
                              </span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-semibold border bg-[#f0fdfa] text-[#0d9488] border-[#99f6e4]"
                              >
                                {p.status}
                              </span>
                            </div>
                            {p.location && (
                              <div className="flex items-center gap-1 text-[10.5px] text-slate-500 mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-[#0d9488]" />
                                <span className="truncate">{p.location}</span>
                              </div>
                            )}
                          </div>

                          {p.estimatedValue && (
                            <span className="text-[11px] font-bold text-[#0d9488] shrink-0 bg-[#f0fdfa] px-2 py-0.5 rounded border border-[#99f6e4]">
                              {p.estimatedValue}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Task list section */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-bold text-[#0d9488] uppercase tracking-wider">
                      {pendingTasks.length > 0 ? `${pendingTasks.length} tarefas por fazer` : "Tudo em dia ✓"}
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-semibold text-slate-500 hover:text-[#0d9488] transition-colors"
                      >
                        {isDoneVisible ? `Ocultar ${doneTasks.length} feitas` : `Ver ${doneTasks.length} concluídas`}
                      </button>
                    )}
                  </div>

                  {bizTasks.length === 0 ? (
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="w-full py-6 rounded-lg border border-dashed border-[#cbd5e1] text-xs font-semibold text-slate-500 hover:text-[#0d9488] hover:bg-[#f8fafc] transition-colors text-center"
                    >
                      + Adicionar primeira tarefa
                    </button>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {displayed.map((task) => {
                        const isDone = task.status === "DONE";
                        const pStyle = PRIORITY_STYLES[task.priority];
                        const due = fmtDue(task.due_date);

                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "group/t flex items-center gap-2.5 p-2.5 rounded-lg border transition-all cursor-default",
                              isDone
                                ? "bg-[#f8fafc]/50 border-[#e2e8f0] opacity-50"
                                : "bg-[#f8fafc] border-[#e2e8f0] hover:border-[#cbd5e1] shadow-2xs"
                            )}
                          >
                            {/* Toggle button */}
                            <button
                              onClick={() => onToggleTask(task)}
                              className="shrink-0 transition-transform active:scale-75"
                              title={isDone ? "Marcar como a fazer" : "Marcar como feita"}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-5 h-5 text-[#0d9488]" />
                              ) : (
                                <Circle className="w-5 h-5 text-[#0d9488] hover:text-[#0f766e] transition-colors" />
                              )}
                            </button>

                            {/* Title */}
                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-[13px] font-semibold text-slate-900 block leading-snug",
                                  isDone && "line-through text-slate-400"
                                )}
                              >
                                {task.title}
                              </span>
                              {task.description && !isDone && (
                                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                  {task.description}
                                </p>
                              )}
                            </div>

                            {/* Badges */}
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold", pStyle.badge)}>
                                {pStyle.label}
                              </span>

                              {due && !isDone && (
                                <span
                                  className={cn(
                                    "flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded",
                                    due.isOverdue
                                      ? "bg-red-50 text-red-700 border border-red-200"
                                      : due.isToday
                                      ? "bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4]"
                                      : "bg-white text-slate-600 border border-[#e2e8f0]"
                                  )}
                                >
                                  {due.isOverdue ? <AlertCircle className="w-3 h-3 text-[#0d9488]" /> : <Clock className="w-3 h-3 text-[#0d9488]" />}
                                  <span>{due.text}</span>
                                </span>
                              )}

                              {/* Action menu */}
                              <div className="relative">
                                <button
                                  onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-slate-200 text-slate-500"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                                {menuTaskId === task.id && (
                                  <div className="absolute right-0 top-7 z-30 w-32 rounded-lg bg-white border border-[#e2e8f0] py-1 shadow-xl">
                                    <button
                                      onClick={() => { setMenuTaskId(null); onEditTask(task); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-[#f8fafc] hover:text-[#0d9488] flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-[#0d9488]" />
                                      <span>Editar</span>
                                    </button>
                                    <button
                                      onClick={() => { setMenuTaskId(null); onDeleteTask(task.id); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Eliminar</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Inline quick task adder */}
                <div className="mt-3 pt-3 border-t border-[#e2e8f0]">
                  {quickInputBizId === biz.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        autoFocus
                        placeholder="O que precisas de fazer? Prime Enter..."
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleQuickAdd(biz.id);
                          if (e.key === "Escape") { setQuickInputBizId(null); setQuickTitle(""); }
                        }}
                        className="flex-1 h-8 px-3 rounded-lg text-xs font-medium bg-white border border-[#0d9488] focus:outline-none text-slate-900"
                      />
                      <button
                        onClick={() => handleQuickAdd(biz.id)}
                        disabled={isSubmittingQuick || !quickTitle.trim()}
                        className="h-8 px-3 rounded-lg bg-[#0d9488] text-white text-xs font-extrabold hover:bg-[#0f766e] transition-colors disabled:opacity-50"
                      >
                        {isSubmittingQuick ? "..." : "Adicionar"}
                      </button>
                      <button
                        onClick={() => { setQuickInputBizId(null); setQuickTitle(""); }}
                        className="h-8 px-2 rounded-lg text-xs text-slate-500 hover:bg-slate-100"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                      className="w-full py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-[#0d9488] bg-[#f8fafc] hover:bg-[#f0fdfa] transition-colors flex items-center justify-center gap-1.5 border border-dashed border-[#cbd5e1]"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#0d9488]" />
                      <span>Adicionar tarefa rápida</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Note preview modal */}
      {selectedNotePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in"
          onClick={() => setSelectedNotePreview(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-xl p-6 border border-[#e2e8f0] shadow-2xl space-y-4 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#e2e8f0]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#0d9488]" />
                <h3 className="text-base font-bold text-slate-900">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                ✕
              </button>
            </div>
            <div className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {selectedNotePreview.content}
            </div>
            <div className="pt-3 border-t border-[#e2e8f0] flex justify-end">
              <Link
                href="/notes"
                className="px-4 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-extrabold hover:bg-[#0f766e] transition-colors"
              >
                Abrir na Base de Conhecimento
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
