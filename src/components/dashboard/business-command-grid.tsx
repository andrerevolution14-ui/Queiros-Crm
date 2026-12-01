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
import { StepProgressPill } from "@/components/tasks/task-steps";
import { WaitingBadge } from "@/components/waiting/waiting-panel";
import { BusinessMark } from "@/components/brand/business-logo";
import { getBusinessBrand } from "@/lib/business-brands";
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
    color: "#2563eb",
    gradientBar: "from-[#2563eb] to-[#60a5fa]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#2563eb] dark:text-[#60a5fa]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#2563eb] dark:text-[#60a5fa]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#2563eb] hover:bg-[#1d4ed8]",
    buttonHover: "hover:bg-slate-50 hover:text-[#2563eb]",
    tag: "Mediação",
  },
  "biz-construcao": {
    color: "#d97706",
    gradientBar: "from-[#d97706] to-[#fbbf24]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#d97706] dark:text-[#fbbf24]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#d97706] dark:text-[#fbbf24]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#d97706] hover:bg-[#b45309]",
    buttonHover: "hover:bg-slate-50 hover:text-[#d97706]",
    tag: "Obras & Remodelações",
  },
  "biz-promocao": {
    color: "#059669",
    gradientBar: "from-[#059669] to-[#34d399]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#059669] dark:text-[#34d399]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#059669] dark:text-[#34d399]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#059669] hover:bg-[#047857]",
    buttonHover: "hover:bg-slate-50 hover:text-[#059669]",
    tag: "Moradias & Lotes",
  },
  "biz-predios": {
    color: "#7c3aed",
    gradientBar: "from-[#7c3aed] to-[#a78bfa]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#7c3aed] dark:text-[#a78bfa]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#7c3aed] dark:text-[#a78bfa]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#7c3aed] hover:bg-[#6d28d9]",
    buttonHover: "hover:bg-slate-50 hover:text-[#7c3aed]",
    tag: "Prédios & Edifícios",
  },
  "biz-fixflip": {
    color: "#e11d48",
    gradientBar: "from-[#e11d48] to-[#fb7185]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#e11d48] dark:text-[#fb7185]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#e11d48] dark:text-[#fb7185]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#e11d48] hover:bg-[#be123c]",
    buttonHover: "hover:bg-slate-50 hover:text-[#e11d48]",
    tag: "Reabilitação",
  },
  "biz-renovaveis": {
    color: "#475569",
    gradientBar: "from-[#475569] to-[#94a3b8]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#475569] dark:text-[#94a3b8]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#475569] dark:text-[#94a3b8]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#475569] hover:bg-[#334155]",
    buttonHover: "hover:bg-slate-50 hover:text-[#475569]",
    tag: "Arquivado",
  },
  "block-geral": {
    color: "#1e3a8a",
    gradientBar: "from-[#1e3a8a] to-[#3b82f6]",
    iconBg: "bg-white/70 dark:bg-white/5",
    iconText: "text-[#1e3a8a] dark:text-[#3b82f6]",
    iconBorder: "border-slate-200 dark:border-white/10",
    badgeBg: "bg-white/60 dark:bg-white/5",
    badgeText: "text-[#1e3a8a] dark:text-[#3b82f6]",
    badgeBorder: "border-slate-200 dark:border-white/10",
    buttonBg: "bg-[#1e3a8a] hover:bg-[#172554]",
    buttonHover: "hover:bg-slate-50 hover:text-[#1e3a8a]",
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
        <div className="h-1.5 w-full bg-[#16365e] absolute top-0 left-0" />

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
            <h2 className="font-display text-[19px] font-semibold text-slate-900 dark:text-white tracking-tight">
              Carteira de Negócios
            </h2>
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              {orderedBlocks.length} frentes · arrasta para reordenar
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
                  "group/card bg-white dark:bg-slate-900 rounded-2xl border transition-all overflow-hidden flex flex-col relative",
                  draggedId === block.id
                    ? "opacity-40 scale-[0.98] border-dashed border-teal-500 shadow-inner"
                    : "border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700",
                  dropTargetId === block.id && draggedId !== block.id
                    ? "ring-2 ring-teal-500 ring-offset-2 scale-[1.01]"
                    : ""
                )}
              >
                <div className={cn("biz-bar h-1.5 w-full bg-gradient-to-r", theme.gradientBar)} />

                {/* Card Header (com um tom suave da cor do negócio) */}
                <div
                  className="p-3.5 sm:p-5 border-b border-slate-100 dark:border-slate-800/80"
                  style={{ backgroundImage: `linear-gradient(120deg, ${theme.color}1f 0%, ${theme.color}08 45%, transparent 75%)` }}
                >
                  <div className="flex items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 overflow-hidden">
                      {/* Drag handle & Move up/down */}
                      <div className="flex lg:hidden items-center gap-0.5 shrink-0 p-0.5 rounded-lg">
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
                          className={cn(
                            "w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border shadow-sm cursor-pointer touch-manipulation",
                            getBusinessBrand(biz!.id) ? "brand-tile" : cn(theme.iconBg, theme.iconBorder, theme.iconText)
                          )}
                          title={`Abrir ${biz!.name}`}
                        >
                          {getBusinessBrand(biz!.id) ? <BusinessMark bizId={biz!.id} /> : <BizIcon className="w-5 h-5" />}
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
                        <div className="flex items-center gap-2 mt-1 min-w-0">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300 truncate">
                            {theme.tag} · {pendingTasks.length} {pendingTasks.length === 1 ? "ação" : "ações"}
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
                          <span className="hidden 2xl:inline">CRM</span>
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
                        <span className="hidden 2xl:inline">Tarefa</span>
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
                        : "Sem ações pendentes"}
                    </span>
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
                                onClick={() => onEditTask(task)}
                                title="Abrir tarefa e passos"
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

                                <WaitingBadge task={task} className="mt-1.5" />
                                <StepProgressPill task={task} />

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
