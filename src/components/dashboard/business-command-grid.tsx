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
        ? "bg-amber-950/60 text-amber-300 border-amber-800"
        : "bg-emerald-950/60 text-emerald-300 border-emerald-800",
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#121215] p-3.5 sm:px-6 rounded-2xl border border-[#222226] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-6 rounded-full bg-gradient-to-b from-[#d97706] to-[#f59e0b]" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#f4f4f6]">
              Os Meus Negócios & Foco Estratégico
            </h2>
            <p className="text-[11px] sm:text-xs text-[#a1a1aa] hidden xs:block">
              Projetos abertos, obras em curso, tarefas e CRM integrado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#a1a1aa]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{businesses.length} Frentes Ativas</span>
        </div>
      </div>

      {/* ═══ MOBILE VIEW: BLOCOS EM GRADE 2-COLUNAS (SEM TOQUE DIRETO, SEM LISTAS LONGAS) ═══ */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {businesses.map((biz) => {
          const BizIcon = getIcon(biz.name);
          const shortName = getShortName(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
          const urgentTasks = pendingTasks.filter((t) => t.priority === "URGENT" || t.priority === "HIGH");
          const bizProjects = openProjects.filter((p) => p.businessId === biz.id);
          const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

          return (
            <div
              key={biz.id}
              className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 flex flex-col justify-between hover:border-[#f59e0b]/50 transition-all shadow-xs relative overflow-hidden group min-h-[175px]"
            >
              {/* Top Accent Line */}
              <div
                className="h-1 w-full absolute top-0 left-0"
                style={{ backgroundColor: biz.color_code }}
              />

              {/* Business Header */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                    style={{
                      backgroundColor: `${biz.color_code}22`,
                      border: `1px solid ${biz.color_code}40`,
                    }}
                  >
                    <BizIcon className="w-4 h-4" style={{ color: biz.color_code }} />
                  </div>

                  <Link
                    href={`/businesses/${biz.id}`}
                    className="w-7 h-7 rounded-lg border border-[#27272a] text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#1a1a20] flex items-center justify-center transition-colors"
                    title="Ver página completa"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <Link
                  href={`/businesses/${biz.id}`}
                  className="font-bold text-xs text-[#f4f4f6] hover:text-[#f59e0b] transition-colors line-clamp-1 block"
                >
                  {shortName}
                </Link>

                {/* External CRM shortcut pill if available */}
                {externalCrm && (
                  <a
                    href={externalCrm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#082f49] hover:bg-[#0369a1] text-[#38bdf8] text-[10px] font-bold border border-[#0369a1] transition-colors"
                  >
                    <span>{biz.id === "biz-wholetailing" ? "CRM ↗" : "Leads ↗"}</span>
                  </a>
                )}
              </div>

              {/* Status Counters & Quick Actions */}
              <div className="space-y-2 pt-2 border-t border-[#222226]">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={cn(
                    "font-bold",
                    pendingTasks.length > 0 ? "text-[#f59e0b]" : "text-[#71717a]"
                  )}>
                    {pendingTasks.length} {pendingTasks.length === 1 ? "tarefa" : "tarefas"}
                  </span>
                  {urgentTasks.length > 0 && (
                    <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-rose-950/80 text-rose-300 font-bold border border-rose-800">
                      {urgentTasks.length} urg
                    </span>
                  )}
                </div>

                <button
                  onClick={() => onNewTask(biz.id)}
                  className="w-full py-1.5 px-2 rounded-xl bg-[#1e1b13] hover:bg-[#342407] text-[#f59e0b] hover:text-[#fbbf24] text-[11px] font-bold flex items-center justify-center gap-1 border border-[#f59e0b]/30 transition-all active:scale-95 shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tarefa</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ═══ DESKTOP & TABLET VIEW: FULL EXECUTIVE BUSINESS COMMAND CARDS ═══ */}
      <div className="hidden sm:grid sm:grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {businesses.map((biz) => {
          const BizIcon = getIcon(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const doneTasks = bizTasks.filter((t) => t.status === "DONE");
          const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
          const isDoneVisible = showDone[biz.id] ?? false;
          const displayed = isDoneVisible ? bizTasks : pendingTasks;

          // External CRM link for this business
          const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

          // Open projects / deals for this business
          const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

          return (
            <div
              key={biz.id}
              className="bg-[#121215] rounded-2xl border border-[#222226] hover:border-[#3f3f46] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Colored accent line */}
              <div className="h-1.5 w-full" style={{ backgroundColor: biz.color_code }} />

              {/* Card Header & Status Summary */}
              <div className="p-4 sm:p-5 border-b border-[#222226] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Icon */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                      style={{
                        backgroundColor: `${biz.color_code}22`,
                        border: `1px solid ${biz.color_code}40`,
                      }}
                    >
                      <BizIcon className="w-5 h-5" style={{ color: biz.color_code }} />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[15px] font-bold text-[#f4f4f6] hover:text-[#f59e0b] transition-colors truncate block"
                      >
                        {biz.name}
                      </Link>
                      <p className="text-[12px] text-[#a1a1aa] line-clamp-1 mt-0.5">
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
                        className="h-8 px-2.5 rounded-xl bg-[#082f49] hover:bg-[#0369a1] text-[#38bdf8] border border-[#0369a1] text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                        title={externalCrm.label}
                      >
                        <span>{biz.id === "biz-wholetailing" ? "CRM" : "Portal Obras"}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#38bdf8]" />
                      </a>
                    )}

                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-3 rounded-xl bg-[#261c06] hover:bg-[#3d2c0a] text-[#f59e0b] hover:text-[#fbbf24] text-xs font-bold flex items-center gap-1.5 border border-[#f59e0b]/40 transition-colors shadow-xs"
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span>Tarefa</span>
                    </button>

                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-8 w-8 rounded-xl border border-[#27272a] text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#18181c] flex items-center justify-center transition-colors"
                      title="Ver página completa"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* ═══ PROJETOS ABERTOS & OPORTUNIDADES (DEALS / OBRAS EM CURSO) ═══ */}
                <div className="p-3 rounded-xl bg-[#16161a] border border-[#27272a] shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-3.5 h-3.5 text-[#f59e0b]" />
                      <span className="text-[11px] font-bold text-[#f4f4f6] uppercase tracking-wider">
                        {biz.id === "biz-construcao"
                          ? "Obras em Curso (Projetos Ativos)"
                          : "Projetos Abertos & Oportunidades"}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#27272a] text-[#a1a1aa]">
                        {bizProjects.length}
                      </span>
                    </div>

                    <button
                      onClick={() =>
                        setNewProjectBizId(newProjectBizId === biz.id ? null : biz.id)
                      }
                      className="text-[11px] font-bold text-[#f59e0b] hover:text-[#fbbf24] transition-colors"
                    >
                      {newProjectBizId === biz.id ? "Cancelar" : "+ Adicionar"}
                    </button>
                  </div>

                  {/* Form to add project inline */}
                  {newProjectBizId === biz.id && (
                    <div className="p-2.5 rounded-lg bg-[#121215] border border-[#27272a] space-y-2 mt-2 animate-in">
                      <input
                        type="text"
                        placeholder={
                          biz.id === "biz-construcao"
                            ? "Ex: Obra Moradia Cascais..."
                            : "Ex: Deal Apartamento Parede..."
                        }
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg bg-[#18181c] border border-[#27272a] text-xs font-medium text-[#f4f4f6] focus:outline-none focus:border-[#f59e0b]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Fase / Estado (ex: Licenciamento)"
                          value={newProjectStatus}
                          onChange={(e) => setNewProjectStatus(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#18181c] border border-[#27272a] text-xs font-medium text-[#f4f4f6] focus:outline-none focus:border-[#f59e0b]"
                        />
                        <input
                          type="text"
                          placeholder="Valor / Margem (opcional)"
                          value={newProjectValue}
                          onChange={(e) => setNewProjectValue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-[#18181c] border border-[#27272a] text-xs font-medium text-[#f4f4f6] focus:outline-none focus:border-[#f59e0b]"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNewProjectBizId(null)}
                          className="h-7 px-2.5 rounded-lg text-xs font-semibold text-[#a1a1aa] hover:bg-[#18181c] border border-[#27272a]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateOpenProject(biz.id)}
                          className="h-7 px-3 rounded-lg text-xs font-bold bg-[#f59e0b] text-[#09090b] hover:bg-[#fbbf24]"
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
                          className="p-2 rounded-lg bg-[#18181c] hover:bg-[#1f1f25] border border-[#27272a] flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-[#f4f4f6] truncate">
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
                              <div className="flex items-center gap-1 text-[10.5px] text-[#a1a1aa] mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-[#f59e0b]" />
                                <span className="truncate">{p.location}</span>
                              </div>
                            )}
                          </div>

                          {p.estimatedValue && (
                            <span className="text-[11px] font-bold text-[#f4f4f6] shrink-0 bg-[#27272a] px-2 py-0.5 rounded border border-[#3f3f46]">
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
                        className="text-xs font-semibold text-[#a1a1aa] hover:text-[#f4f4f6] transition-colors"
                      >
                        {isDoneVisible ? `Ocultar ${doneTasks.length} feitas` : `Ver ${doneTasks.length} concluídas`}
                      </button>
                    )}
                  </div>

                  {bizTasks.length === 0 ? (
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="w-full py-6 rounded-xl border border-dashed border-[#27272a] text-xs font-semibold text-[#71717a] hover:text-[#f4f4f6] hover:bg-[#18181c] transition-colors text-center"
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
                                ? "bg-[#141418] border-[#222226] opacity-50"
                                : "bg-[#18181c] border-[#27272a] hover:border-[#3f3f46] hover:shadow-xs"
                            )}
                          >
                            {/* Toggle button */}
                            <button
                              onClick={() => onToggleTask(task)}
                              className="shrink-0 transition-transform active:scale-75"
                              title={isDone ? "Marcar como a fazer" : "Marcar como feita"}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-950" />
                              ) : (
                                <Circle className="w-5 h-5 text-[#3f3f46] hover:text-[#f59e0b] transition-colors" />
                              )}
                            </button>

                            {/* Title */}
                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-[13px] font-semibold text-[#f4f4f6] block leading-snug",
                                  isDone && "line-through text-[#71717a]"
                                )}
                              >
                                {task.title}
                              </span>
                              {task.description && !isDone && (
                                <p className="text-[11px] text-[#a1a1aa] line-clamp-1 mt-0.5">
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
                                      ? "bg-rose-950 text-rose-300 border border-rose-800"
                                      : due.isToday
                                      ? "bg-amber-950 text-amber-300 border border-amber-800"
                                      : "bg-[#27272a] text-[#a1a1aa] border border-[#3f3f46]"
                                  )}
                                >
                                  {due.isOverdue ? <AlertCircle className="w-3 h-3 text-rose-400" /> : <Clock className="w-3 h-3 text-[#f59e0b]" />}
                                  <span>{due.text}</span>
                                </span>
                              )}

                              {/* Action menu */}
                              <div className="relative">
                                <button
                                  onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-[#27272a] text-[#a1a1aa]"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                                {menuTaskId === task.id && (
                                  <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-[#18181c] border border-[#27272a] py-1 shadow-2xl">
                                    <button
                                      onClick={() => { setMenuTaskId(null); onEditTask(task); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#f4f4f6] hover:bg-[#27272a] flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-[#f59e0b]" />
                                      <span>Editar</span>
                                    </button>
                                    <button
                                      onClick={() => { setMenuTaskId(null); onDeleteTask(task.id); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-400 hover:bg-rose-950/40 flex items-center gap-2"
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
                <div className="mt-3 pt-3 border-t border-[#222226]">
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
                        className="flex-1 h-8 px-3 rounded-lg text-xs font-medium bg-[#18181c] border border-[#f59e0b] focus:outline-none text-[#f4f4f6]"
                      />
                      <button
                        onClick={() => handleQuickAdd(biz.id)}
                        disabled={isSubmittingQuick || !quickTitle.trim()}
                        className="h-8 px-3 rounded-lg bg-[#f59e0b] text-[#09090b] text-xs font-bold hover:bg-[#fbbf24] transition-colors disabled:opacity-50"
                      >
                        {isSubmittingQuick ? "..." : "Adicionar"}
                      </button>
                      <button
                        onClick={() => { setQuickInputBizId(null); setQuickTitle(""); }}
                        className="h-8 px-2 rounded-lg text-xs text-[#a1a1aa] hover:bg-[#27272a]"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                      className="w-full py-1.5 rounded-lg text-xs font-semibold text-[#a1a1aa] hover:text-[#f4f4f6] hover:bg-[#18181c] transition-colors flex items-center justify-center gap-1.5 border border-dashed border-[#27272a]"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in"
          onClick={() => setSelectedNotePreview(null)}
        >
          <div
            className="w-full max-w-lg bg-[#141418] rounded-2xl p-6 border border-[#27272a] shadow-2xl space-y-4 text-[#f4f4f6]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#222226]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#f59e0b]" />
                <h3 className="text-base font-bold text-[#f4f4f6]">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-[#27272a] text-[#a1a1aa]"
              >
                ✕
              </button>
            </div>
            <div className="text-xs sm:text-sm text-[#a1a1aa] whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {selectedNotePreview.content}
            </div>
            <div className="pt-3 border-t border-[#222226] flex justify-end">
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-[#f59e0b] text-[#09090b] text-xs font-bold hover:bg-[#fbbf24] transition-colors"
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
