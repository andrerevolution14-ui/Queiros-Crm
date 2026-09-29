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
  Sun, MoreHorizontal, Trash2, Edit2, BookOpen,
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

  // Open projects state (pre-configured active projects & deals per business)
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
        ? "bg-amber-100 text-amber-900 border-amber-300"
        : "bg-emerald-100 text-emerald-800 border-emerald-300",
    };
    setOpenProjects((prev) => [newProj, ...prev]);
    setNewProjectName("");
    setNewProjectStatus("");
    setNewProjectValue("");
    setNewProjectBizId(null);
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:px-6 rounded-2xl border border-[#eae5dc] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-6 rounded-full bg-gradient-to-b from-[#d97706] to-[#f59e0b]" />
          <div>
            <h2 className="text-base font-bold text-[#1c1917]">
              Os Meus Negócios & Foco Estratégico
            </h2>
            <p className="text-xs text-[#78716c]">
              Projetos abertos, obras em curso, tarefas e CRM integrado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-[#78716c]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{businesses.length} Frentes Ativas</span>
        </div>
      </div>

      {/* Grid of Business Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {businesses.map((biz) => {
          const BizIcon = getIcon(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const doneTasks = bizTasks.filter((t) => t.status === "DONE");
          const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
          const urgentTasks = pendingTasks.filter((t) => t.priority === "URGENT" || t.priority === "HIGH");
          const pct = bizTasks.length > 0 ? Math.round((doneTasks.length / bizTasks.length) * 100) : 0;
          const isDoneVisible = showDone[biz.id] ?? false;
          const displayed = isDoneVisible ? bizTasks : pendingTasks;

          // External CRM link for this business
          const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

          // Open projects / deals for this business
          const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

          // Linked knowledge notes for this business
          const bizNotes = notes.filter((n) => n.business_id === biz.id);

          return (
            <div
              key={biz.id}
              className="bg-white rounded-2xl border border-[#eae5dc] shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Colored accent line */}
              <div className="h-1.5 w-full" style={{ backgroundColor: biz.color_code }} />

              {/* Card Header & Status Summary */}
              <div className="p-4 sm:p-5 border-b border-[#f0ece4] space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Icon */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                      style={{
                        backgroundColor: `${biz.color_code}15`,
                        border: `1px solid ${biz.color_code}30`,
                      }}
                    >
                      <BizIcon className="w-5 h-5" style={{ color: biz.color_code }} />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[15px] font-bold text-[#1c1917] hover:text-[#d97706] transition-colors truncate block"
                      >
                        {biz.name}
                      </Link>
                      <p className="text-[12px] text-[#78716c] line-clamp-1 mt-0.5">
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
                        className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 hover:from-sky-100 hover:to-blue-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                        title={externalCrm.label}
                      >
                        <span>{biz.id === "biz-wholetailing" ? "CRM" : "Portal Obras"}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                      </a>
                    )}

                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="h-8 px-3 rounded-xl bg-[#fef3c7] hover:bg-[#fde68a] text-[#92400e] text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#d97706]" />
                      <span>Tarefa</span>
                    </button>

                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-8 w-8 rounded-xl border border-[#ded8cd] text-[#78716c] hover:text-[#1c1917] hover:bg-[#faf8f5] flex items-center justify-center transition-colors"
                      title="Ver página completa"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* ═══ ONDE ESTAMOS — RESUMO ESTRATÉGICO & KPI DA FRENTE ═══ */}
                <div className="p-3 rounded-xl bg-[#faf8f5] border border-[#eae5dc] flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
                        Onde Estamos:
                      </span>
                      {urgentTasks.length > 0 ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                          {urgentTasks.length} {urgentTasks.length === 1 ? "Urgência" : "Urgências"}
                        </span>
                      ) : pct === 100 && bizTasks.length > 0 ? (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          100% Concluído ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          {pendingTasks.length} Pendentes
                        </span>
                      )}
                    </div>

                    <span className="font-bold text-xs text-[#1c1917]">
                      {doneTasks.length}/{bizTasks.length} ({pct}%)
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 w-full bg-[#eeeae2] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.max(pct, bizTasks.length === 0 ? 0 : 4)}%`,
                        backgroundColor: pct === 100 ? "#10b981" : biz.color_code,
                      }}
                    />
                  </div>

                  {/* ═══ BASE DE CONHECIMENTO INTERLIGADA ═══ */}
                  <div className="flex items-center justify-between pt-1 border-t border-[#f0ece4] text-[11px]">
                    <div className="flex items-center gap-1.5 text-[#78716c]">
                      <BookOpen className="w-3.5 h-3.5 text-[#d97706]" />
                      <span>Conhecimento & Guiões:</span>
                    </div>

                    {bizNotes.length > 0 ? (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {bizNotes.slice(0, 2).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => setSelectedNotePreview(n)}
                            className="px-2 py-0.5 rounded-md bg-white border border-[#ded8cd] hover:border-[#d97706] text-[#1c1917] font-semibold text-[10.5px] truncate max-w-[120px] transition-colors"
                            title={n.title}
                          >
                            {n.title}
                          </button>
                        ))}
                        {bizNotes.length > 2 && (
                          <Link
                            href={`/businesses/${biz.id}`}
                            className="text-[10px] font-semibold text-[#d97706] hover:underline"
                          >
                            +{bizNotes.length - 2}
                          </Link>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[10.5px] font-medium text-[#8c827a] hover:text-[#d97706]"
                      >
                        + Vincular guião ou nota
                      </Link>
                    )}
                  </div>
                </div>

                {/* ═══ PROJETOS ABERTOS & OPORTUNIDADES (DEALS / OBRAS EM CURSO) ═══ */}
                <div className="p-3 rounded-xl bg-white border border-[#e5dfd5] shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className="w-3.5 h-3.5 text-[#d97706]" />
                      <span className="text-[11px] font-bold text-[#1c1917] uppercase tracking-wider">
                        {biz.id === "biz-construcao"
                          ? "Obras em Curso (Projetos Ativos)"
                          : "Projetos Abertos & Oportunidades"}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#f5f2eb] text-[#78716c]">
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
                    <div className="p-2.5 rounded-lg bg-[#faf8f5] border border-[#ded8cd] space-y-2 mt-2 animate-in">
                      <input
                        type="text"
                        placeholder={
                          biz.id === "biz-construcao"
                            ? "Ex: Obra Moradia Cascais..."
                            : "Ex: Deal Apartamento Parede..."
                        }
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg bg-white border border-[#ded8cd] text-xs font-medium focus:outline-none focus:border-[#d97706]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Fase / Estado (ex: Licenciamento)"
                          value={newProjectStatus}
                          onChange={(e) => setNewProjectStatus(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-white border border-[#ded8cd] text-xs font-medium focus:outline-none focus:border-[#d97706]"
                        />
                        <input
                          type="text"
                          placeholder="Valor / Margem (opcional)"
                          value={newProjectValue}
                          onChange={(e) => setNewProjectValue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-white border border-[#ded8cd] text-xs font-medium focus:outline-none focus:border-[#d97706]"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNewProjectBizId(null)}
                          className="h-7 px-2.5 rounded-lg text-xs font-semibold text-[#78716c] hover:bg-white border border-[#ded8cd]"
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
                      <p className="text-[11px] text-[#8c827a] italic py-1">
                        Nenhum projeto ou oportunidade em curso.
                      </p>
                    ) : (
                      bizProjects.map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-lg bg-[#faf8f5] hover:bg-[#f5f2eb] border border-[#eae5dc] flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-[#1c1917] truncate">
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
                              <div className="flex items-center gap-1 text-[10.5px] text-[#78716c] mt-0.5">
                                <MapPin className="w-2.5 h-2.5 text-[#d97706]" />
                                <span className="truncate">{p.location}</span>
                              </div>
                            )}
                          </div>

                          {p.estimatedValue && (
                            <span className="text-[11px] font-bold text-[#1c1917] shrink-0 bg-white px-2 py-0.5 rounded border border-[#ded8cd]">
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
                    <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
                      {pendingTasks.length > 0 ? `${pendingTasks.length} tarefas por fazer` : "Tudo em dia ✓"}
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-semibold text-[#78716c] hover:text-[#1c1917] transition-colors"
                      >
                        {isDoneVisible ? `Ocultar ${doneTasks.length} feitas` : `Ver ${doneTasks.length} concluídas`}
                      </button>
                    )}
                  </div>

                  {bizTasks.length === 0 ? (
                    <button
                      onClick={() => onNewTask(biz.id)}
                      className="w-full py-6 rounded-xl border border-dashed border-[#ded8cd] text-xs font-semibold text-[#78716c] hover:text-[#1c1917] hover:bg-[#faf8f5] transition-colors text-center"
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
                                ? "bg-[#fbfaf8] border-[#f0ece4] opacity-55"
                                : "bg-white border-[#eae5dc] hover:border-[#ded8cd] hover:shadow-2xs"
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
                                <Circle className="w-5 h-5 text-[#d4ccc0] hover:text-[#d97706] transition-colors" />
                              )}
                            </button>

                            {/* Title */}
                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-[13px] font-semibold text-[#1c1917] block leading-snug",
                                  isDone && "line-through text-[#8c827a]"
                                )}
                              >
                                {task.title}
                              </span>
                              {task.description && !isDone && (
                                <p className="text-[11px] text-[#78716c] line-clamp-1 mt-0.5">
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
                                      ? "bg-rose-100 text-rose-800 border border-rose-300"
                                      : due.isToday
                                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                                      : "bg-[#f5f2eb] text-[#57534e] border border-[#e5dfd5]"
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
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-[#f5f2eb] text-[#78716c]"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                                {menuTaskId === task.id && (
                                  <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-white border border-[#ded8cd] py-1 shadow-lg">
                                    <button
                                      onClick={() => { setMenuTaskId(null); onEditTask(task); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#1c1917] hover:bg-[#faf8f5] flex items-center gap-2"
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
                <div className="mt-3 pt-3 border-t border-[#f0ece4]">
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
                        className="flex-1 h-8 px-3 rounded-lg text-xs font-medium bg-[#faf8f5] border border-[#d97706] focus:outline-none text-[#1c1917]"
                      />
                      <button
                        onClick={() => handleQuickAdd(biz.id)}
                        disabled={isSubmittingQuick || !quickTitle.trim()}
                        className="h-8 px-3 rounded-lg bg-[#d97706] text-white text-xs font-bold hover:bg-[#b45309] transition-colors disabled:opacity-50"
                      >
                        {isSubmittingQuick ? "..." : "Adicionar"}
                      </button>
                      <button
                        onClick={() => { setQuickInputBizId(null); setQuickTitle(""); }}
                        className="h-8 px-2 rounded-lg text-xs text-[#78716c] hover:bg-[#f5f2eb]"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                      className="w-full py-1.5 rounded-lg text-xs font-semibold text-[#78716c] hover:text-[#1c1917] hover:bg-[#faf8f5] transition-colors flex items-center justify-center gap-1.5 border border-dashed border-[#eae5dc]"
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
            className="w-full max-w-lg bg-white rounded-2xl p-6 border border-[#ded8cd] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#eae5dc]">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#d97706]" />
                <h3 className="text-base font-bold text-[#1c1917]">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-[#f5f2eb] text-[#78716c]"
              >
                ✕
              </button>
            </div>
            <div className="text-xs sm:text-sm text-[#57534e] whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {selectedNotePreview.content}
            </div>
            <div className="pt-3 border-t border-[#eae5dc] flex justify-end">
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-[#d97706] text-white text-xs font-bold hover:bg-[#b45309] transition-colors"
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
