"use client";

import { useState, useEffect, useCallback, useMemo, createContext, useContext, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { TaskModal } from "../tasks/task-modal";
import { EventModal } from "../events/event-modal";
import { CommandBar } from "../search/command-bar";
import { Business, Task, Priority, TaskStatus, Event, Note, Goal, Deal, FutureDeal, Website, StudyItem, WaitingItem, Sheet, Situation } from "@/lib/types";
import { api } from "@/lib/api-client";
import { PRECONFIGURED_BUSINESSES } from "@/lib/constants";
import { MobileTabBar } from "./mobile-tab-bar";

export type ActiveTab = "dashboard" | "tasks" | "calendar" | "notes" | "goals" | "finances" | "vindouros" | "websites" | "documents" | "estudar" | "folhas" | "situacoes" | "business";

interface CRMContextType {
  businesses: Business[];
  isDatabaseLive: boolean;
  /** Só tarefas principais (os passos/subtarefas ficam dentro da tarefa-mãe). */
  tasks: Task[];
  /** Todas as tarefas, incluindo passos/subtarefas. */
  allTasks: Task[];
  /** Passos diretos de uma tarefa, por ordem de criação. */
  getSubtasks: (parentId: string) => Task[];
  addSubtask: (parent: Task, title: string) => Promise<void>;
  /** "Situações" — mini-projetos (não são tarefas). */
  situations: Situation[];
  createSituation: (data: Partial<Situation>) => Promise<Situation | null>;
  updateSituation: (id: string, data: Partial<Situation>) => Promise<void>;
  deleteSituation: (id: string) => Promise<void>;
  /** "Folhas" — folhas de cálculo. */
  sheets: Sheet[];
  createSheet: (data: Partial<Sheet>) => Promise<Sheet | null>;
  updateSheet: (id: string, data: Partial<Sheet>) => Promise<boolean>;
  deleteSheet: (id: string) => Promise<void>;
  /** "À espera de" — lista própria (não são tarefas). */
  waitingItems: WaitingItem[];
  saveWaiting: (data: Partial<WaitingItem> & { title?: string }) => Promise<void>;
  deleteWaiting: (id: string) => Promise<void>;
  renameTask: (task: Task, title: string) => Promise<void>;
  events: Event[];
  notes: Note[];
  goals: Goal[];
  deals: Deal[];
  futureDeals: FutureDeal[];
  websites: Website[];
  studies: StudyItem[];
  saveStudy: (data: Partial<StudyItem> & { title?: string }) => Promise<void>;
  deleteStudy: (id: string) => Promise<void>;
  isLoading: boolean;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab, bizId?: string) => void;
  /** Muda a vista de imediato (sem esperar pelo servidor) — usado pelos links do menu. */
  previewTab: (tab: ActiveTab, bizId?: string) => void;
  selectedBizId: string | null;
  openBusiness: (bizId: string) => void;
  currentDateStr: string;
  theme: "light" | "dark";
  toggleTheme: () => void;
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  refreshData: () => Promise<void>;
  saveTask: (data: {
    id?: string;
    title: string;
    description?: string;
    priority?: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id?: string | null;
    waiting_for?: string | null;
    waiting_since?: string | null;
    situation_id?: string | null;
  }) => Promise<Task | void>;
  toggleTask: (task: Task) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  saveNote: (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => Promise<Note | void>;
  deleteNote: (id: string) => Promise<void>;
  saveGoal: (data: {
    id?: string;
    title: string;
    description?: string;
    quarter: string;
    target_value?: number | null;
    current_value?: number | null;
    unit?: string | null;
    business_id?: string | null;
  }) => Promise<void>;
  toggleGoal: (id: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  saveDeal: (data: {
    id?: string;
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }) => Promise<void>;
  deleteDeal: (id: string) => Promise<void>;
  saveFutureDeal: (data: {
    id?: string;
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }) => Promise<void>;
  deleteFutureDeal: (id: string) => Promise<void>;
  saveWebsite: (data: {
    id?: string;
    name: string;
    url: string;
    status?: string;
    category?: string | null;
    notes?: string | null;
    business_id?: string | null;
  }) => Promise<void>;
  deleteWebsite: (id: string) => Promise<void>;
  reorderWebsites: (orderedIds: string[]) => Promise<void>;
  openNewTaskModal: (defaultBizId?: string, defaultDueDate?: string) => void;
  openEditTaskModal: (task: Task) => void;
  openNewEventModal: (defaultDate?: string, defaultTime?: string) => void;
  openEditEventModal: (event: Event) => void;
  openMobileMenu: () => void;
  onOpenCommandBar: () => void;
}

const CRMContext = createContext<CRMContextType | null>(null);

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error("useCRM must be within CRMShell");
  return ctx;
}

const INITIAL_BUSINESSES: Business[] = PRECONFIGURED_BUSINESSES.map((b) => ({
  id: b.id,
  name: b.name,
  description: b.description,
  color_code: b.color_code,
}));

interface CRMShellProps {
  children: ReactNode;
  initialBusinesses?: Business[];
  initialTasks?: Task[];
  initialEvents?: Event[];
  initialNotes?: Note[];
  initialGoals?: Goal[];
  initialDeals?: Deal[];
  initialFutureDeals?: FutureDeal[];
  initialWebsites?: Website[];
  currentDateStr?: string;
}

export function CRMShell({
  children,
  initialBusinesses = INITIAL_BUSINESSES,
  initialTasks = [],
  initialEvents = [],
  initialNotes = [],
  initialGoals = [],
  initialDeals = [],
  initialFutureDeals = [],
  initialWebsites = [],
  currentDateStr: initialCurrentDateStr = "",
}: CRMShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const getTabFromPath = useCallback((path: string): { tab: ActiveTab; bizId: string | null } => {
    if (!path) return { tab: "dashboard", bizId: null };
    if (path.startsWith("/tasks") || path.startsWith("/tarefas")) {
      return { tab: "tasks", bizId: null };
    }
    if (path.startsWith("/calendar") || path.startsWith("/agenda")) {
      return { tab: "calendar", bizId: null };
    }
    if (path.startsWith("/notes") || path.startsWith("/notas")) {
      return { tab: "notes", bizId: null };
    }
    if (path.startsWith("/goals") || path.startsWith("/objetivos")) {
      return { tab: "goals", bizId: null };
    }
    if (path.startsWith("/finances") || path.startsWith("/lucro")) {
      return { tab: "finances", bizId: null };
    }
    if (path.startsWith("/vindouros") || path.startsWith("/manifestar")) {
      return { tab: "vindouros", bizId: null };
    }
    if (path.startsWith("/websites") || path.startsWith("/sites")) {
      return { tab: "websites", bizId: null };
    }
    if (path.startsWith("/situacoes")) {
      return { tab: "situacoes", bizId: null };
    }
    if (path.startsWith("/folhas")) {
      return { tab: "folhas", bizId: null };
    }
    if (path.startsWith("/estudar")) {
      return { tab: "estudar", bizId: null };
    }
    if (path.startsWith("/documents") || path.startsWith("/documentos")) {
      return { tab: "documents", bizId: null };
    }
    if (path.startsWith("/businesses/")) {
      const bizId = path.replace("/businesses/", "");
      return { tab: "business", bizId: bizId || null };
    }
    return { tab: "dashboard", bizId: null };
  }, []);

  const [businesses, setBusinesses] = useState<Business[]>(
    initialBusinesses && initialBusinesses.length > 0 ? initialBusinesses : INITIAL_BUSINESSES
  );
  const [isDatabaseLive, setIsDatabaseLive] = useState(true);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [futureDeals, setFutureDeals] = useState<FutureDeal[]>(initialFutureDeals);
  const [websites, setWebsites] = useState<Website[]>(initialWebsites);
  const [studies, setStudies] = useState<StudyItem[]>([]);
  const [waitingItems, setWaitingItems] = useState<WaitingItem[]>([]);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [situations, setSituations] = useState<Situation[]>([]);
  const [isLoading, setIsLoading] = useState(initialTasks.length === 0);
  const [currentDateStr, setCurrentDateStr] = useState<string>(initialCurrentDateStr);

  const [privacyMode, setPrivacyMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem("crm-privacy") === "true";
      } catch {}
    }
    return false;
  });

  const togglePrivacyMode = useCallback(() => {
    setPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("crm-privacy", String(next));
      } catch {}
      return next;
    });
  }, []);

  // Estado inicial a partir do URL (igual no servidor e no browser → sem saltos)
  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => getTabFromPath(pathname || "/").tab);
  const [selectedBizId, setSelectedBizId] = useState<string | null>(() => getTabFromPath(pathname || "/").bizId);

  const previewTab = useCallback((tab: ActiveTab, bizId?: string) => {
    setActiveTabState(tab);
    setSelectedBizId(tab === "business" ? bizId ?? null : null);
  }, []);

  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("crm-theme");
      if (
        saved === "dark" ||
        (!saved && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches)
      ) {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      } else {
        setTheme("light");
        document.documentElement.classList.remove("dark");
      }
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("crm-theme", next);
      } catch {}
      if (next === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      const raw = new Intl.DateTimeFormat("pt-PT", {
        weekday: "short",
        day: "numeric",
        month: "long",
      }).format(new Date());
      setCurrentDateStr(raw.charAt(0).toUpperCase() + raw.slice(1));
    } catch {}
  }, []);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCommandBarOpen, setIsCommandBarOpen] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [eventToEdit, setEventToEdit] = useState<Event | null>(null);
  const [modalDefaultBizId, setModalDefaultBizId] = useState<string | undefined>();
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>();
  const [modalDefaultTime, setModalDefaultTime] = useState<string | undefined>();
  const [modalDefaultDueDate, setModalDefaultDueDate] = useState<string | undefined>();

  useEffect(() => {
    if (!pathname) return;
    const { tab, bizId } = getTabFromPath(pathname);
    setActiveTabState(tab);
    setSelectedBizId(bizId);
  }, [pathname, getTabFromPath]);

  const openBusiness = useCallback((bizId: string) => {
    setSelectedBizId(bizId);
    setActiveTabState("business");
    router.push(`/businesses/${bizId}`);
  }, [router]);

  const setActiveTab = useCallback(
    (tab: ActiveTab, bizId?: string) => {
      setActiveTabState(tab);
      if (tab === "business" && bizId) {
        setSelectedBizId(bizId);
        router.push(`/businesses/${bizId}`);
      } else if (tab === "dashboard") {
        setSelectedBizId(null);
        router.push("/");
      } else {
        setSelectedBizId(null);
        router.push(`/${tab}`);
      }
    },
    [router]
  );

  const loadData = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      if (data.businesses && data.businesses.length > 0) {
        setBusinesses(data.businesses);
        setIsDatabaseLive(data.databaseLive);
      }
      if (Array.isArray(data.tasks)) {
        setTasks((prev) => {
          const pending = prev.filter((t) => t.id.startsWith("temp-"));
          if (pending.length === 0) return data.tasks;
          return [
            ...pending,
            ...data.tasks.filter((t: Task) => !pending.some((p) => p.title === t.title && p.business_id === t.business_id)),
          ];
        });
      }
      if (Array.isArray(data.events)) {
        setEvents((prev) => {
          const pending = prev.filter((e) => e.id.startsWith("temp-"));
          if (pending.length === 0) return data.events;
          return [...pending, ...data.events];
        });
      }
      if (Array.isArray(data.notes)) {
        setNotes((prev) => {
          const pending = prev.filter((n) => n.id.startsWith("temp-"));
          if (pending.length === 0) return data.notes;
          return [...pending, ...data.notes];
        });
      }
      if (Array.isArray(data.goals)) {
        setGoals((prev) => {
          const pending = prev.filter((g) => g.id.startsWith("temp-"));
          if (pending.length === 0) return data.goals;
          return [...pending, ...data.goals];
        });
      }
      if (Array.isArray(data.deals)) {
        setDeals((prev) => {
          const pending = prev.filter((d) => d.id.startsWith("temp-"));
          if (pending.length === 0) return data.deals;
          return [...pending, ...data.deals];
        });
      }
      if (Array.isArray(data.futureDeals)) {
        setFutureDeals((prev) => {
          const pending = prev.filter((d) => d.id.startsWith("temp-"));
          if (pending.length === 0) return data.futureDeals;
          return [...pending, ...data.futureDeals];
        });
      }
      if (Array.isArray(data.sheets)) setSheets(data.sheets);
      if (Array.isArray(data.situations)) setSituations(data.situations);
      if (Array.isArray(data.waiting)) {
        setWaitingItems((prev) => {
          const pending = prev.filter((x) => x.id.startsWith("temp-"));
          return pending.length === 0 ? data.waiting : [...data.waiting, ...pending];
        });
      }
      if (Array.isArray(data.studies)) {
        setStudies((prev) => {
          const pending = prev.filter((x) => x.id.startsWith("temp-"));
          return pending.length === 0 ? data.studies : [...pending, ...data.studies];
        });
      }
      if (Array.isArray(data.websites)) {
        setWebsites((prev) => {
          const pending = prev.filter((w) => w.id.startsWith("temp-"));
          if (pending.length === 0) return data.websites;
          return [...pending, ...data.websites];
        });
      }
    } catch (e) {
      console.warn("Bootstrap sync error, falling back to separate calls:", e);
      try {
        const [biz, tks, evts, nts, gls, dls, fdls, wbs] = await Promise.all([
          api.getBusinesses().catch(() => null),
          api.getTasks().catch(() => []),
          api.getEvents().catch(() => []),
          api.getNotes().catch(() => []),
          api.getGoals().catch(() => []),
          api.getDeals().catch(() => []),
          api.getFutureDeals().catch(() => []),
          api.getWebsites().catch(() => []),
        ]);
        if (biz?.businesses) {
          setBusinesses(biz.businesses);
          setIsDatabaseLive(biz.isLive);
        }
        if (Array.isArray(tks)) setTasks(tks);
        if (Array.isArray(evts)) setEvents(evts);
        if (Array.isArray(nts)) setNotes(nts);
        if (Array.isArray(gls)) setGoals(gls);
        if (Array.isArray(dls)) setDeals(dls);
        if (Array.isArray(fdls)) setFutureDeals(fdls);
        if (Array.isArray(wbs)) setWebsites(wbs);
      } catch (fallbackErr) {
        console.error("All fetch fallbacks failed:", fallbackErr);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/login")) return;
    loadData();

    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        const activeEl = document.activeElement;
        const tag = activeEl?.tagName?.toLowerCase();
        const isTyping =
          tag === "input" ||
          tag === "textarea" ||
          (activeEl as HTMLElement)?.isContentEditable;
        if (isTyping) {
          // O utilizador está ativamente a escrever num campo ou editor; não perturbar!
          return;
        }
        if (!pathname || pathname.startsWith("/login")) return;
    loadData();
      }
    }, 15000);

    return () => {
      clearTimeout(safetyTimer);
      clearInterval(interval);
    };
  }, [loadData, pathname]);

  useEffect(() => {
    const handleDataChanged = () => {
      if (!pathname || pathname.startsWith("/login")) return;
      loadData();
    };
    window.addEventListener("crm:data-changed", handleDataChanged);
    return () => window.removeEventListener("crm:data-changed", handleDataChanged);
  }, [loadData, pathname]);

  const openNewTaskModal = (defaultBizId?: string, defaultDueDate?: string) => {
    setTaskToEdit(null);
    setModalDefaultBizId(defaultBizId);
    setModalDefaultDueDate(defaultDueDate);
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setTaskToEdit(task);
    setModalDefaultBizId(task.business_id || undefined);
    setIsTaskModalOpen(true);
  };

  const openNewEventModal = (date?: string, time?: string) => {
    setEventToEdit(null);
    setModalDefaultDate(date);
    setModalDefaultTime(time);
    setIsEventModalOpen(true);
  };

  const openEditEventModal = (event: Event) => {
    setEventToEdit(event);
    const dateStr = typeof event.date === "string"
      ? event.date
      : event.date
      ? new Date(event.date).toISOString()
      : undefined;
    setModalDefaultDate(dateStr);
    setIsEventModalOpen(true);
  };

  // ── Task mutations ──────────────────────────────────────────
  const handleSaveTask = async (data: {
    id?: string;
    title: string;
    description?: string;
    priority?: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id?: string | null;
    waiting_for?: string | null;
    waiting_since?: string | null;
    situation_id?: string | null;
  }): Promise<Task | void> => {
    const priority = data.priority || "MEDIUM";
    const status = data.status || "TODO";
    const bizId = data.business_id && data.business_id !== "general" && data.business_id !== "ALL" ? data.business_id : null;

    if (data.id) {
      const previous = tasks.find((t) => t.id === data.id);
      const businessChanged = (previous?.business_id ?? null) !== bizId;
      setTasks((prev) =>
        prev.map((t) =>
          t.id === data.id
            ? { ...t, ...data, business_id: bizId, priority, status, updated_at: new Date().toISOString() }
            : t
        )
      );
      try {
        const updated = await api.updateTask(data.id, { ...data, business_id: bizId, priority, status });
        setTasks((prev) => prev.map((t) => (t.id === data.id ? updated : t)));
        // os passos acompanham o negócio da tarefa-mãe (feito no servidor) → refrescar
        if (businessChanged) loadData();
        return updated;
      } catch (e) {
        console.error("Erro ao actualizar tarefa:", e);
        await loadData();
        throw e;
      }
    } else {
      const tempId = `temp-task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const targetBiz = bizId ? businesses.find((b) => b.id === bizId) : undefined;
      const optimisticTask: Task = {
        id: tempId,
        title: data.title,
        description: data.description || null,
        priority,
        status,
        due_date: data.due_date || null,
        business_id: bizId,
        situation_id: data.situation_id ?? null,
        business: targetBiz
          ? {
              id: targetBiz.id,
              name: targetBiz.name,
              color_code: targetBiz.color_code,
              description: targetBiz.description,
            }
          : undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setTasks((prev) => [optimisticTask, ...prev]);

      try {
        const created = await api.createTask({
          title: data.title,
          description: data.description,
          priority,
          status,
          due_date: data.due_date,
          business_id: bizId,
          waiting_for: data.waiting_for ?? null,
          waiting_since: data.waiting_since ?? null,
          situation_id: data.situation_id ?? null,
        });

        setTasks((prev) => {
          const index = prev.findIndex((t) => t.id === tempId);
          if (index !== -1) {
            const next = [...prev];
            next[index] = created;
            return next;
          }
          if (!prev.some((t) => t.id === created.id)) {
            return [created, ...prev];
          }
          return prev;
        });
        return created;
      } catch (e) {
        console.error("Erro ao criar tarefa:", e);
        setTasks((prev) => prev.filter((t) => t.id !== tempId));
        throw e;
      }
    }
  };

  const toggleTask = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      await api.updateTask(task.id, { status: nextStatus });
    } catch (e) {
      console.error("Erro ao toggle tarefa:", e);
      await loadData();
    }
  };

  const deleteTask = async (taskId: string) => {
    setTasks((prev) => {
      // remove a tarefa e todos os seus passos (o servidor faz o mesmo)
      const gone = new Set([taskId]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const t of prev) {
          if (t.parent_id && gone.has(t.parent_id) && !gone.has(t.id)) {
            gone.add(t.id);
            grew = true;
          }
        }
      }
      return prev.filter((t) => !gone.has(t.id));
    });
    try {
      await api.deleteTask(taskId);
    } catch (e) {
      console.error("Erro ao eliminar tarefa:", e);
      await loadData();
    }
  };

  // ── Situações ───────────────────────────────────────────────
  const createSituation = async (data: Partial<Situation>): Promise<Situation | null> => {
    try {
      const created = await api.createSituation(data);
      setSituations((prev) => [created, ...prev]);
      return created;
    } catch (e) {
      console.error("Erro ao criar situação:", e);
      return null;
    }
  };

  const updateSituation = async (id: string, data: Partial<Situation>) => {
    const now = new Date().toISOString();
    setSituations((prev) => prev.map((s) => (s.id === id ? { ...s, ...data, last_activity: now, updated_at: now } : s)));
    try {
      const updated = await api.updateSituation(id, data);
      setSituations((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (e) {
      console.error("Erro ao guardar situação:", e);
      await loadData();
    }
  };

  const deleteSituation = async (id: string) => {
    setSituations((prev) => prev.filter((s) => s.id !== id));
    // as ligações ficam soltas (o servidor faz o mesmo) — nada é apagado
    setTasks((prev) => prev.map((t) => (t.situation_id === id ? { ...t, situation_id: null } : t)));
    setWaitingItems((prev) => prev.map((w) => (w.situation_id === id ? { ...w, situation_id: null } : w)));
    setSheets((prev) => prev.map((x) => (x.situation_id === id ? { ...x, situation_id: null } : x)));
    try {
      await api.deleteSituation(id);
    } catch (e) {
      console.error("Erro ao eliminar situação:", e);
      await loadData();
    }
  };

  // ── Folhas ──────────────────────────────────────────────────
  const createSheet = async (data: Partial<Sheet>): Promise<Sheet | null> => {
    try {
      const created = await api.createSheet(data);
      setSheets((prev) => [created, ...prev]);
      return created;
    } catch (e) {
      console.error("Erro ao criar folha:", e);
      return null;
    }
  };

  /** Guarda (o editor chama isto com atraso enquanto escreves). Devolve false se falhar. */
  const updateSheet = async (id: string, data: Partial<Sheet>): Promise<boolean> => {
    setSheets((prev) => prev.map((s) => (s.id === id ? { ...s, ...data, updated_at: new Date().toISOString() } : s)));
    try {
      const updated = await api.updateSheet(id, data);
      setSheets((prev) => prev.map((s) => (s.id === id ? updated : s)));
      return true;
    } catch (e) {
      console.error("Erro ao guardar folha:", e);
      return false;
    }
  };

  const deleteSheet = async (id: string) => {
    setSheets((prev) => prev.filter((s) => s.id !== id));
    try {
      await api.deleteSheet(id);
    } catch (e) {
      console.error("Erro ao eliminar folha:", e);
      await loadData();
    }
  };

  // ── "À espera de" (lista própria, não são tarefas) ──────────
  const saveWaiting = async (data: Partial<WaitingItem> & { title?: string }) => {
    if (data.id) {
      const id = data.id;
      setWaitingItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
      if (id.startsWith("temp-")) return;
      try {
        const updated = await api.updateWaiting(id, data);
        setWaitingItems((prev) => prev.map((x) => (x.id === id ? updated : x)));
      } catch (e) {
        console.error("Erro ao atualizar 'à espera':", e);
        await loadData();
      }
      return;
    }
    const title = (data.title || "").trim();
    if (!title) return;
    const tempId = `temp-wait-${Date.now()}`;
    const now = new Date().toISOString();
    setWaitingItems((prev) => [
      ...prev,
      { id: tempId, title, waiting_for: data.waiting_for ?? null, business_id: data.business_id ?? null, notes: null, since: now, resolved_at: null, created_at: now, updated_at: now },
    ]);
    try {
      const created = await api.createWaiting({ ...data, title });
      setWaitingItems((prev) => prev.map((x) => (x.id === tempId ? created : x)));
    } catch (e) {
      console.error("Erro ao criar 'à espera':", e);
      setWaitingItems((prev) => prev.filter((x) => x.id !== tempId));
    }
  };

  const deleteWaiting = async (id: string) => {
    setWaitingItems((prev) => prev.filter((x) => x.id !== id));
    if (id.startsWith("temp-")) return;
    try {
      await api.deleteWaiting(id);
    } catch (e) {
      console.error("Erro ao eliminar 'à espera':", e);
      await loadData();
    }
  };

  // ── Subtarefas / passos ─────────────────────────────────────
  const topLevelTasks = useMemo(() => tasks.filter((t) => !t.parent_id), [tasks]);

  const subtasksByParent = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.parent_id) continue;
      const list = map.get(t.parent_id) ?? [];
      list.push(t);
      map.set(t.parent_id, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }
    return map;
  }, [tasks]);

  const getSubtasks = useCallback(
    (parentId: string) => subtasksByParent.get(parentId) ?? [],
    [subtasksByParent]
  );

  const addSubtask = async (parent: Task, title: string) => {
    const clean = title.trim();
    if (!clean || parent.id.startsWith("temp-")) return;
    const tempId = `temp-step-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const optimistic: Task = {
      id: tempId,
      title: clean,
      description: null,
      priority: parent.priority,
      status: "TODO",
      due_date: null,
      business_id: parent.business_id ?? null,
      business: parent.business ?? null,
      parent_id: parent.id,
      created_at: now,
      updated_at: now,
    };
    setTasks((prev) => [...prev, optimistic]);
    try {
      const created = await api.createTask({
        title: clean,
        priority: parent.priority,
        status: "TODO",
        business_id: parent.business_id ?? null,
        parent_id: parent.id,
      });
      setTasks((prev) => prev.map((t) => (t.id === tempId ? created : t)));
    } catch (e) {
      console.error("Erro ao criar passo:", e);
      setTasks((prev) => prev.filter((t) => t.id !== tempId));
    }
  };

  const renameTask = async (task: Task, title: string) => {
    const clean = title.trim();
    if (!clean || clean === task.title || task.id.startsWith("temp-")) return;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, title: clean } : t)));
    try {
      await api.updateTask(task.id, { title: clean });
    } catch (e) {
      console.error("Erro ao renomear tarefa:", e);
      await loadData();
    }
  };

  // ── A Estudar ──────────────────────────────────────────────
  const saveStudy = async (data: Partial<StudyItem> & { title?: string }) => {
    if (data.id) {
      const id = data.id;
      setStudies((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
      if (id.startsWith("temp-")) return;
      try {
        const updated = await api.updateStudy(id, data);
        setStudies((prev) => prev.map((x) => (x.id === id ? updated : x)));
      } catch (e) {
        console.error("Erro ao atualizar estudo:", e);
        await loadData();
      }
      return;
    }
    const title = (data.title || "").trim();
    if (!title) return;
    const tempId = `temp-study-${Date.now()}`;
    const now = new Date().toISOString();
    setStudies((prev) => [{ id: tempId, title, notes: data.notes ?? null, url: data.url ?? null, topic: data.topic ?? null, status: "TODO", created_at: now, updated_at: now }, ...prev]);
    try {
      const created = await api.createStudy({ ...data, title });
      setStudies((prev) => prev.map((x) => (x.id === tempId ? created : x)));
    } catch (e) {
      console.error("Erro ao criar estudo:", e);
      setStudies((prev) => prev.filter((x) => x.id !== tempId));
    }
  };

  const deleteStudy = async (id: string) => {
    setStudies((prev) => prev.filter((x) => x.id !== id));
    if (id.startsWith("temp-")) return;
    try {
      await api.deleteStudy(id);
    } catch (e) {
      console.error("Erro ao eliminar estudo:", e);
      await loadData();
    }
  };

  // ── Note mutations ──────────────────────────────────────────
  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => {
    const bizId = data.business_id && data.business_id !== "null" && data.business_id !== "" ? data.business_id : null;
    const targetBiz = bizId ? businesses.find((b) => b.id === bizId) : null;

    if (data.id) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === data.id
            ? {
                ...n,
                title: data.title,
                content: data.content,
                business_id: bizId,
                business: targetBiz
                  ? { id: targetBiz.id, name: targetBiz.name, color_code: targetBiz.color_code }
                  : null,
                updated_at: new Date().toISOString(),
              }
            : n
        )
      );
      try {
        const updated = await api.updateNote(data.id, {
          title: data.title,
          content: data.content,
          business_id: bizId,
        });
        setNotes((prev) => prev.map((n) => (n.id === data.id ? updated : n)));
        return updated;
      } catch (e) {
        console.error("Erro ao actualizar nota:", e);
        await loadData();
      }
    } else {
      const tempId = `temp-note-${Date.now()}`;
      const optimisticNote: Note = {
        id: tempId,
        title: data.title || "Sem título",
        content: data.content,
        business_id: bizId,
        business: targetBiz
          ? { id: targetBiz.id, name: targetBiz.name, color_code: targetBiz.color_code }
          : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setNotes((prev) => [optimisticNote, ...prev]);

      try {
        const created = await api.createNote({
          title: data.title,
          content: data.content,
          business_id: bizId,
        });
        setNotes((prev) => prev.map((n) => (n.id === tempId ? created : n)));
        return created;
      } catch (e) {
        console.error("Erro ao criar nota:", e);
        setNotes((prev) => prev.filter((n) => n.id !== tempId));
      }
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    try {
      await api.deleteNote(noteId);
    } catch (e) {
      console.error("Erro ao eliminar nota:", e);
      await loadData();
    }
  };

  // ── Event mutations ─────────────────────────────────────────
  const handleSaveEvent = async (data: {
    id?: string;
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type: string;
    recurrence?: string;
    recurrence_count?: number;
    recurrence_until?: string | null;
    update_series?: boolean;
    business_id?: string | null;
  }) => {
    if (data.id) {
      if (data.update_series) {
        try {
          const res = await api.updateEvent(data.id, data);
          if (Array.isArray(res)) {
            const updatedMap = new Map(res.map((e) => [e.id, e]));
            setEvents((prev) => prev.map((e) => updatedMap.get(e.id) || e));
          } else {
            await loadData();
          }
        } catch (e) {
          console.error("Erro ao atualizar série de eventos:", e);
          await loadData();
        }
      } else {
        setEvents((prev) => prev.map((e) => (e.id === data.id ? { ...e, ...data } : e)));
        try {
          const updated = await api.updateEvent(data.id, data);
          const single = Array.isArray(updated) ? updated[0] : updated;
          if (single) {
            setEvents((prev) => prev.map((e) => (e.id === data.id ? single : e)));
          }
        } catch (e) {
          console.error("Erro ao actualizar evento:", e);
          await loadData();
        }
      }
    } else {
      try {
        const created = await api.createEvent(data);
        const list = Array.isArray(created) ? created : [created];
        setEvents((prev) => [...prev, ...list]);
      } catch (e) {
        console.error("Erro ao criar evento:", e);
        await loadData();
      }
    }
  };

  const handleDeleteEvent = async (id: string, options?: { deleteSeries?: boolean }) => {
    try {
      const res = await api.deleteEvent(id, options);
      if (res?.deletedIds && res.deletedIds.length > 0) {
        const idSet = new Set(res.deletedIds);
        setEvents((prev) => prev.filter((e) => !idSet.has(e.id)));
      } else {
        setEvents((prev) => prev.filter((e) => e.id !== id));
      }
    } catch (e) {
      console.error("Erro ao eliminar evento:", e);
      await loadData();
    }
  };

  // ── Goal mutations ──────────────────────────────────────────
  const handleSaveGoal = async (data: {
    id?: string;
    title: string;
    description?: string;
    quarter: string;
    target_value?: number | null;
    current_value?: number | null;
    unit?: string | null;
    business_id?: string | null;
  }) => {
    if (data.id) {
      setGoals((prev) =>
        prev.map((g) =>
          g.id === data.id
            ? { ...g, ...data, updated_at: new Date().toISOString() }
            : g
        )
      );
      try {
        const updated = await api.updateGoal(data.id, data as any);
        setGoals((prev) => prev.map((g) => (g.id === data.id ? updated : g)));
      } catch (e) {
        console.error("Erro ao atualizar objetivo:", e);
        await loadData();
      }
    } else {
      const tempId = `temp-goal-${Date.now()}`;
      const optimisticGoal: Goal = {
        id: tempId,
        title: data.title,
        description: data.description || null,
        quarter: data.quarter,
        year: 2026,
        quarter_number: 1,
        completed: false,
        target_value: data.target_value ?? null,
        current_value: data.current_value ?? null,
        unit: data.unit ?? null,
        business_id: data.business_id || null,
        business: data.business_id ? businesses.find((b) => b.id === data.business_id) || null : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setGoals((prev) => [optimisticGoal, ...prev]);

      try {
        const created = await api.createGoal(data);
        setGoals((prev) => prev.map((g) => (g.id === tempId ? created : g)));
      } catch (e) {
        console.error("Erro ao criar objetivo:", e);
        setGoals((prev) => prev.filter((g) => g.id !== tempId));
        await loadData();
      }
    }
  };

  const handleToggleGoal = async (id: string) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              completed: !g.completed,
              completed_at: !g.completed ? new Date().toISOString() : null,
            }
          : g
      )
    );
    try {
      const updated = await api.toggleGoal(id);
      setGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    } catch (e) {
      console.error("Erro ao toggle objetivo:", e);
      await loadData();
    }
  };

  const handleDeleteGoal = async (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    try {
      await api.deleteGoal(id);
    } catch (e) {
      console.error("Erro ao eliminar objetivo:", e);
      await loadData();
    }
  };

  // ── Deal mutations ──────────────────────────────────────────
  const handleSaveDeal = async (data: {
    id?: string;
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }) => {
    if (data.id) {
      setDeals((prev) =>
        prev.map((d) =>
          d.id === data.id
            ? { ...d, ...data, updated_at: new Date().toISOString() }
            : d
        )
      );
      try {
        const updated = await api.updateDeal(data.id, data as any);
        setDeals((prev) => prev.map((d) => (d.id === data.id ? updated : d)));
      } catch (e) {
        console.error("Erro ao atualizar transação:", e);
        await loadData();
      }
    } else {
      const tempId = `temp-deal-${Date.now()}`;
      const optimisticDeal: Deal = {
        id: tempId,
        title: data.title,
        description: data.description || null,
        amount: Number(data.amount),
        date: data.date,
        type: data.type || "SALE",
        status: data.status || "COMPLETED",
        business_id: data.business_id || null,
        business: data.business_id ? businesses.find((b) => b.id === data.business_id) || null : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setDeals((prev) => [optimisticDeal, ...prev]);

      try {
        const created = await api.createDeal(data);
        setDeals((prev) => prev.map((d) => (d.id === tempId ? created : d)));
      } catch (e) {
        console.error("Erro ao criar transação:", e);
        setDeals((prev) => prev.filter((d) => d.id !== tempId));
        await loadData();
      }
    }
  };

  const handleDeleteDeal = async (id: string) => {
    setDeals((prev) => prev.filter((d) => d.id !== id));
    try {
      await api.deleteDeal(id);
    } catch (e) {
      console.error("Erro ao eliminar transação:", e);
      await loadData();
    }
  };

  // ── Future Deal mutations (Lucros Vindouros) ─────────────────
  const handleSaveFutureDeal = async (data: {
    id?: string;
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }) => {
    if (data.id) {
      setFutureDeals((prev) =>
        prev.map((d) =>
          d.id === data.id
            ? { ...d, ...data, updated_at: new Date().toISOString() }
            : d
        )
      );
      try {
        const updated = await api.updateFutureDeal(data.id, data as any);
        setFutureDeals((prev) => prev.map((d) => (d.id === data.id ? updated : d)));
      } catch (e) {
        console.error("Erro ao atualizar lucro vindouro:", e);
        await loadData();
      }
    } else {
      const tempId = `temp-future-deal-${Date.now()}`;
      const optimisticDeal: FutureDeal = {
        id: tempId,
        title: data.title,
        description: data.description || null,
        amount: Number(data.amount),
        date: data.date,
        type: data.type || "SALE",
        status: data.status || "COMPLETED",
        business_id: data.business_id || null,
        business: data.business_id ? businesses.find((b) => b.id === data.business_id) || null : null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setFutureDeals((prev) => [optimisticDeal, ...prev]);

      try {
        const created = await api.createFutureDeal(data);
        setFutureDeals((prev) => prev.map((d) => (d.id === tempId ? created : d)));
      } catch (e) {
        console.error("Erro ao criar lucro vindouro:", e);
        setFutureDeals((prev) => prev.filter((d) => d.id !== tempId));
        await loadData();
      }
    }
  };

  const handleDeleteFutureDeal = async (id: string) => {
    setFutureDeals((prev) => prev.filter((d) => d.id !== id));
    try {
      await api.deleteFutureDeal(id);
    } catch (e) {
      console.error("Erro ao eliminar lucro vindouro:", e);
      await loadData();
    }
  };

  // ── Website mutations ───────────────────────────────────────
  const handleSaveWebsite = async (data: {
    id?: string;
    name: string;
    url: string;
    status?: string;
    category?: string | null;
    notes?: string | null;
    business_id?: string | null;
  }) => {
    let formattedUrl = data.url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    if (data.id) {
      setWebsites((prev) =>
        prev.map((w) =>
          w.id === data.id
            ? { ...w, ...data, url: formattedUrl, updated_at: new Date().toISOString() }
            : w
        )
      );
      try {
        const updated = await api.updateWebsite(data.id, { ...data, url: formattedUrl });
        setWebsites((prev) => prev.map((w) => (w.id === data.id ? updated : w)));
      } catch (e) {
        console.error("Erro ao atualizar website:", e);
        await loadData();
      }
    } else {
      const tempId = `temp-web-${Date.now()}`;
      const targetBiz = data.business_id ? businesses.find((b) => b.id === data.business_id) || null : null;
      const optimisticWeb: Website = {
        id: tempId,
        name: data.name.trim(),
        url: formattedUrl,
        status: data.status || "ACTIVE",
        category: data.category || "WEBSITE",
        notes: data.notes ? data.notes.trim() : null,
        business_id: data.business_id || null,
        business: targetBiz,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setWebsites((prev) => [optimisticWeb, ...prev]);

      try {
        const created = await api.createWebsite({ ...data, url: formattedUrl });
        setWebsites((prev) => prev.map((w) => (w.id === tempId ? created : w)));
      } catch (e) {
        console.error("Erro ao criar website:", e);
        setWebsites((prev) => prev.filter((w) => w.id !== tempId));
        await loadData();
      }
    }
  };

  const handleDeleteWebsite = async (id: string) => {
    setWebsites((prev) => prev.filter((w) => w.id !== id));
    try {
      await api.deleteWebsite(id);
    } catch (e) {
      console.error("Erro ao eliminar website:", e);
      await loadData();
    }
  };

  const handleReorderWebsites = async (orderedIds: string[]) => {
    setWebsites((prev) => {
      const orderMap = new Map<string, number>();
      orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      const sorted = [...prev].sort((a, b) => {
        const orderA = orderMap.has(a.id) ? orderMap.get(a.id)! : 9999;
        const orderB = orderMap.has(b.id) ? orderMap.get(b.id)! : 9999;
        return orderA - orderB;
      });
      return sorted;
    });

    try {
      localStorage.setItem("crm-websites-order", JSON.stringify(orderedIds));
    } catch {}

    try {
      await api.reorderWebsites(orderedIds);
    } catch (e) {
      console.error("Erro ao salvar ordenação de websites:", e);
    }
  };

  if (pathname?.startsWith("/login")) {
    return <>{children}</>;
  }

  return (
    <CRMContext.Provider
      value={{
        businesses,
        isDatabaseLive,
        tasks: topLevelTasks,
        allTasks: tasks,
        studies,
        saveStudy,
        deleteStudy,
        getSubtasks,
        addSubtask,
        waitingItems,
        situations,
        createSituation,
        updateSituation,
        deleteSituation,
        sheets,
        createSheet,
        updateSheet,
        deleteSheet,
        saveWaiting,
        deleteWaiting,
        renameTask,
        events,
        notes,
        goals,
        deals,
        futureDeals,
        websites,
        isLoading,
        activeTab,
        setActiveTab,
        previewTab,
        selectedBizId,
        openBusiness,
        currentDateStr,
        theme,
        toggleTheme,
        privacyMode,
        togglePrivacyMode,
        refreshData: loadData,
        saveTask: handleSaveTask,
        toggleTask,
        deleteTask,
        saveNote: handleSaveNote,
        deleteNote: handleDeleteNote,
        saveGoal: handleSaveGoal,
        toggleGoal: handleToggleGoal,
        deleteGoal: handleDeleteGoal,
        saveDeal: handleSaveDeal,
        deleteDeal: handleDeleteDeal,
        saveFutureDeal: handleSaveFutureDeal,
        deleteFutureDeal: handleDeleteFutureDeal,
        saveWebsite: handleSaveWebsite,
        deleteWebsite: handleDeleteWebsite,
        reorderWebsites: handleReorderWebsites,
        openNewTaskModal,
        openEditTaskModal,
        openNewEventModal,
        openEditEventModal,
        openMobileMenu: () => setIsOpenMobile(true),
        onOpenCommandBar: () => setIsCommandBarOpen(true),
      }}
    >
      <div className="aero-bg glass-ui relative flex flex-col min-h-screen text-[#0f172a] dark:text-[#f8fafc] transition-colors duration-200">
        <Sidebar
          businesses={businesses}
          isDatabaseLive={isDatabaseLive}
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          onOpenNewTaskModal={() => openNewTaskModal()}
          onOpenCommandBar={() => setIsCommandBarOpen(true)}
        />
        <div className="flex-1 flex flex-col min-w-0 mx-2 sm:mx-4 lg:ml-24 lg:mr-4 mt-3 mb-20 lg:mb-4 rounded-2xl overflow-clip crm-content transition-colors duration-200">
          {children}
        </div>
        <MobileTabBar />

        {/* Global Modals */}
        <TaskModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
          onSave={handleSaveTask}
          businesses={businesses}
          initialTask={taskToEdit}
          defaultBusinessId={modalDefaultBizId}
          defaultDueDate={modalDefaultDueDate}
        />
        <EventModal
          isOpen={isEventModalOpen}
          onClose={() => {
            setIsEventModalOpen(false);
            setEventToEdit(null);
          }}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          businesses={businesses}
          initialEvent={eventToEdit}
          defaultDate={modalDefaultDate}
          defaultTime={modalDefaultTime}
        />
        <CommandBar
          isOpen={isCommandBarOpen}
          onClose={() => setIsCommandBarOpen(false)}
          businesses={businesses}
          onOpenNewTaskModal={() => openNewTaskModal()}
          onOpenNewEventModal={() => openNewEventModal()}
        />
      </div>
    </CRMContext.Provider>
  );
}
