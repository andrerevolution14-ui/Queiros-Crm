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
        ? "bg-amber-50 text-amber-800 border-amber-200"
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white p-3.5 sm:px-6 rounded-2xl border border-[#e4e4e7] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-6 rounded-full bg-gradient-to-b from-[#d97706] to-[#f59e0b]" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#09090b]">
              Os Meus Negócios & Foco Estratégico
            </h2>
            <p className="text-[11px] sm:text-xs text-[#71717a] hidden xs:block">
              Tarefas diretas, projetos abertos e CRM integrado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#52525b]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{businesses.length} Frentes Ativas</span>
        </div>
      </div>

      {/* ═══ MOBILE VIEW TOGGLE: GRADE OU LISTA (AMBAS MOSTRAM TAREFAS SEM ABRIR) ═══ */}
      <div className="flex sm:hidden items-center justify-between gap-1 p-1 bg-[#f4f4f5] rounded-xl border border-[#e4e4e7]">
        <button
          type="button"
          onClick={() => setMobileLayout("grid")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "grid"
              ? "bg-white text-black shadow-2xs border border-[#e4e4e7]"
              : "text-[#71717a] hover:text-black"
          )}
        >
          <span>▦ Em Grade</span>
          <span className="text-[10px] text-[#71717a] font-normal">(com tarefas)</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileLayout("list")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "list"
              ? "bg-white text-black shadow-2xs border border-[#e4e4e7]"
              : "text-[#71717a] hover:text-black"
          )}
        >
          <span>≡ Em Lista</span>
          <span className="text-[10px] text-[#71717a] font-normal">(expandida)</span>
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
                className="bg-white border border-[#e4e4e7] rounded-2xl p-3 flex flex-col justify-between hover:border-black/30 transition-all shadow-xs relative overflow-hidden group min-h-[200px]"
              >
                {/* Top Accent Line */}
                <div
                  className="h-1.5 w-full absolute top-0 left-0"
                  style={{ backgroundColor: biz.color_code }}
                />

                {/* Card Top: Icon + Name + Link */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                      style={{
                        backgroundColor: `${biz.color_code}15`,
                        border: `1px solid ${biz.color_code}35`,
                      }}
                    >
                      <BizIcon className="w-4 h-4" style={{ color: biz.color_code }} />
                    </div>

                    <div className="flex items-center gap-1">
                      {externalCrm && (
                        <a
                          href={externalCrm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-1.5 py-0.5 rounded-md bg-sky-50 text-sky-800 text-[10px] font-bold border border-sky-200"
                          title={externalCrm.label}
                        >
                          ↗
                        </a>
                      )}
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="w-6 h-6 rounded-lg border border-[#e4e4e7] text-[#71717a] hover:text-black hover:bg-[#f4f4f5] flex items-center justify-center transition-colors"
                        title="Ver página completa"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <Link
                    href={`/businesses/${biz.id}`}
                    className="font-bold text-xs text-[#09090b] hover:text-[#d97706] transition-colors line-clamp-1 block"
                  >
                    {shortName}
                  </Link>

                  {/* ═══ TAREFAS VISÍVEIS DIRETAMENTE NO BLOCO (SEM PRECISAR DE ABRIR) ═══ */}
                  <div className="pt-2 border-t border-[#f4f4f5] space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#71717a] uppercase tracking-wider">
                        Tarefas ({pendingTasks.length})
                      </span>
                    </div>

                    {topTasks.length === 0 ? (
                      <div className="py-2 text-center text-[10.5px] text-[#71717a] italic bg-[#f8fafc] rounded-lg border border-[#e4e4e7]">
                        Sem tarefas ✓
                      </div>
                    ) : (
                      topTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-start gap-1.5 p-1.5 rounded-lg bg-[#f8fafc] border border-[#e4e4e7] text-left"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleTask(t)}
                            className="mt-0.5 shrink-0 transition-transform active:scale-75 text-zinc-400 hover:text-[#d97706]"
                            title="Marcar concluída"
                          >
                            <Circle className="w-3.5 h-3.5 text-zinc-400 hover:text-[#d97706]" />
                          </button>
                          <span className="text-[11px] font-semibold text-[#09090b] line-clamp-2 leading-tight flex-1">
                            {t.title}
                          </span>
                        </div>
                      ))
                    )}

                    {pendingTasks.length > 3 && (
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[10px] font-bold text-[#d97706] hover:underline block text-center pt-0.5"
                      >
                        +{pendingTasks.length - 3} mais tarefas
                      </Link>
                    )}
                  </div>
                </div>

                {/* Footer Quick Action */}
                <div className="pt-2.5 mt-2 border-t border-[#f4f4f5]">
                  <button
                    onClick={() => onNewTask(biz.id)}
                    className="w-full py-1.5 px-2 rounded-xl bg-black hover:bg-zinc-800 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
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
                className="bg-white rounded-2xl border border-[#e4e4e7] shadow-xs overflow-hidden"
              >
                {/* Accent top line */}
                <div className="h-1.5 w-full" style={{ backgroundColor: biz.color_code }} />

                {/* Header */}
                <div className="p-3.5 border-b border-[#f4f4f5] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                      style={{
                        backgroundColor: `${biz.color_code}15`,
                        border: `1px solid ${biz.color_code}35`,
                      }}
                    >
                      <BizIcon className="w-4.5 h-4.5" style={{ color: biz.color_code }} />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="font-bold text-sm text-[#09090b] hover:text-[#d97706] transition-colors truncate block"
                      >
                        {shortName}
                      </Link>
                      <span className="text-[11px] font-semibold text-[#71717a]">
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
                        className="h-8 px-2.5 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1"
                      >
                        <span>CRM</span>
                        <ExternalLink className="w-3 h-3 text-sky-600" />
                      </a>
                    )}
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span>Tarefa</span>
                    </button>
                  </div>
                </div>

                {/* Task List under the business */}
                <div className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs pb-1">
                    <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-wider">
                      Tarefas a Fazer
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-semibold text-[#d97706] hover:underline"
                      >
                        {isDoneVisible ? `Ocultar feitas` : `Ver ${doneTasks.length} feitas`}
                      </button>
                    )}
                  </div>

                  {displayed.length === 0 ? (
                    <p className="text-xs text-[#71717a] italic py-2 text-center bg-[#f8fafc] rounded-xl border border-[#e4e4e7]">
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
                              "flex items-start gap-2.5 p-2.5 rounded-xl border transition-all",
                              isDone ? "bg-[#f4f4f5]/60 border-[#e4e4e7] opacity-60" : "bg-[#ffffff] border-[#e4e4e7]"
                            )}
                          >
                            <button
                              onClick={() => onToggleTask(task)}
                              className="mt-0.5 shrink-0 transition-transform active:scale-75"
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 fill-emerald-50" />
                              ) : (
                                <Circle className="w-4.5 h-4.5 text-zinc-300 hover:text-[#d97706]" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-xs font-semibold text-[#09090b] block leading-snug",
                                  isDone && "line-through text-[#71717a]"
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
                                    due.isOverdue ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-amber-50 text-amber-800 border border-amber-200"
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
                          className="flex-1 h-8 px-2.5 rounded-lg text-xs bg-[#f4f4f5] border border-[#d97706] text-[#09090b] focus:outline-none"
                        />
                        <button
                          onClick={() => handleQuickAdd(biz.id)}
                          disabled={isSubmittingQuick || !quickTitle.trim()}
                          className="h-8 px-2.5 rounded-lg bg-black text-white text-xs font-bold"
                        >
                          Ok
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                        className="w-full py-1.5 rounded-lg text-xs font-semibold text-[#71717a] hover:text-[#09090b] bg-[#f8fafc] border border-dashed border-[#e4e4e7] flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#d97706]" />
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
              className="bg-white rounded-2xl border border-[#e4e4e7] hover:border-black/30 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Colored accent line */}
              <div className="h-1.5 w-full" style={{ backgroundColor: biz.color_code }} />

              {/* Card Header & Status Summary */}
              <div className="p-4 sm:p-5 border-b border-[#f4f4f5] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Icon */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                      style={{
                        backgroundColor: `${biz.color_code}15`,
                        border: `1px solid ${biz.color_code}35`,
                      }}
                    >
                      <BizIcon className="w-5 h-5" style={{ color: biz.color_code }} />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[15px] font-bold text-[#09090b] hover:text-[#d97706] transition-colors truncate block"
                      >
                        {biz.name}
                      </Link>
                      <p className="text-[12px] text-[#71717a] line-clamp-1 mt-0.5">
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
                        className="h-8 px-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                        title={externalCrm.label}
                      >
                        <span>{biz.id === "biz-wholetailing" ? "CRM" : "Portal Obras"}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                      </a>
                    )}

                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-3 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs border border-black"
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span>Tarefa</span>
                    </button>

                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-8 w-8 rounded-xl border border-[#e4e4e7] text-[#71717a] hover:text-black hover:bg-[#f4f4f5] flex items-center justify-center transition-colors"
                      title="Ver página completa"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* ═══ PROJETOS ABERTOS & OPORTUNIDADES (DEALS / OBRAS EM CURSO) ═══ */}
                <div className="p-3 rounded-xl bg-[#f8fafc] border border-[#e4e4e7] shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-3.5 h-3.5 text-[#d97706]" />
                      <span className="text-[11px] font-bold text-[#09090b] uppercase tracking-wider">
                        {biz.id === "biz-construcao"
                          ? "Obras em Curso (Projetos Ativos)"
                          : "Projetos Abertos & Oportunidades"}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-white text-[#52525b] border border-[#e4e4e7]">
                        {bizProjects.length}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        setNewProjectBizId(newProjectBizId === biz.id ? null : biz.id)
                      }
                      className="text-[11px] font-bold text-[#d97706] hover:text-[#b45309] transition-colors"
                    >
                      {newProjectBizId === biz.id ? "Cancelar" : "+ Adicionar"}
                    </button>
                  </div>

                  {/* Form to add project inline */}
                  {newProjectBizId === biz.id && (
                    <div className="p-2.5 rounded-lg bg-white border border-[#e4e4e7] space-y-2 mt-2 animate-in shadow-2xs">
                      <input
                        type="text"
                        placeholder={
                          biz.id === "biz-construcao"
                            ? "Ex: Obra Moradia Cascais..."
                            : "Ex: Deal Apartamento Parede..."
                        }
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] text-xs font-medium text-[#09090b] focus:outline-none focus:border-[#d97706]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Fase / Estado (ex: Licenciamento)"
                          value={newProjectStatus}
                          onChange={(e) => setNewProjectStatus(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] text-xs font-medium text-[#09090b] focus:outline-none focus:border-[#d97706]"
                        />
                        <input
                          type="text"
                          placeholder="Valor / Margem (opcional)"
                          value={newProjectValue}
                          onChange={(e) => setNewProjectValue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#f4f4f5] border border-[#e4e4e7] text-xs font-medium text-[#09090b] focus:outline-none focus:border-[#d97706]"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNewProjectBizId(null)}
                          className="h-7 px-2.5 rounded-lg text-xs font-semibold text-[#71717a] hover:bg-[#f4f4f5] border border-[#e4e4e7]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateOpenProject(biz.id)}
                          className="h-7 px-3 rounded-lg text-xs font-bold bg-[#d97706] text-white hover:bg-[#b45309]"
                        >
                          Guardar Projeto
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Project items list */}
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                    {bizProjects.length === 0 ? (
                      <p className="text-[11px] text-[#71717a] italic py-1">
                        Nenhum projeto ou oportunidade em curso.
                      </p>
                    ) : (
                      bizProjects.map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-lg bg-white hover:bg-[#f4f4f5] border border-[#e4e4e7] flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-[#09090b] truncate">
                                {p.name}
                              </span>
                              <span
                                className={cn(
                                  "px-1.5 py-0.5 rounded text-[10px] font-semibold border",
                                  p.stageColor
                                )}
                              >
                                {p.status}
                              </span>
                            </div>
                            {p.location && (
                              <div className="flex items-center gap-1 text-[10.5px] text-[#71717a] mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-[#d97706]" />
                                <span className="truncate">{p.location}</span>
                              </div>
                            )}
                          </div>

                          {p.estimatedValue && (
                            <span className="text-[11px] font-bold text-[#09090b] shrink-0 bg-[#f4f4f5] px-2 py-0.5 rounded border border-[#e4e4e7]">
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
                    <span className="text-[11px] font-bold text-[#71717a] uppercase tracking-wider">
                      {pendingTasks.length > 0 ? `${pendingTasks.length} tarefas por fazer` : "Tudo em dia ✓"}
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-semibold text-[#71717a] hover:text-[#09090b] transition-colors"
                      >
                        {isDoneVisible ? `Ocultar ${doneTasks.length} feitas` : `Ver ${doneTasks.length} concluídas`}
                      </button>
                    )}
                  </div>

                  {bizTasks.length === 0 ? (
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="w-full py-6 rounded-xl border border-dashed border-[#e4e4e7] text-xs font-semibold text-[#71717a] hover:text-[#09090b] hover:bg-[#f8fafc] transition-colors text-center"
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
                              "group/t flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-default",
                              isDone
                                ? "bg-[#f4f4f5]/60 border-[#e4e4e7] opacity-60"
                                : "bg-white border-[#e4e4e7] hover:border-black/30 hover:shadow-2xs"
                            )}
                          >
                            {/* Toggle button */}
                            <button
                              onClick={() => onToggleTask(task)}
                              className="shrink-0 transition-transform active:scale-75"
                              title={isDone ? "Marcar como a fazer" : "Marcar como feita"}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50" />
                              ) : (
                                <Circle className="w-5 h-5 text-zinc-300 hover:text-[#d97706] transition-colors" />
                              )}
                            </button>

                            {/* Title */}
                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-[13px] font-semibold text-[#09090b] block leading-snug",
                                  isDone && "line-through text-[#71717a]"
                                )}
                              >
                                {task.title}
                              </span>
                              {task.description && !isDone && (
                                <p className="text-[11px] text-[#71717a] line-clamp-1 mt-0.5">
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
                                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                                      : due.isToday
                                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                                      : "bg-[#f4f4f5] text-[#52525b] border border-[#e4e4e7]"
                                  )}
                                >
                                  {due.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-600" /> : <Clock className="w-3 h-3 text-[#d97706]" />}
                                  <span>{due.text}</span>
                                </span>
                              )}

                              {/* Action menu */}
                              <div className="relative">
                                <button
                                  onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-[#f4f4f5] text-[#71717a]"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                                {menuTaskId === task.id && (
                                  <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-white border border-[#e4e4e7] py-1 shadow-xl">
                                    <button
                                      onClick={() => { setMenuTaskId(null); onEditTask(task); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#09090b] hover:bg-[#f4f4f5] flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-[#d97706]" />
                                      <span>Editar</span>
                                    </button>
                                    <button
                                      onClick={() => { setMenuTaskId(null); onDeleteTask(task.id); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2"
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
                <div className="mt-3 pt-3 border-t border-[#f4f4f5]">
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
                        className="flex-1 h-8 px-3 rounded-lg text-xs font-medium bg-[#f4f4f5] border border-[#d97706] focus:outline-none text-[#09090b]"
                      />
                      <button
                        onClick={() => handleQuickAdd(biz.id)}
                        disabled={isSubmittingQuick || !quickTitle.trim()}
                        className="h-8 px-3 rounded-lg bg-black text-white text-xs font-bold hover:bg-zinc-800 transition-colors disabled:opacity-50"
                      >
                        {isSubmittingQuick ? "..." : "Adicionar"}
                      </button>
                      <button
                        onClick={() => { setQuickInputBizId(null); setQuickTitle(""); }}
                        className="h-8 px-2 rounded-lg text-xs text-[#71717a] hover:bg-[#f4f4f5]"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                      className="w-full py-1.5 rounded-lg text-xs font-semibold text-[#71717a] hover:text-[#09090b] hover:bg-[#f8fafc] transition-colors flex items-center justify-center gap-1.5 border border-dashed border-[#e4e4e7]"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#d97706]" />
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
            className="w-full max-w-lg bg-white rounded-2xl p-6 border border-[#e4e4e7] shadow-2xl space-y-4 text-[#09090b]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#f4f4f5]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#d97706]" />
                <h3 className="text-base font-bold text-[#09090b]">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-[#f4f4f5] text-[#71717a]"
              >
                ✕
              </button>
            </div>
            <div className="text-xs sm:text-sm text-[#52525b] whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {selectedNotePreview.content}
            </div>
            <div className="pt-3 border-t border-[#f4f4f5] flex justify-end">
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-black text-white text-xs font-bold hover:bg-zinc-800 transition-colors"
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
