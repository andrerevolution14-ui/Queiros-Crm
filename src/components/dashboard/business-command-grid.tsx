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
  AlertCircle, Building2, HardHat, Home, RefreshCw, Handshake,
  MoreHorizontal, Trash2, Edit2,
  FolderGit2, ExternalLink, FileText,
  Calendar, Users,
  GripVertical, ChevronUp, ChevronDown, RotateCcw, ClipboardList, CheckSquare,
} from "lucide-react";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useCRM } from "@/components/layout/crm-shell";
import { getAgendaUpcomingEvents } from "@/lib/event-utils";
import { markdownOrTextToHtml } from "@/lib/note-utils";

interface Props {
  businesses: Business[];
  tasks: Task[];
  notes?: Note[];
  events?: Event[];
  isLoading?: boolean;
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
    tag: "Mediação & Joint Venture",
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
  "block-geral": {
    color: "#0f766e",
    gradientBar: "from-slate-800 via-teal-700 to-indigo-700",
    iconBg: "bg-teal-50 dark:bg-teal-950/60",
    iconText: "text-teal-700 dark:text-teal-300",
    iconBorder: "border-teal-200 dark:border-teal-800",
    badgeBg: "bg-slate-100 dark:bg-slate-800",
    badgeText: "text-slate-800 dark:text-slate-200",
    badgeBorder: "border-slate-300 dark:border-slate-700",
    buttonBg: "bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700",
    buttonHover: "hover:bg-slate-100 hover:text-slate-900",
    tag: "Operações Gerais",
  },
};

export function getBusinessTheme(biz: { id?: string; name?: string; color_code?: string }) {
  // 1. Direct ID match
  if (biz.id && BIZ_VISUAL_THEMES[biz.id]) {
    return BIZ_VISUAL_THEMES[biz.id];
  }

  // 2. Keyword match by business name
  const name = (biz.name || "").toLowerCase();
  if (biz.id === "block-geral" || name.includes("geral")) return BIZ_VISUAL_THEMES["block-geral"];
  if (name.includes("wholetail") || name.includes("mediaç") || name.includes("mediac") || name.includes("joint")) return BIZ_VISUAL_THEMES["biz-wholetailing"];
  if (name.includes("freitas") || name.includes("constru") || name.includes("renovaç") || name.includes("renovac") || name.includes("obra")) {
    return BIZ_VISUAL_THEMES["biz-construcao"];
  }
  if (name.includes("moradia")) return BIZ_VISUAL_THEMES["biz-promocao"];
  if (name.includes("prédio") || name.includes("predio") || name.includes("edifí") || name.includes("edifi")) {
    return BIZ_VISUAL_THEMES["biz-predios"];
  }
  if (name.includes("promo")) {
    return BIZ_VISUAL_THEMES["biz-promocao"];
  }
  if (name.includes("fix") || name.includes("flip")) return BIZ_VISUAL_THEMES["biz-fixflip"];
  if (name.includes("aquisi") || name.includes("cliente") || name.includes("solar") || name.includes("energ") || name.includes("renov")) {
    return BIZ_VISUAL_THEMES["biz-renovaveis"];
  }

  // 3. Match by color code
  const color = (biz.color_code || "").toLowerCase();
  if (color.includes("0284c7") || color.includes("0ea5e9") || color.includes("38bdf8")) {
    return BIZ_VISUAL_THEMES["biz-wholetailing"];
  }
  if (color.includes("2563eb") || color.includes("3b82f6")) {
    return BIZ_VISUAL_THEMES["biz-construcao"];
  }
  if (color.includes("d97706") || color.includes("f59e0b")) {
    return BIZ_VISUAL_THEMES["biz-promocao"];
  }
  if (color.includes("6366f1") || color.includes("4f46e5")) {
    return BIZ_VISUAL_THEMES["biz-predios"];
  }
  if (color.includes("7c3aed") || color.includes("8b5cf6") || color.includes("ec4899")) {
    return BIZ_VISUAL_THEMES["biz-fixflip"];
  }
  if (color.includes("059669") || color.includes("10b981") || color.includes("0891b2") || color.includes("0d9488")) {
    return BIZ_VISUAL_THEMES["biz-renovaveis"];
  }

  // Fallback to Wholetailing (Vibrant Ocean/Teal), never dull gray
  return BIZ_VISUAL_THEMES["biz-wholetailing"];
}

