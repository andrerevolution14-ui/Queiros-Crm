"use client";

import { Task, Business, Note, Event } from "@/lib/types";
import { PRIORITY_STYLES } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue, sortTasksByPriorityAndDueDate } from "@/lib/task-utils";
import {
  INITIAL_OPEN_PROJECTS,
  OpenProject,
  BUSINESS_EXTERNAL_CRM_LINKS,
} from "@/lib/business-projects";
import { format, isTomorrow, isToday } from "date-fns";
import { pt } from "date-fns/locale";
import {
  CheckCircle2, Circle, Plus, ArrowUpRight, Clock,
  AlertCircle, Building2, HardHat, Home, RefreshCw,
  MoreHorizontal, Trash2, Edit2,
  FolderGit2, ExternalLink, FileText,
  Calendar, Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useCRM } from "@/components/layout/crm-shell";

interface Props {
  businesses: Business[];
  tasks: Task[];
  notes?: Note[];
  events?: Event[];
  onToggleTask: (task: Task) => void;
  onNewTask: (bizId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOpenNote?: (note: Note) => void;
  onAddEvent?: () => void;
  onEditEvent?: (event: Event) => void;
}

export const BIZ_VISUAL_THEMES: Record<string, {
  color: string;
  gradientBar: string;
  iconBg: string;
  iconText: string;
  iconBorder: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  buttonBg: string;
  buttonHover: string;
  tag: string;
}> = {
  "biz-wholetailing": {
    color: "#0d9488",
    gradientBar: "from-teal-500 via-emerald-500 to-teal-600",
    iconBg: "bg-teal-50",
    iconText: "text-teal-700",
    iconBorder: "border-teal-200",
    badgeBg: "bg-teal-50",
    badgeText: "text-teal-700",
    badgeBorder: "border-teal-200",
    buttonBg: "bg-teal-600 hover:bg-teal-700",
    buttonHover: "hover:bg-teal-50 hover:text-teal-700",
    tag: "Trading & Liquidez",
  },
  "biz-construcao": {
    color: "#2563eb",
    gradientBar: "from-blue-600 via-indigo-500 to-blue-500",
    iconBg: "bg-blue-50",
    iconText: "text-blue-700",
    iconBorder: "border-blue-200",
    badgeBg: "bg-blue-50",
    badgeText: "text-blue-700",
    badgeBorder: "border-blue-200",
    buttonBg: "bg-blue-600 hover:bg-blue-700",
    buttonHover: "hover:bg-blue-50 hover:text-blue-700",
    tag: "Obras & Remodelaoes",
  },
  "biz-promocao": {
    color: "#d97706",
    gradientBar: "from-amber-500 via-orange-500 to-amber-600",
    iconBg: "bg-amber-50",
    iconText: "text-amber-800",
    iconBorder: "border-amber-200",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200",
    buttonBg: "bg-amber-600 hover:bg-amber-700",
    buttonHover: "hover:bg-amber-50 hover:text-amber-800",
    tag: "Moradias & Lotes",
  },
  "biz-predios": {
    color: "#6366f1",
    gradientBar: "from-indigo-600 via-violet-600 to-purple-600",
    iconBg: "bg-indigo-50",
    iconText: "text-indigo-700",
    iconBorder: "border-indigo-200",
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-700",
    badgeBorder: "border-indigo-200",
    buttonBg: "bg-indigo-600 hover:bg-indigo-700",
    buttonHover: "hover:bg-indigo-50 hover:text-indigo-700",
    tag: "Prédios & Edifícios",
  },
  "biz-fixflip": {
    color: "#7c3aed",
    gradientBar: "from-violet-600 via-purple-500 to-indigo-600",
    iconBg: "bg-purple-50",
    iconText: "text-purple-700",
    iconBorder: "border-purple-200",
    badgeBg: "bg-purple-50",
    badgeText: "text-purple-700",
    badgeBorder: "border-purple-200",
    buttonBg: "bg-purple-600 hover:bg-purple-700",
    buttonHover: "hover:bg-purple-50 hover:text-purple-700",
    tag: "Reabilitacao Agil",
  },
  "biz-renovaveis": {
    color: "#0891b2",
    gradientBar: "from-cyan-500 via-teal-500 to-blue-500",
    iconBg: "bg-cyan-50",
    iconText: "text-cyan-700",
    iconBorder: "border-cyan-200",
    badgeBg: "bg-cyan-50",
    badgeText: "text-cyan-700",
    badgeBorder: "border-cyan-200",
    buttonBg: "bg-cyan-600 hover:bg-cyan-700",
    buttonHover: "hover:bg-cyan-50 hover:text-cyan-700",
    tag: "Captacao & Vendas",
  },
};

const DEFAULT_THEME = {
  color: "#0d9488",
  gradientBar: "from-teal-500 to-emerald-600",
  iconBg: "bg-slate-50",
  iconText: "text-slate-700",
  iconBorder: "border-slate-200",
  badgeBg: "bg-slate-50",
  badgeText: "text-slate-700",
  badgeBorder: "border-slate-200",
  buttonBg: "bg-slate-800 hover:bg-slate-900",
  buttonHover: "hover:bg-slate-100",
  tag: "Operacao Ativa",
};

function getIcon(name: string) {
  if (name.includes("Moradia")) return Home;
  if (name.includes("Prédio") || name.includes("Predio")) return Building2;
  if (name.includes("Wholetailing")) return RefreshCw;
  if (name.includes("Promo")) return Building2;
  if (name.includes("Freitas") || name.includes("Constru")) return HardHat;
  if (name.includes("Fix")) return Home;
  if (name.includes("Aquisi") || name.includes("Renov")) return Users;
  return Building2;
}

function getShortName(name: string) {
  if (name.includes("Moradia")) return "Moradias";
  if (name.includes("Prédio") || name.includes("Predio")) return "Prédios";
  if (name.includes("Wholetailing")) return "Wholetailing";
  if (name.includes("Promo")) return "Moradias";
  if (name.includes("Freitas")) return "Freitas Renov.";
  if (name.includes("Constru")) return "Freitas Renov.";
  if (name.includes("Fix")) return "Fix & Flip";
  if (name.includes("Aquisi")) return "Aquisição Clientes";
  if (name.includes("Renov")) return "Aquisição Clientes";
  return name;
}

function fmtDue(d?: string | Date | null) {
  if (!d) return null;
  const date = new Date(d);
  if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
  if (isTomorrow(date)) return { text: "Amanha", isToday: false, isOverdue: false };
  return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: isTaskOverdue(date) };
}

