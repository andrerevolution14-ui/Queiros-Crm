"use client";

import { Task, Business, Note, Event } from "@/lib/types";
import { PRIORITY_STYLES } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue } from "@/lib/task-utils";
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
  Sun, MoreHorizontal, Trash2, Edit2,
  FolderGit2, ExternalLink, MapPin, FileText, Sparkles, Check,
  Calendar, Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api-client";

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
    tag: "Obras & Remodelações",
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
    tag: "Promoção & Licenciamento",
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
    tag: "Reabilitação Ágil",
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
    tag: "Captação & Vendas",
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
  tag: "Operação Ativa",
};

function getIcon(name: string) {
  if (name.includes("Wholetailing")) return RefreshCw;
  if (name.includes("Promoção")) return Building2;
  if (name.includes("Freitas") || name.includes("Construção")) return HardHat;
  if (name.includes("Fix")) return Home;
  if (name.includes("Aquisição") || name.includes("Renováveis")) return Users;
  return Building2;
}

function getShortName(name: string) {
  if (name.includes("Wholetailing")) return "Wholetailing";
  if (name.includes("Promoção")) return "Promoção Imob.";
  if (name.includes("Freitas")) return "Freitas Renov.";
  if (name.includes("Construção")) return "Freitas Renov.";
  if (name.includes("Fix")) return "Fix & Flip";
  if (name.includes("Aquisição")) return "Aquisição Clientes";
  if (name.includes("Renováveis")) return "Aquisição Clientes";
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
  events = [],
  onToggleTask,
  onNewTask,
  onEditTask,
  onDeleteTask,
  onAddEvent,
  onEditEvent,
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

  const totalPendingTasks = tasks.filter((t) => t.status !== "DONE").length;

  const todayEvents = (events || []).filter((e) => {
    try {
      return isToday(new Date(e.date));
    } catch {
      return false;
    }
  });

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
      {/* ═══ MOBILE MINIMIZED AGENDA (SUBSTITUTES COMMAND STRIP ON MOBILE) ═══ */}
      <div className="md:hidden luxury-card rounded-2xl p-3.5 sm:p-4 border border-slate-200/90 relative overflow-hidden bg-white shadow-xs">
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 to-indigo-600 absolute top-0 left-0" />
        
        <div className="flex items-center justify-between gap-2 mb-2.5 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0 shadow-2xs">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-black text-slate-900 leading-tight">Agenda & Prazos</h2>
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
                className="h-7.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs active:opacity-85 touch-manipulation cursor-pointer transition-all"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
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
                className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 active:bg-slate-100 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-none bg-white text-slate-700 border border-slate-200 shrink-0">
                    {evt.start_time || "Hoje"}
                  </span>
                  <span className="text-xs font-semibold text-slate-900 truncate">{evt.title}</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
            ))}
            {todayEvents.length > 3 && (
              <p className="text-[10.5px] text-center text-slate-400 font-medium">
                +{todayEvents.length - 3} mais compromissos hoje
              </p>
            )}
          </div>
        ) : (
          <div className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs">✨</span>
              <p className="text-xs font-medium text-slate-600 truncate">
                Dia livre para foco total nos negócios
              </p>
            </div>
            <Link
              href="/calendar"
              className="text-[11px] font-bold text-teal-700 hover:underline shrink-0 flex items-center gap-0.5"
            >
              Calendário →
            </Link>
          </div>
        )}
      </div>

      {/* ═══ EXECUTIVE HERO COMMAND STRIP (DESKTOP ONLY) ═══ */}
      <div className="hidden md:flex bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] relative overflow-hidden flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Subtle multi-colored accent line representing all 5 businesses */}
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-cyan-500 absolute top-0 left-0" />

        <div className="flex items-center gap-3.5 pt-1">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-sm shadow-md shrink-0">
            HQ
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                Centro de Comando & Frentes Estratégicas
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Supervisão direta das 5 operações Centenario • Prazos, negócios e foco executivo
            </p>
          </div>
        </div>

        {/* Live Status Indicators */}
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
        </div>
      </div>

      {/* ═══ MOBILE VIEW TOGGLE (ROUNDED SEGMENTED CONTROL) ═══ */}
      <div className="flex sm:hidden items-center justify-between gap-1 p-1 bg-white rounded-xl border border-slate-200 shadow-2xs">
        <button
          type="button"
          onClick={() => setMobileLayout("grid")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "grid"
              ? "bg-slate-900 text-white shadow-xs font-extrabold"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <span>▦ Em Grade</span>
          <span className={cn("text-[10px]", mobileLayout === "grid" ? "text-white/80" : "text-slate-400")}>
            (compacta)
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileLayout("list")}
          className={cn(
            "flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1",
            mobileLayout === "list"
              ? "bg-slate-900 text-white shadow-xs font-extrabold"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <span>≡ Em Lista</span>
          <span className={cn("text-[10px]", mobileLayout === "list" ? "text-white/80" : "text-slate-400")}>
            (detalhada)
          </span>
        </button>
      </div>

      {/* ═══ 1. MOBILE GRADE VIEW (2 COLUNAS) ═══ */}
      {mobileLayout === "grid" && (
        <div className="grid grid-cols-2 gap-3 sm:hidden">
          {businesses.map((biz) => {
            const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
            const topTasks = pendingTasks.slice(0, 3);
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

            return (
              <div
                key={biz.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-3 flex flex-col justify-between shadow-[0_2px_8px_-2px_rgba(15,23,42,0.04)] relative overflow-hidden group min-h-[200px]"
              >
                {/* Distinct Gradient Top Line per business */}
                <div className={cn("h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r", theme.gradientBar)} />

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-4 h-4" />
                    </div>

                    <div className="flex items-center gap-1">
                      {externalCrm && (
                        <a
                          href={externalCrm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn("px-1.5 py-0.5 rounded-none text-[9.5px] font-mono font-bold border tracking-wider", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                        >
                          CRM ↗
                        </a>
                      )}
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="w-6 h-6 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition-colors"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div>
                    <Link
                      href={`/businesses/${biz.id}`}
                      className="font-black text-xs text-slate-900 hover:underline block truncate"
                    >
                      {shortName}
                    </Link>
                    <span className={cn("inline-block text-[9.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-none border border-l-2 mt-0.5", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                      {theme.tag}
                    </span>
                  </div>

                  {/* Tasks Preview */}
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    {topTasks.length === 0 ? (
                      <p className="text-[10px] text-slate-400 italic py-1">Sem pendências ✓</p>
                    ) : (
                      topTasks.map((t) => (
                        <div key={t.id} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700 truncate">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                          <span className="truncate">{t.title}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-2.5 mt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onNewTask(biz.id)}
                    className={cn("w-full py-2 px-2.5 rounded-xl text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:opacity-85 touch-manipulation cursor-pointer", theme.buttonBg)}
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Nova Tarefa</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ 2. MOBILE LIST VIEW ═══ */}
      {mobileLayout === "list" && (
        <div className="space-y-3 sm:hidden">
          {businesses.map((biz) => {
            const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
            const BizIcon = getIcon(biz.name);
            const shortName = getShortName(biz.name);
            const bizTasks = tasks.filter((t) => t.business_id === biz.id);
            const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
            const externalCrm = BUSINESS_EXTERNAL_CRM_LINKS[biz.id];

            return (
              <div
                key={biz.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
              >
                <div className={cn("h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

                <div className="p-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <Link href={`/businesses/${biz.id}`} className="font-extrabold text-sm text-slate-900 block truncate">
                        {shortName}
                      </Link>
                      <span className={cn("text-[9.5px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-none border border-l-2 inline-block mt-0.5", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                        {theme.tag}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("h-8 px-2 rounded-none text-xs font-mono font-bold border flex items-center gap-1", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                      >
                        CRM ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onNewTask(biz.id)}
                      className={cn("h-8 px-3 rounded-xl text-white text-xs font-bold shadow-xs active:opacity-85 touch-manipulation cursor-pointer", theme.buttonBg)}
                    >
                      + Tarefa
                    </button>
                  </div>
                </div>

                {/* Tasks List */}
                <div className="p-3 space-y-1.5">
                  {pendingTasks.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-1">Tudo em dia nesta frente.</p>
                  ) : (
                    pendingTasks.map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50/60 border border-slate-100">
                        <span className="text-xs font-semibold text-slate-800 truncate">{t.title}</span>
                        <button
                          onClick={() => onToggleTask(t)}
                          className="text-[10.5px] font-bold text-slate-600 hover:text-slate-900 shrink-0"
                        >
                          Concluir ✓
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ 3. DESKTOP CARDS GRID (LIVELY, DISTINCT JEWEL THEMES, ELEVATED) ═══ */}
      <div className="hidden sm:grid sm:grid-cols-2 gap-5 sm:gap-6">
        {businesses.map((biz) => {
          const theme = BIZ_VISUAL_THEMES[biz.id] || DEFAULT_THEME;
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
              className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05),0_1px_3px_rgba(15,23,42,0.02)] hover:shadow-[0_8px_24px_-4px_rgba(15,23,42,0.08)] hover:border-slate-300 transition-all overflow-hidden flex flex-col relative"
            >
              {/* Vibrant individual top gradient line */}
              <div className={cn("h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

              {/* Card Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Glowing jewel icon */}
                    <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-xs transition-transform group-hover:scale-105", theme.iconBg, theme.iconBorder, theme.iconText)}>
                      <BizIcon className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/businesses/${biz.id}`}
                          className="text-[15px] font-black text-slate-900 hover:underline transition-colors truncate block"
                        >
                          {biz.name}
                        </Link>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn("text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-none border border-l-2", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                          {theme.tag}
                        </span>
                        <span className="text-[11.5px] font-medium text-slate-500 truncate">
                          {pendingTasks.length} {pendingTasks.length === 1 ? "ação pendente" : "ações pendentes"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {externalCrm && (
                      <a
                        href={externalCrm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("h-8 px-2.5 rounded-none text-xs font-mono font-bold border flex items-center gap-1.5 transition-colors shadow-2xs", theme.badgeBg, theme.badgeBorder, theme.badgeText)}
                        title={externalCrm.label}
                      >
                        <span>{biz.id === "biz-wholetailing" ? "CRM" : "Portal Obras"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onNewTask(biz.id)}
                      className={cn("h-8 px-3 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs active:opacity-85 touch-manipulation cursor-pointer", theme.buttonBg)}
                      title="Nova Tarefa"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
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

                {/* ═══ PROJETOS & OPORTUNIDADES (CLEAN COLLAPSED / EXPANDED ROW) ═══ */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <FolderGit2 className={cn("w-3.5 h-3.5", theme.iconText)} />
                      <span className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
                        {biz.id === "biz-construcao" ? "Obras em Curso" : "Oportunidades & Deals"}
                      </span>
                      <span className={cn("text-[10px] font-bold px-1.5 py-0.2 rounded-full border", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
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

                  {/* Inline Project Add Form */}
                  {newProjectBizId === biz.id && (
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 mt-2 animate-in shadow-xs">
                      <input
                        type="text"
                        placeholder={biz.id === "biz-construcao" ? "Nome da Obra (ex: Moradia Parede)..." : "Nome do Deal / Imóvel..."}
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
                          placeholder="Valor / Margem (opcional)"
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
                          className={cn("h-7 px-3 rounded-lg text-xs font-bold text-white shadow-2xs", theme.buttonBg)}
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Projects List if any */}
                  {bizProjects.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {bizProjects.map((p) => (
                        <div
                          key={p.id}
                          className="p-2 rounded-lg bg-white border border-slate-200/80 flex items-center justify-between gap-2 shadow-2xs"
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

              {/* ═══ TAREFAS / ACTIONS SECTION ═══ */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-black text-slate-900 uppercase tracking-wider">
                      {pendingTasks.length > 0 ? `${pendingTasks.length} ${pendingTasks.length === 1 ? "tarefa em aberto" : "tarefas em aberto"}` : "Tarefas em Dia"}
                    </span>
                    {doneTasks.length > 0 && (
                      <button
                        onClick={() => setShowDone((p) => ({ ...p, [biz.id]: !p[biz.id] }))}
                        className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
                      >
                        {isDoneVisible ? `Ocultar feitas (${doneTasks.length})` : `Ver feitas (${doneTasks.length})`}
                      </button>
                    )}
                  </div>

                  {/* When 0 tasks: Clean, pleasant non-repetitive state */}
                  {bizTasks.length === 0 ? (
                    <div className="py-6 px-4 rounded-xl bg-slate-50/60 border border-dashed border-slate-200 text-center space-y-1.5">
                      <p className="text-xs font-bold text-slate-700">Sem tarefas pendentes nesta frente</p>
                      <p className="text-[11px] text-slate-400">Tudo sob controlo. Podes adicionar uma ação em baixo.</p>
                    </div>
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
                                ? "bg-slate-50/60 border-slate-100 opacity-60"
                                : "bg-white border-slate-200 hover:border-slate-300 shadow-2xs"
                            )}
                          >
                            {/* Checkbox toggle */}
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

                            {/* Title & Description */}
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

                            {/* Priority & Due Badge */}
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={cn("px-2 py-0.5 rounded-none text-[10px] font-bold uppercase", pStyle.badge)}>
                                {pStyle.label}
                              </span>

                              {due && !isDone && (
                                <span
                                  className={cn(
                                    "flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-none",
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

                              {/* Task menu */}
                              <div className="relative">
                                <button
                                  onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                                  className="p-1 rounded-lg opacity-0 group-hover/t:opacity-100 transition-opacity hover:bg-slate-100 text-slate-400"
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

                {/* ═══ SINGLE CLEAN QUICK ADD BAR (NO DUPLICATES!) ═══ */}
                <div className="mt-4 pt-3.5 border-t border-slate-100">
                  {quickInputBizId === biz.id ? (
                    <div className="flex items-center gap-2 animate-in">
                      <input
                        type="text"
                        autoFocus
                        placeholder="Escreve a tarefa e prime Enter ↵"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleQuickAdd(biz.id);
                          if (e.key === "Escape") { setQuickInputBizId(null); setQuickTitle(""); }
                        }}
                        className="flex-1 h-8.5 px-3 rounded-xl text-xs font-medium bg-slate-50 border border-slate-300 focus:outline-none focus:border-slate-800 text-slate-900 focus:bg-white transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(biz.id)}
                        disabled={isSubmittingQuick || !quickTitle.trim()}
                        className={cn("h-8.5 px-3 rounded-xl text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50 active:opacity-85 touch-manipulation cursor-pointer", theme.buttonBg)}
                      >
                        {isSubmittingQuick ? "..." : "Adicionar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setQuickInputBizId(null); setQuickTitle(""); }}
                        className="h-8.5 px-2.5 rounded-lg text-xs text-slate-400 hover:text-slate-700 cursor-pointer touch-manipulation"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setQuickInputBizId(biz.id); setQuickTitle(""); }}
                      className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all flex items-center justify-center gap-2 group active:opacity-85 touch-manipulation cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-800 transition-colors" />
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in cursor-pointer touch-manipulation"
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
            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors shadow-xs"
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