export function getExternalCrm(biz: { id?: string; name?: string }) {
  if (biz.id && BUSINESS_EXTERNAL_CRM_LINKS[biz.id]) return BUSINESS_EXTERNAL_CRM_LINKS[biz.id];
  const name = (biz.name || "").toLowerCase();
  if (name.includes("wholetail") || name.includes("mediaç") || name.includes("mediac")) return BUSINESS_EXTERNAL_CRM_LINKS["biz-wholetailing"];
  if (name.includes("freitas") || name.includes("constru")) return BUSINESS_EXTERNAL_CRM_LINKS["biz-construcao"];
  return undefined;
}

function getIcon(name: string) {
  if (name.includes("Moradia")) return Home;
  if (name.includes("Prédio") || name.includes("Predio")) return Building2;
  if (name.includes("Mediação") || name.includes("Mediacao") || name.includes("Joint") || name.includes("Wholetailing")) return Handshake;
  if (name.includes("Promo")) return Building2;
  if (name.includes("Freitas") || name.includes("Constru")) return HardHat;
  if (name.includes("Fix")) return Home;
  if (name.includes("Aquisi") || name.includes("Renov")) return Users;
  return Building2;
}

function getShortName(name: string) {
  if (name.includes("Moradia")) return "Moradias";
  if (name.includes("Prédio") || name.includes("Predio")) return "Prédios";
  if (name.includes("Mediação") || name.includes("Mediacao") || name.includes("Wholetailing")) return "Mediação";
  if (name.includes("Promo")) return "Moradias";
  if (name.includes("Freitas")) return "Freitas Renov.";
  if (name.includes("Constru")) return "Freitas Renov.";
  if (name.includes("Fix")) return "Fix & Flip";
  if (name.includes("Aquisi")) return "Aquisição Clientes";
  if (name.includes("Renov")) return "Aquisição Clientes";
  return name;
}

function fmtDue(d?: string | Date | null, isMounted?: boolean) {
  if (!d) return null;
  try {
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    if (isMounted) {
      if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
      if (isTomorrow(date)) return { text: "Amanhã", isToday: false, isOverdue: false };
      return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: isTaskOverdue(date) };
    }
    return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: false };
  } catch {
    return null;
  }
}