// ──────────────────────────────────────────────────────────
// Sub-componente: QuickAdd inline por negocio
// ──────────────────────────────────────────────────────────
function QuickAddBar({
  bizId,
  buttonBg,
}: {
  bizId: string;
  buttonBg: string;
}) {
  const { saveTask } = useCRM();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    const taskTitle = title.trim();
    setTitle("");
    setIsOpen(false);
    try {
      await saveTask({
        title: taskTitle,
        business_id: bizId,
        priority: "MEDIUM",
        status: "TODO",
      });
    } catch (e) {
      console.error("Erro ao criar tarefa rapida:", e);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center justify-center gap-2 active:opacity-75 touch-manipulation cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Adicionar tarefa</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        autoFocus
        placeholder="Titulo da tarefa..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleAdd();
          if (e.key === "Escape") { setIsOpen(false); setTitle(""); }
        }}
        className="flex-1 h-9 px-3 rounded-xl text-xs font-medium bg-slate-50 border border-slate-300 focus:outline-none focus:border-slate-800 text-slate-900 focus:bg-white transition-colors touch-manipulation"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={saving || !title.trim()}
        className={cn("h-9 px-3 rounded-xl text-white text-xs font-bold transition-all shadow-sm disabled:opacity-40 active:opacity-75 touch-manipulation cursor-pointer", buttonBg)}
      >
        OK
      </button>
      <button
        type="button"
        onClick={() => { setIsOpen(false); setTitle(""); }}
        className="h-9 px-2 rounded-lg text-xs text-slate-400 hover:text-slate-700 cursor-pointer touch-manipulation"
      >
        X
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Componente Principal
// ──────────────────────────────────────────────────────────
export function BusinessCommandGrid({
  businesses,
  tasks,
  notes = [],
  events = [],
  onToggleTask,
  onNewTask,
  onEditTask,
  onDeleteTask,
  onAddEvent,
  onEditEvent,
}: Props) {
  const { deleteNote } = useCRM();
  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);
  const [selectedNotePreview, setSelectedNotePreview] = useState<Note | null>(null);
  const [mobileLayout, setMobileLayout] = useState<"grid" | "list">("grid");

  // Open projects state
  const [openProjects, setOpenProjects] = useState<OpenProject[]>(INITIAL_OPEN_PROJECTS);
  const [newProjectBizId, setNewProjectBizId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectStatus, setNewProjectStatus] = useState("");
  const [newProjectValue, setNewProjectValue] = useState("");

  const totalPendingTasks = tasks.filter((t) => t.status !== "DONE").length;
  const totalDoneTasks = tasks.filter((t) => t.status === "DONE").length;

  const todayEvents = (events || []).filter((e) => {
    try { return isToday(new Date(e.date)); }
    catch { return false; }
  });

  const handleCreateOpenProject = (bizId: string) => {
    if (!newProjectName.trim()) return;
    const isConstruction = bizId === "biz-construcao";
    const newProj: OpenProject = {
      id: `proj-${Date.now()}`,
      businessId: bizId,
      name: newProjectName.trim(),
      category: isConstruction ? "Obra em Curso" : "Oportunidade",
      status: newProjectStatus.trim() || (isConstruction ? "Em Curso" : "Em Analise"),
      estimatedValue: newProjectValue.trim() || undefined,
      stageColor: isConstruction
        ? "bg-blue-50 text-blue-800 border-blue-200"
        : "bg-emerald-50 text-emerald-800 border-emerald-200",
    };
    setOpenProjects((prev) => [newProj, ...prev]);
    setNewProjectName("");
    setNewProjectStatus("");
    setNewProjectValue("");
    setNewProjectBizId(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">

      {/* ─── MOBILE MINIMIZED AGENDA ─── */}
      <div className="md:hidden luxury-card rounded-2xl p-3.5 sm:p-4 border border-slate-200 relative overflow-hidden bg-white shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 to-indigo-600 absolute top-0 left-0" />

        <div className="flex items-center justify-between gap-2 mb-2.5 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-black text-slate-900 leading-tight">Agenda &amp; Prazos</h2>
              <p className="text-[10.5px] text-slate-500 capitalize truncate">
                {format(new Date(), "EEEE, d 'de' MMMM", { locale: pt })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onAddEvent && (
              <button
                type="button"
                onClick={onAddEvent}
                className="h-8 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm active:opacity-75 touch-manipulation cursor-pointer transition-all"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Evento</span>
              </button>
            )}
          </div>
        </div>

        {todayEvents.length > 0 ? (
          <div className="space-y-1.5">
            {todayEvents.slice(0, 3).map((evt) => (
              <div
                key={evt.id}
                onClick={() => onEditEvent?.(evt)}
                className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 active:bg-slate-100 cursor-pointer transition-colors touch-manipulation"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 bg-white text-slate-700 border border-slate-200 shrink-0">
                    {evt.start_time || "Hoje"}
                  </span>
                  <span className="text-xs font-semibold text-slate-900 truncate">{evt.title}</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
            ))}
            {todayEvents.length > 3 && (
              <p className="text-[10.5px] text-center text-slate-400 font-medium">
                +{todayEvents.length - 3} mais hoje
              </p>
            )}
          </div>
        ) : (
          <div className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 truncate">Dia livre para foco total</p>
            <Link
              href="/calendar"
              className="text-[11px] font-bold text-teal-700 hover:underline shrink-0"
            >
              Calendario
            </Link>
          </div>
        )}
      </div>

      {/* ─── COMMAND STRIP (RESPONSIVO PARA TELEMÓVEL E DESKTOP) ─── */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4">
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-cyan-500 absolute top-0 left-0" />

        <div className="flex items-center gap-3.5 pt-1">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-sm shadow-md shrink-0">
            HQ
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Centro de Comando &amp; Frentes Estratégicas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Supervisão direta das frentes e ecossistema Centenário
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{businesses.length} Frentes Ativas</span>
          </div>
          <div className={cn(
            "flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold",
            totalPendingTasks > 0
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          )}>
            <span>{totalPendingTasks} {totalPendingTasks === 1 ? "Ação Pendente" : "Ações Pendentes"}</span>
          </div>
          {totalDoneTasks > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>{totalDoneTasks} Concluídas</span>
            </div>
          )}
        </div>
      </div>

      {/* ─── HUB DE CRMS ESPECIALIZADOS (ACESSÍVEL NO TELEMÓVEL E DESKTOP) ─── */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-700/60 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h3 className="text-xs sm:text-sm font-black tracking-wide uppercase text-slate-200">
              Portais CRM Operacionais &amp; Gestão Externa
            </h3>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/10 text-emerald-300 border border-white/10">
            Acesso Rápido
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* CRM Wholetailing */}
          <a
            href={BUSINESS_EXTERNAL_CRM_LINKS["biz-wholetailing"]?.url || "https://crm-wholetaling.vercel.app/"}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-teal-400/50 transition-all flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-teal-500/20 border border-teal-400/30 text-teal-300 flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-white group-hover:text-teal-300 transition-colors">
                    CRM Wholetailing
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-teal-500/30 text-teal-200">
                    Trading
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Gestão de leads, pipelines e contratos de transação rápida
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-teal-300 transition-colors shrink-0 ml-2" />
          </a>

          {/* Portal Grupo Freitas */}
          <a
            href={BUSINESS_EXTERNAL_CRM_LINKS["biz-construcao"]?.url || "https://app.grupofreitasrenovacoes.pt/leads"}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/50 transition-all flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center shrink-0">
                <HardHat className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-white group-hover:text-blue-300 transition-colors">
                    Portal Freitas Renovações
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-200">
                    Obras &amp; Leads
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  Acompanhamento de orçamentos, obras em curso e clientes
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-300 transition-colors shrink-0 ml-2" />
          </a>
        </div>
      </div>

      {/* ─── MOBILE VIEW TOGGLE ─── */}
      <div className="flex sm:hidden items-center justify-between gap-1 p-1 bg-white rounded-xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setMobileLayout("grid")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all",
            mobileLayout === "grid"
              ? "bg-slate-900 text-white shadow-sm font-extrabold"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Em Grade
        </button>
        <button
          type="button"
          onClick={() => setMobileLayout("list")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all",
            mobileLayout === "list"
              ? "bg-slate-900 text-white shadow-sm font-extrabold"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Em Lista
        </button>
      </div>

      {/* ─── 1. MOBILE GRID VIEW ─── */}
      {mobileLayout === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:hidden">
          {businesses.map((biz) => {
            const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const pendingTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status !== "DONE"));
            const doneTasks = bizTasks.filter((t) => t.status === "DONE");
            const topTasks = pendingTasks.slice(0, 3);
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];
            const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

            return (
              <div
                key={biz.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col justify-between shadow-sm relative overflow-hidden"
              >
                <div className={cn("h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r", theme.gradientBar)} />

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {externalCrm && (
                        <a
                          href={externalCrm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn("px-2 py-1 text-[10px] font-mono font-bold border rounded-lg flex items-center gap-1", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                        >
                          <span>Abrir CRM</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="w-7 h-7 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center"
                        title="Ver página da frente"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div>
                    <Link
                      href={`/businesses/${biz.id}`}
                      className="font-black text-sm text-slate-900 hover:underline block truncate"
                    >
                      {shortName}
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={cn("inline-block text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 border border-l-2", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                        {theme.tag}
                      </span>
                      {bizProjects.length > 0 && (
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {bizProjects.length} {biz.id === "biz-construcao" ? "obras" : "deals"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pending Tasks */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wider">
                        {pendingTasks.length} {pendingTasks.length === 1 ? "ação ativa" : "ações ativas"}
                      </span>
                    </div>

                    {topTasks.length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic py-1">Sem ações pendentes</p>
                    ) : (
                      topTasks.map((t) => (
                        <div key={t.id} className="flex items-center justify-between gap-1.5 p-1.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onToggleTask(t)}
                              className="text-slate-400 hover:text-emerald-600 shrink-0 p-0.5"
                            >
                              <Circle className="w-4 h-4" />
                            </button>
                            <span className="font-semibold text-slate-800 truncate">{t.title}</span>
                          </div>
                          <span className={cn("text-[9px] font-bold uppercase px-1 py-0.2 rounded shrink-0", PRIORITY_STYLES[t.priority].badge)}>
                            {PRIORITY_STYLES[t.priority].label}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Dedicated Completed Tasks Navigation */}
                  {doneTasks.length > 0 && (
                    <div className="pt-1">
                      <Link
                        href={`/businesses/${biz.id}?tab=completed`}
                        className="w-full text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-2.5 py-1.5 rounded-xl border border-teal-200 flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                          <span>{doneTasks.length} tarefa{doneTasks.length !== 1 ? "s" : ""} concluída{doneTasks.length !== 1 ? "s" : ""}</span>
                        </span>
                        <span className="text-teal-800 font-extrabold">Ver Lista →</span>
                      </Link>
                    </div>
                  )}
                </div>

                <div className="pt-2.5 mt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onNewTask(biz.id)}
                    className={cn("w-full py-2 px-2.5 rounded-xl text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:opacity-75 touch-manipulation cursor-pointer", theme.buttonBg)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nova Tarefa</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 2. MOBILE LIST VIEW ─── */}
      {mobileLayout === "list" && (
        <div className="space-y-3 sm:hidden">
          {businesses.map((biz) => {
            const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const pendingTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status !== "DONE"));
            const doneTasks = bizTasks.filter((t) => t.status === "DONE");
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];
            const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

            return (
              <div key={biz.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className={cn("h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

                <div className="p-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <Link href={`/businesses/${biz.id}`} className="font-extrabold text-sm text-slate-900 block truncate">
                        {shortName}
                      </Link>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={cn("text-[9.5px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-l-2 inline-block", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                          {theme.tag}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {pendingTasks.length} pendentes
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("h-8 px-2 text-xs font-mono font-bold border flex items-center gap-1 rounded-lg", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                        title={externalCrm.label}
                      >
                        <span>CRM</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onNewTask(biz.id)}
                      className={cn("h-8 px-3 rounded-xl text-white text-xs font-bold shadow-sm active:opacity-75 touch-manipulation cursor-pointer", theme.buttonBg)}
                    >
                      + Tarefa
                    </button>
                  </div>
                </div>

                {/* Projects/Obras preview if any */}
                {bizProjects.length > 0 && (
                  <div className="px-3.5 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10.5px] font-bold text-slate-600 uppercase">
                      {biz.id === "biz-construcao" ? "Obras em Curso" : "Deals Ativos"}:
                    </span>
                    <span className="font-extrabold text-slate-800">
                      {bizProjects.length} registado{bizProjects.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}

                <div className="p-3 space-y-1.5">
                  {pendingTasks.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-1">Tudo em dia nesta frente.</p>
                  ) : (
                    pendingTasks.map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onToggleTask(t)}
                            className="text-slate-400 hover:text-emerald-600 shrink-0 p-0.5"
                          >
                            <Circle className="w-4 h-4" />
                          </button>
                          <span className="text-xs font-semibold text-slate-800 truncate">{t.title}</span>
                        </div>
                        <span className={cn("text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0", PRIORITY_STYLES[t.priority].badge)}>
                          {PRIORITY_STYLES[t.priority].label}
                        </span>
                      </div>
                    ))
                  )}

                  {/* Dedicated Completed Tasks Navigation */}
                  {doneTasks.length > 0 && (
                    <div className="pt-2">
                      <Link
                        href={`/businesses/${biz.id}?tab=completed`}
                        className="w-full text-xs font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 px-3 py-2 rounded-xl border border-teal-200 flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                          <span>Ver {doneTasks.length} concluída{doneTasks.length !== 1 ? "s" : ""}</span>
                        </span>
                        <span className="text-teal-800 font-extrabold">Abrir Lista →</span>
                      </Link>
                    </div>
                  )}

                  <div className="pt-2">
                    <QuickAddBar bizId={biz.id} buttonBg={theme.buttonBg} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 3. DESKTOP CARDS GRID ─── */}
      <div className="hidden sm:grid sm:grid-cols-2 gap-5 sm:gap-6">
        {businesses.map((biz) => {
          const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
          const BizIcon = getIcon(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const doneTasks = bizTasks.filter((t) => t.status === "DONE");
          const pendingTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status !== "DONE"));
          const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];
          const bizProjects = openProjects.filter((p) => p.businessId === biz.id);

          return (
            <div
              key={biz.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all overflow-hidden flex flex-col relative"
            >
              <div className={cn("h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

              {/* Card Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="text-[15px] font-black text-slate-900 hover:underline transition-colors truncate block"
                      >
                        {biz.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border border-l-2", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                          {theme.tag}
                        </span>
                        <span className="text-[11.5px] font-medium text-slate-500 truncate">
                          {pendingTasks.length} {pendingTasks.length === 1 ? "ação pendente" : "ações pendentes"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("h-8 px-2.5 text-xs font-mono font-bold border flex items-center gap-1.5 shadow-sm rounded-lg", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                        title={externalCrm.label}
                      >
                        <span>Abrir CRM</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onNewTask(biz.id)}
                      className={cn("h-8 px-3 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:opacity-75 touch-manipulation cursor-pointer", theme.buttonBg)}
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tarefa</span>
                    </button>

                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-8 w-8 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-50 flex items-center justify-center transition-colors"
                      title="Ver página completa"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* Projetos & Oportunidades */}
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className={cn("w-3.5 h-3.5", theme.iconText)} />
                      <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                        {biz.id === "biz-construcao" ? "Obras em Curso" : "Oportunidades"}
                      </span>
                      <span className={cn("text-[10px] font-bold px-1.5 rounded-full border", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                        {bizProjects.length}
                      </span>
                    </div>

                    <button
                      onClick={() => setNewProjectBizId(newProjectBizId === biz.id ? null : biz.id)}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      {newProjectBizId === biz.id ? "Cancelar" : "+ Adicionar"}
                    </button>
                  </div>

                  {newProjectBizId === biz.id && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 mt-2 animate-in shadow-sm">
                      <input
                        type="text"
                        placeholder={biz.id === "biz-construcao" ? "Nome da Obra..." : "Nome do Deal..."}
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-800"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Fase (ex: Licenciamento)"
                          value={newProjectStatus}
                          onChange={(e) => setNewProjectStatus(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-800"
                        />
                        <input
                          type="text"
                          placeholder="Valor (opcional)"
                          value={newProjectValue}
                          onChange={(e) => setNewProjectValue(e.target.value)}
                          className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-800"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNewProjectBizId(null)}
                          className="h-7 px-2.5 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateOpenProject(biz.id)}
                          className={cn("h-7 px-3 rounded-lg text-xs font-bold text-white shadow-sm", theme.buttonBg)}
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  )}

                  {bizProjects.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {bizProjects.map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 shadow-sm"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">{p.name}</span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200">
                              {p.status}
                            </span>
                          </div>
                          {p.estimatedValue && (
                            <span className="text-[11px] font-extrabold text-slate-800 shrink-0">
                              {p.estimatedValue}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Tarefas Section - Apenas tarefas pendentes, separação total das concluídas */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider">
                      {pendingTasks.length > 0
                        ? `${pendingTasks.length} ${pendingTasks.length === 1 ? "ação em aberto" : "ações em aberto"}`
                        : "Tarefas em Dia"}
                    </span>
                    {doneTasks.length > 0 && (
                      <Link
                        href={`/businesses/${biz.id}?tab=completed`}
                        className="text-xs font-bold text-teal-700 hover:text-teal-800 hover:underline flex items-center gap-1 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 transition-colors"
                        title="Abrir aba de tarefas concluídas desta frente"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                        <span>Ver Concluídas ({doneTasks.length})</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>

                  {pendingTasks.length === 0 ? (
                    <div className="py-6 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                      <p className="text-xs font-bold text-slate-700">Sem tarefas pendentes</p>
                      <p className="text-[11px] text-slate-400">Adiciona uma ação rápida em baixo.</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {pendingTasks.map((task) => {
                        const isDone = task.status === "DONE";
                        const pStyle = PRIORITY_STYLES[task.priority];
                        const due = fmtDue(task.due_date);

                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "group/t flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-default",
                              isDone
                                ? "bg-slate-50 border-slate-100 opacity-60"
                                : "bg-white border-slate-200 hover:border-slate-300 shadow-sm"
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => onToggleTask(task)}
                              className="shrink-0 transition-opacity active:opacity-60 text-slate-400 hover:text-slate-800 touch-manipulation cursor-pointer p-0.5"
                              title={isDone ? "Marcar como a fazer" : "Marcar como feita"}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Circle className="w-5 h-5" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "text-[13px] font-bold text-slate-900 block leading-snug",
                                  isDone && "line-through text-slate-400 font-normal"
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

                            <div className="flex items-center gap-2 shrink-0">
                              <span className={cn("px-2 py-0.5 text-[10px] font-bold uppercase", pStyle.badge)}>
                                {pStyle.label}
                              </span>

                              {due && !isDone && (
                                <span
                                  className={cn(
                                    "flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5",
                                    due.isOverdue
                                      ? "bg-red-50 text-red-700 border border-red-200"
                                      : due.isToday
                                      ? "bg-amber-50 text-amber-800 border border-amber-200 font-bold"
                                      : "bg-slate-50 text-slate-600 border border-slate-200"
                                  )}
                                >
                                  <Clock className="w-3 h-3" />
                                  <span>{due.text}</span>
                                </span>
                              )}

                              <div className="relative">
                                <button
                                  onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-slate-100 text-slate-400 touch-manipulation cursor-pointer"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                                {menuTaskId === task.id && (
                                  <div className="absolute right-0 top-7 z-30 w-32 rounded-xl bg-white border border-slate-200 py-1 shadow-xl">
                                    <button
                                      onClick={() => { setMenuTaskId(null); onEditTask(task); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                    >
                                      <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                                      <span>Editar</span>
                                    </button>
                                    <button
                                      onClick={() => { setMenuTaskId(null); onDeleteTask(task.id); }}
                                      className="w-full px-3 py-1.5 text-left text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2"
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

                {/* Quick Add Bar */}
                <div className="mt-4 pt-3.5 border-t border-slate-100">
                  <QuickAddBar bizId={biz.id} buttonBg={theme.buttonBg} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Note preview modal with Editar and Eliminar */}
      {selectedNotePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in cursor-pointer touch-manipulation"
          onClick={() => setSelectedNotePreview(null)}
          role="button"
          tabIndex={0}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl p-6 border border-slate-200 shadow-2xl space-y-4 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-700" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800"
              >
                ✕
              </button>
            </div>
            <div className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
              {selectedNotePreview.content}
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Tens a certeza que queres eliminar esta nota?")) {
                    await deleteNote(selectedNotePreview.id);
                    setSelectedNotePreview(null);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Abrir e Editar na Base de Conhecimento</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