function fmtCreated(d?: string | Date | null) {
  if (!d) return null;
  try {
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    return format(date, "dd MMM", { locale: pt });
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────────────────────
// Sub-componente: QuickAdd inline por negocio
// ──────────────────────────────────────────────────────────
function QuickAddBar({
  bizId,
  buttonBg,
}: {
  bizId: string | null;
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
        business_id: bizId && bizId !== "block-geral" ? bizId : null,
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
        className="w-full py-2 px-3 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-2 active:opacity-75 touch-manipulation cursor-pointer"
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
        placeholder="Título da tarefa..."
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleAdd();
          if (e.key === "Escape") { setIsOpen(false); setTitle(""); }
        }}
        className="flex-1 h-9 px-3 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-slate-800 dark:focus:border-teal-400 text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 transition-colors touch-manipulation"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={saving || !title.trim()}
        className={cn("h-9 px-3.5 rounded-xl text-white text-xs font-bold transition-all shadow-sm disabled:opacity-40 active:opacity-75 touch-manipulation cursor-pointer", buttonBg)}
      >
        OK
      </button>
      <button
        type="button"
        onClick={() => { setIsOpen(false); setTitle(""); }}
        className="h-9 px-2 rounded-lg text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer touch-manipulation"
      >
        ✕
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────
// Componente Principal
// ──────────────────────────────────────────────────────────
export function BusinessCommandGrid({
  businesses = [],
  tasks = [],
  notes = [],
  events = [],
  isLoading = false,
  onToggleTask,
  onNewTask,
  onEditTask,
  onDeleteTask,
  onAddEvent,
  onEditEvent,
}: Props) {
  const { deleteNote, currentDateStr, openBusiness } = useCRM();
  const [mounted, setMounted] = useState(false);
  const [menuTaskId, setMenuTaskId] = useState<string | null>(null);
  const [selectedNotePreview, setSelectedNotePreview] = useState<Note | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Open projects state
  const [openProjects, setOpenProjects] = useState<OpenProject[]>(INITIAL_OPEN_PROJECTS);
  const [newProjectBizId, setNewProjectBizId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectStatus, setNewProjectStatus] = useState("");
  const [newProjectValue, setNewProjectValue] = useState("");

  const [showCompletedBiz, setShowCompletedBiz] = useState<Record<string, boolean>>({});
  const totalPendingTasks = (tasks || []).filter((t) => t?.status !== "DONE").length;
  const totalDoneTasks = (tasks || []).filter((t) => t?.status === "DONE").length;

  const upcomingEvents = useMemo(() => {
    if (!mounted) return (events || []).slice(0, 5);
    return getAgendaUpcomingEvents(events || []);
  }, [events, mounted]);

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

  // ── Gestão de Blocos (Negócios + Geral) & Ordenação Drag & Drop ──
  const allBlocks = useMemo(() => {
    return [
      { id: "block-geral", type: "general" as const, name: "Geral (Tarefas)" },
      ...businesses.map((biz) => ({
        id: biz.id,
        type: "business" as const,
        name: biz.name,
        business: biz,
      })),
    ];
  }, [businesses]);

  const [blockOrder, setBlockOrder] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("crm-command-blocks-order");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBlockOrder(parsed);
        }
      }
    } catch {}
  }, []);

  const orderedBlocks = useMemo(() => {
    if (!blockOrder || blockOrder.length === 0) return allBlocks;
    const list = [...allBlocks];
    return list.sort((a, b) => {
      const idxA = blockOrder.indexOf(a.id);
      const idxB = blockOrder.indexOf(b.id);
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [allBlocks, blockOrder]);

  const updateOrder = (newOrder: string[]) => {
    setBlockOrder(newOrder);
    try {
      localStorage.setItem("crm-command-blocks-order", JSON.stringify(newOrder));
    } catch {}
  };

  const moveBlock = (id: string, delta: number) => {
    const currentIds = orderedBlocks.map((b) => b.id);
    const fromIndex = currentIds.indexOf(id);
    if (fromIndex === -1) return;
    const toIndex = fromIndex + delta;
    if (toIndex < 0 || toIndex >= currentIds.length) return;
    const next = [...currentIds];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    updateOrder(next);
  };

  const resetOrder = () => {
    setBlockOrder([]);
    try {
      localStorage.removeItem("crm-command-blocks-order");
    } catch {}
  };

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dropTargetId !== id) {
      setDropTargetId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent, id: string) => {
    if (dropTargetId === id) {
      setDropTargetId(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    if (sourceId && sourceId !== targetId) {
      const currentIds = orderedBlocks.map((b) => b.id);
      const fromIdx = currentIds.indexOf(sourceId);
      const toIdx = currentIds.indexOf(targetId);
      if (fromIdx !== -1 && toIdx !== -1) {
        const next = [...currentIds];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        updateOrder(next);
      }
    }
    setDraggedId(null);
    setDropTargetId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTargetId(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">

      {/* ─── MOBILE AGENDA & REUNIÕES (VISÍVEL EM TELEMÓVEL E TABLET) ─── */}
      <div className="xl:hidden luxury-card rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-800 relative overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
        <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 to-indigo-600 absolute top-0 left-0" />

        <div className="flex items-center justify-between gap-2 mb-3 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-black text-slate-900 dark:text-white leading-tight">Reuniões &amp; Agenda</h2>
              <p suppressHydrationWarning className="text-[10.5px] text-slate-500 dark:text-slate-400 capitalize truncate">
                {currentDateStr}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onAddEvent && (
              <button
                type="button"
                onClick={onAddEvent}
                className="h-8 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-sm active:opacity-75 touch-manipulation cursor-pointer transition-all"
                title="Agendar nova reunião ou visita"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
                <span>Reunião</span>
              </button>
            )}
            <Link
              href="/calendar"
              className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center transition-colors"
            >
              Calendário
            </Link>
          </div>
        </div>

        {upcomingEvents.length > 0 ? (
          <div className="space-y-2">
            {upcomingEvents.slice(0, 5).map((evt: Event) => {
              let dateBadge = "Agendado";
              let timeBadge = evt.start_time || null;
              let isEvtToday = false;
              let isEvtTomorrow = false;
              try {
                const eventDate = new Date(evt.date);
                if (!isNaN(eventDate.getTime())) {
                  if (mounted) {
                    isEvtToday = isToday(eventDate);
                    isEvtTomorrow = isTomorrow(eventDate);
                    dateBadge = isEvtToday ? "Hoje" : isEvtTomorrow ? "Amanhã" : format(eventDate, "d MMM", { locale: pt });
                  } else {
                    dateBadge = format(eventDate, "d MMM", { locale: pt });
                  }
                }
              } catch {}

              return (
                <div
                  key={evt.id}
                  onClick={() => onEditEvent?.(evt)}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2.5 cursor-pointer transition-colors active:scale-98"
                  title="Clica para ver ou editar reunião"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="flex flex-col items-center justify-center px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 min-w-[54px] shadow-2xs">
                      <span
                        suppressHydrationWarning
                        className={cn(
                          "text-[10px] font-black uppercase tracking-wider",
                          isEvtToday ? "text-rose-600 dark:text-rose-400" : isEvtTomorrow ? "text-amber-600 dark:text-amber-400" : "text-teal-700 dark:text-teal-400"
                        )}
                      >
                        {dateBadge}
                      </span>
                      {timeBadge && (
                        <span suppressHydrationWarning className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                          {timeBadge}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">
                        {evt.title}
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                          {evt.type === "SITE_VISIT" ? "Visita" : evt.type === "MEETING" ? "Reunião" : evt.type === "CALL" ? "Chamada" : "Evento"}
                        </span>
                        {evt.business && (
                          <>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                              {evt.business.name.split("—")[0].trim()}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
              );
            })}
            {upcomingEvents.length > 5 && (
              <p className="text-[10.5px] text-center text-slate-400 dark:text-slate-400 font-medium pt-1">
                +{upcomingEvents.length - 5} mais no calendário
              </p>
            )}
          </div>
        ) : (
          <div className="py-4 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Sem reuniões pendentes</p>
            <p className="text-[11px] text-slate-400 dark:text-slate-400">Reuniões passadas já não são exibidas na agenda rápida.</p>
          </div>
        )}
      </div>

      {/* ─── GRELHA UNIFICADA DE FRENTES & TAREFAS (COM ARRASTAR E ORDENAÇÃO) ─── */}
      <div className="space-y-3">
        {/* Barra superior de controlo da ordem dos cartões */}
        <div className="flex items-center justify-between pb-1 px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[13px] font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Blocos &amp; Frentes ({orderedBlocks.length})
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
              <GripVertical className="w-3.5 h-3.5 text-slate-400" />
              Podes arrastar os cartões ou usar as setas para escolher a sua ordem
            </span>
          </div>

          {blockOrder.length > 0 && (
            <button
              type="button"
              onClick={resetOrder}
              className="text-[11.5px] font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 hover:underline cursor-pointer touch-manipulation transition-colors"
              title="Repor a ordem padrão dos blocos"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Repor Ordem</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {orderedBlocks.map((block, idx) => {
            const isGeneral = block.type === "general";
            const biz = block.type === "business" ? block.business : null;
            const theme = isGeneral ? BIZ_VISUAL_THEMES["block-geral"] : getBusinessTheme(biz!);
            const BizIcon = isGeneral ? ClipboardList : getIcon(biz!.name);
            const bizTasks = isGeneral
              ? tasks.filter((t) => !t.business_id || t.business_id === "null" || t.business_id === "general")
              : tasks.filter((t) => t.business_id === biz!.id);
            const doneTasks = bizTasks.filter((t) => t.status === "DONE");
            const pendingTasks = sortTasksByPriorityAndDueDate(bizTasks.filter((t) => t.status !== "DONE"));
            const externalCrm = biz ? getExternalCrm(biz) : undefined;
            const bizProjects = biz ? openProjects.filter((p) => p.businessId === biz.id) : [];

            return (
              <div
                key={block.id}
                draggable
                onDragStart={(e) => handleDragStart(e, block.id)}
                onDragOver={(e) => handleDragOver(e, block.id)}
                onDragLeave={(e) => handleDragLeave(e, block.id)}
                onDrop={(e) => handleDrop(e, block.id)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "bg-white dark:bg-slate-900 rounded-2xl border transition-all overflow-hidden flex flex-col relative",
                  draggedId === block.id
                    ? "opacity-40 scale-[0.98] border-dashed border-teal-500 shadow-inner"
                    : "border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700",
                  dropTargetId === block.id && draggedId !== block.id
                    ? "ring-2 ring-teal-500 ring-offset-2 scale-[1.01]"
                    : ""
                )}
              >
                <div className={cn("h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

                {/* Card Header */}
                <div className="p-3.5 sm:p-5 border-b border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                      {/* Drag handle & Move up/down */}
                      <div className="flex items-center gap-0.5 shrink-0 bg-slate-50 dark:bg-slate-800/80 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80">
                        <div
                          draggable
                          onDragStart={(e) => handleDragStart(e, block.id)}
                          className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
                          title="Arrastar para reordenar"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => moveBlock(block.id, -1)}
                            disabled={idx === 0}
                            className="p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-20 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded transition-colors cursor-pointer"
                            title="Mover para cima"
                          >
                            <ChevronUp className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(block.id, 1)}
                            disabled={idx === orderedBlocks.length - 1}
                            className="p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 disabled:opacity-20 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded transition-colors cursor-pointer"
                            title="Mover para baixo"
                          >
                            <ChevronDown className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>

                      {isGeneral ? (
                        <div
                          className={cn("w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm", theme.iconBg, theme.iconBorder, theme.iconText)}
                        >
                          <BizIcon className="w-5 h-5" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openBusiness(biz!.id)}
                          className={cn("w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm cursor-pointer touch-manipulation", theme.iconBg, theme.iconBorder, theme.iconText)}
                          title={`Abrir ${biz!.name}`}
                        >
                          <BizIcon className="w-5 h-5" />
                        </button>
                      )}

                      <div className="min-w-0">
                        {isGeneral ? (
                          <Link
                            href="/tasks"
                            className="text-sm sm:text-[15px] font-black text-slate-900 dark:text-white hover:underline transition-colors truncate block text-left cursor-pointer touch-manipulation"
                          >
                            {block.name}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openBusiness(biz!.id)}
                            className="text-sm sm:text-[15px] font-black text-slate-900 dark:text-white hover:underline transition-colors truncate block text-left cursor-pointer touch-manipulation"
                          >
                            {biz!.name}
                          </button>
                        )}
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className={cn("text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 border border-l-2", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                            {theme.tag}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 truncate">
                            {pendingTasks.length} {pendingTasks.length === 1 ? "ação" : "ações"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      {externalCrm && (
                        <a
                          href={externalCrm.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "h-8 w-8 sm:w-auto sm:px-2.5 text-xs font-mono font-bold border flex items-center justify-center gap-1.5 shadow-2xs rounded-xl transition-all",
                            theme.badgeBg, theme.badgeBorder, theme.badgeText
                          )}
                          title={externalCrm.label}
                        >
                          <span className="hidden sm:inline">CRM</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => onNewTask(isGeneral ? "" : biz!.id)}
                        className={cn("h-8 px-2.5 sm:px-3 rounded-xl text-white text-xs font-bold flex items-center gap-1 shadow-2xs active:opacity-75 touch-manipulation cursor-pointer", theme.buttonBg)}
                        title="Nova Tarefa"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tarefa</span>
                      </button>

                      {isGeneral ? (
                        <Link
                          href="/tasks"
                          className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer touch-manipulation"
                          title="Ver todas as tarefas"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openBusiness(biz!.id)}
                          className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer touch-manipulation"
                          title="Ver página completa"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

              {/* Card Body - TAREFAS EM PRIMEIRO LUGAR (Ação Imediata) */}
              <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      {pendingTasks.length > 0
                        ? `${pendingTasks.length} ${pendingTasks.length === 1 ? "ação em aberto" : "ações em aberto"}`
                        : "Tarefas em Dia"}
                    </span>
                    {doneTasks.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowCompletedBiz((prev) => ({ ...prev, [block.id]: !prev[block.id] }))}
                          className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1 bg-teal-50 hover:bg-teal-100/80 px-2.5 py-1.5 rounded-lg border border-teal-200 transition-colors touch-manipulation cursor-pointer"
                          title={showCompletedBiz[block.id] ? "Ocultar tarefas concluídas" : "Ver tarefas concluídas"}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                          <span>{showCompletedBiz[block.id] ? "Ocultar" : "Ver"} Concluídas ({doneTasks.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            doneTasks.forEach((t) => onDeleteTask(t.id));
                          }}
                          className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100/80 px-2 py-1.5 rounded-lg border border-rose-200 transition-colors touch-manipulation cursor-pointer flex items-center gap-1"
                          title="Eliminar todas as tarefas concluídas desta frente"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          <span className="hidden sm:inline">Limpar</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {isLoading ? (
                    <div className="space-y-2 py-2">
                      <div className="h-10 rounded-xl bg-slate-100/90 dark:bg-slate-800/60 animate-pulse" />
                      <div className="h-10 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 animate-pulse" />
                    </div>
                  ) : pendingTasks.length === 0 ? (
                    <div className="py-6 px-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-1.5">
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Sem tarefas pendentes</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Adiciona uma ação rápida em baixo.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                      {pendingTasks.map((task) => {
                        const isDone = task.status === "DONE";
                        const pStyle = PRIORITY_STYLES[task.priority];
                        const due = fmtDue(task.due_date, mounted);

                        return (
                          <div
                            key={task.id}
                            className={cn(
                              "group/t p-2.5 rounded-xl border transition-all cursor-pointer",
                              isDone
                                ? "bg-slate-50 dark:bg-slate-900/60 border-slate-100 dark:border-slate-800 opacity-60"
                                : "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 shadow-2xs"
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              {/* Large 44px Touch Target Checkbox */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleTask(task);
                                }}
                                className="shrink-0 -m-2 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center transition-transform active:scale-80 text-slate-400 hover:text-emerald-600 touch-manipulation cursor-pointer"
                                title="Marcar como concluída"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                ) : (
                                  <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 hover:text-emerald-600" />
                                )}
                              </button>

                              <div
                                className="min-w-0 flex-1 cursor-pointer select-none"
                                onClick={() => onToggleTask(task)}
                              >
                                <div className="flex items-start justify-between gap-1.5">
                                  <span
                                    className={cn(
                                      "text-[13px] font-bold text-slate-900 dark:text-white block leading-snug break-words",
                                      isDone && "line-through text-slate-400 dark:text-slate-500 font-normal"
                                    )}
                                  >
                                    {task.title}
                                  </span>

                                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteTask(task.id)}
                                      className="p-1.5 rounded-lg text-slate-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors touch-manipulation cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                                      title="Eliminar tarefa"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onEditTask(task)}
                                      className="p-1.5 rounded-lg text-slate-300 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors touch-manipulation cursor-pointer min-w-[32px] min-h-[32px] flex items-center justify-center"
                                      title="Editar tarefa"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {task.description && !isDone && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5 leading-relaxed font-medium">
                                    {task.description}
                                  </p>
                                )}

                                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                  <span className={cn("px-1.5 py-0.5 text-[9.5px] font-bold uppercase rounded-md", pStyle.badge)}>
                                    {pStyle.label}
                                  </span>

                                  {due && !isDone ? (
                                    <span
                                      suppressHydrationWarning
                                      className={cn(
                                        "flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md",
                                        due.isOverdue
                                          ? "bg-red-50 text-red-700 border border-red-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800"
                                          : due.isToday
                                          ? "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800 font-bold"
                                          : "bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                                      )}
                                    >
                                      <Clock className="w-3 h-3" />
                                      <span suppressHydrationWarning>{due.text}</span>
                                    </span>
                                  ) : task.created_at ? (
                                    <span
                                      suppressHydrationWarning
                                      className="flex items-center gap-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded-md"
                                    >
                                      <Calendar className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                                      <span suppressHydrationWarning>{fmtCreated(task.created_at)}</span>
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Completed Tasks Drawer */}
                  {showCompletedBiz[block.id] && doneTasks.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200/90 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-900/60 p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          <span>Concluídas ({doneTasks.length})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            doneTasks.forEach((t) => onDeleteTask(t.id));
                          }}
                          className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:underline cursor-pointer touch-manipulation flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3 text-rose-500" />
                          <span>Limpar Todas</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                        {doneTasks.map((t) => (
                          <div
                            key={t.id}
                            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shadow-2xs"
                          >
                            <button
                              type="button"
                              onClick={() => onToggleTask(t)}
                              className="shrink-0 -m-1.5 p-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center text-emerald-600 dark:text-emerald-400 cursor-pointer touch-manipulation"
                              title="Restaurar para pendente"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            </button>
                            <span
                              onClick={() => onToggleTask(t)}
                              className="text-xs text-slate-400 dark:text-slate-400 line-through flex-1 truncate cursor-pointer select-none py-1"
                              title="Clica para reabrir tarefa"
                            >
                              {t.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(t.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer touch-manipulation shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
                              title="Eliminar definitivamente"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Add Bar */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <QuickAddBar bizId={isGeneral ? null : biz!.id} buttonBg={theme.buttonBg} />
                </div>

                {/* Projetos & Oportunidades - Bloco Recolhível Discreto na Base (apenas para frentes de negócio) */}
                {biz && (
                  <details className="group/deals rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 overflow-hidden mt-3">
                    <summary className="p-2.5 flex items-center justify-between text-xs cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors">
                      <div className="flex items-center gap-2">
                        <FolderGit2 className={cn("w-3.5 h-3.5", theme.iconText)} />
                        <span className="font-bold text-slate-700 dark:text-slate-200 text-[11px] uppercase tracking-wider">
                          {biz.id === "biz-construcao" ? "Obras em Curso" : "Oportunidades & Deals"}
                        </span>
                        <span className={cn("text-[10px] font-bold px-1.5 rounded-full border", theme.badgeBg, theme.badgeBorder, theme.badgeText)}>
                          {bizProjects.length}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 group-open/deals:rotate-90 transition-transform">
                        ▶
                      </span>
                    </summary>

                    <div className="p-2.5 pt-1 space-y-2 border-t border-slate-100">
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => setNewProjectBizId(newProjectBizId === biz.id ? null : biz.id)}
                          className="text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:underline"
                        >
                          {newProjectBizId === biz.id ? "Cancelar" : "+ Adicionar"}
                        </button>
                      </div>

                      {newProjectBizId === biz.id && (
                        <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2 animate-in shadow-sm">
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

                      {bizProjects.length > 0 ? (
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
                      ) : (
                        <p className="text-[11px] text-slate-400 py-1 text-center">Sem itens adicionados.</p>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </div>
          );
        })}
      </div>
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
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedNotePreview.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotePreview(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div
              className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 max-h-96 overflow-y-auto leading-relaxed font-normal prose prose-slate dark:prose-invert max-w-none [&_mark]:px-1 [&_mark]:rounded-xs"
              dangerouslySetInnerHTML={{
                __html: markdownOrTextToHtml(selectedNotePreview.content || ""),
              }}
            />
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Tens a certeza que queres eliminar esta nota?")) {
                    await deleteNote(selectedNotePreview.id);
                    setSelectedNotePreview(null);
                  }
                }}
                className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-red-700 dark:text-rose-300 border border-red-200 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
              <Link
                href="/notes"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white text-xs font-extrabold transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5 text-teal-400 dark:text-white" />
                <span>Abrir e Editar na Base de Conhecimento</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
