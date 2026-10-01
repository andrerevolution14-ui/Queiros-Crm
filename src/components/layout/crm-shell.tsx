"use client";

import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { TaskModal } from "../tasks/task-modal";
import { EventModal } from "../events/event-modal";
import { CommandBar } from "../search/command-bar";
import { Business, Task, Priority, TaskStatus, Event, Note } from "@/lib/types";
import { api } from "@/lib/api-client";
import { PRECONFIGURED_BUSINESSES } from "@/lib/constants";
import { MobileTabBar } from "./mobile-tab-bar";
import { AppViewOrchestrator } from "./app-view-orchestrator";

export type ActiveTab = "dashboard" | "tasks" | "calendar" | "notes" | "business";

interface CRMContextType {
  businesses: Business[];
  isDatabaseLive: boolean;
  tasks: Task[];
  events: Event[];
  notes: Note[];
  isLoading: boolean;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab, bizId?: string) => void;
  selectedBizId: string | null;
  openBusiness: (bizId: string) => void;
  currentDateStr: string;
  theme: "light" | "dark";
  toggleTheme: () => void;
  refreshData: () => Promise<void>;
  saveTask: (data: {
    id?: string;
    title: string;
    description?: string;
    priority?: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id: string;
  }) => Promise<void>;
  toggleTask: (task: Task) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  saveNote: (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => Promise<Note | void>;
  deleteNote: (id: string) => Promise<void>;
  openNewTaskModal: (defaultBizId?: string) => void;
  openEditTaskModal: (task: Task) => void;
  openNewEventModal: (defaultDate?: string) => void;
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
  currentDateStr?: string;
}

export function CRMShell({
  children,
  initialBusinesses = INITIAL_BUSINESSES,
  initialTasks = [],
  initialEvents = [],
  initialNotes = [],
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
  const [isLoading, setIsLoading] = useState(initialTasks.length === 0);
  const [currentDateStr, setCurrentDateStr] = useState<string>(initialCurrentDateStr);

  const [activeTab, setActiveTabState] = useState<ActiveTab>(() => {
    if (typeof window !== "undefined") {
      return getTabFromPath(window.location.pathname).tab;
    }
    return "dashboard";
  });
  const [selectedBizId, setSelectedBizId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return getTabFromPath(window.location.pathname).bizId;
    }
    return null;
  });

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

  // Synchronize state when pathname changes via Next.js router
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

  const setActiveTab = useCallback((tab: ActiveTab, bizId?: string) => {
    if (tab === "business" && bizId) {
      setSelectedBizId(bizId);
    } else if (tab !== "business") {
      setSelectedBizId(null);
    }
    setActiveTabState(tab);
    const targetUrl = tab === "dashboard"
      ? "/"
      : tab === "business" && bizId
      ? `/businesses/${bizId}`
      : `/${tab}`;
    router.push(targetUrl);
  }, [router]);

  // ── Carrega todos os dados do servidor via Bootstrap Unificado ──
  const loadData = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      if (data.businesses && data.businesses.length > 0) {
        setBusinesses((prev) => {
          if (
            prev.length === data.businesses.length &&
            prev.every(
              (b, i) =>
                b.id === data.businesses[i].id &&
                b.name === data.businesses[i].name &&
                b.color_code === data.businesses[i].color_code
            )
          ) {
            return prev;
          }
          return data.businesses;
        });
        setIsDatabaseLive(data.databaseLive);
      }
      if (Array.isArray(data.tasks)) {
        setTasks((prev) => {
          const pending = prev.filter((t) => t.id.startsWith("temp-"));
          if (pending.length === 0) return data.tasks;
          return [
            ...pending,
            ...data.tasks.filter((t) => !pending.some((p) => p.title === t.title && p.business_id === t.business_id)),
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
    } catch (e) {
      console.warn("Bootstrap sync error, falling back to separate calls:", e);
      try {
        const [biz, tks, evts, nts] = await Promise.all([
          api.getBusinesses().catch(() => null),
          api.getTasks().catch(() => []),
          api.getEvents().catch(() => []),
          api.getNotes().catch(() => []),
        ]);
        if (biz?.businesses) {
          setBusinesses((prev) => {
            if (
              prev.length === biz.businesses.length &&
              prev.every(
                (b, i) =>
                  b.id === biz.businesses[i].id &&
                  b.name === biz.businesses[i].name &&
                  b.color_code === biz.businesses[i].color_code
              )
            ) {
              return prev;
            }
            return biz.businesses;
          });
          setIsDatabaseLive(biz.isLive);
        }
        if (Array.isArray(tks)) {
          setTasks((prev) => {
            const pending = prev.filter((t) => t.id.startsWith("temp-"));
            if (pending.length === 0) return tks;
            return [...pending, ...tks.filter((t) => !pending.some((p) => p.title === t.title && p.business_id === t.business_id))];
          });
        }
        if (Array.isArray(evts)) setEvents(evts);
        if (Array.isArray(nts)) setNotes(nts);
      } catch (fallbackErr) {
        console.error("All fetch fallbacks failed:", fallbackErr);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();

    // Safety timeout: dismiss skeleton loader after 2.5s maximum so user is NEVER stuck on mobile
    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);

    // Auto-polling sync (idêntico ao CRM-wholetaling): cada 10s quando a página está visível
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        loadData();
      }
    }, 10000);

    return () => {
      clearTimeout(safetyTimer);
      clearInterval(interval);
    };
  }, [loadData]);

  // Escuta eventos globais de alteração de dados
  useEffect(() => {
    const handleDataChanged = () => {
      loadData();
    };
    window.addEventListener("crm:data-changed", handleDataChanged);
    return () => window.removeEventListener("crm:data-changed", handleDataChanged);
  }, [loadData]);

  // Keyboard shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandBarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // ── Modal helpers ─────────────────────────────────────────
  const openNewTaskModal = (bizId?: string) => {
    setTaskToEdit(null);
    setModalDefaultBizId(bizId);
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setTaskToEdit(task);
    setModalDefaultBizId(task.business_id);
    setIsTaskModalOpen(true);
  };

  const openNewEventModal = (date?: string) => {
    setEventToEdit(null);
    setModalDefaultDate(date);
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

  // ── Task mutations (Instant Optimistic UI + Async Background Sync) ──
  // ── Task mutations (Instant Optimistic UI + Server Sync) ──
  const handleSaveTask = async (data: {
    id?: string;
    title: string;
    description?: string;
    priority?: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id: string;
  }) => {
    const priority = data.priority || "MEDIUM";
    const status = data.status || "TODO";

    if (data.id) {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) =>
          t.id === data.id
            ? { ...t, ...data, priority, status, updated_at: new Date().toISOString() }
            : t
        )
      );
      try {
        const updated = await api.updateTask(data.id, { ...data, priority, status });
        setTasks((prev) => prev.map((t) => (t.id === data.id ? updated : t)));
      } catch (e) {
        console.error("Erro ao actualizar tarefa:", e);
        await loadData(); // rollback
        throw e;
      }
    } else {
      // Instant Optimistic Create
      const tempId = `temp-task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const targetBiz = businesses.find((b) => b.id === data.business_id);
      const optimisticTask: Task = {
        id: tempId,
        title: data.title,
        description: data.description || null,
        priority,
        status,
        due_date: data.due_date || null,
        business_id: data.business_id,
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
          business_id: data.business_id,
        });

        setTasks((prev) => {
          const hasTemp = prev.some((t) => t.id === tempId);
          if (hasTemp) {
            return prev.map((t) => (t.id === tempId ? created : t));
          }
          const exists = prev.some((t) => t.id === created.id);
          if (!exists) {
            return [created, ...prev];
          }
          return prev;
        });
      } catch (e) {
        console.error("Erro ao criar tarefa:", e);
        setTasks((prev) => prev.filter((t) => t.id !== tempId));
        throw e;
      }
    }
  };

  const toggleTask = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    // Optimistic
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      await api.updateTask(task.id, { status: nextStatus });
    } catch (e) {
      console.error("Erro ao toggle tarefa:", e);
      await loadData();
    }
  };

  const deleteTask = async (taskId: string) => {
    // Optimistic
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    try {
      await api.deleteTask(taskId);
    } catch (e) {
      console.error("Erro ao eliminar tarefa:", e);
      await loadData();
    }
  };

  // ── Note mutations (optimistic UI + server sync) ──────────
  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => {
    const bizId = data.business_id && data.business_id !== "null" && data.business_id !== "" ? data.business_id : null;
    const targetBiz = bizId ? businesses.find((b) => b.id === bizId) : null;

    if (data.id) {
      // Optimistic edit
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
      // Optimistic create
      const tempId = `temp-note-${Date.now()}`;
      const optimisticNote: Note = {
        id: tempId,
        title: data.title || "Sem título",
        content: data.content,
        business_id: bizId,
        business: targetBiz
          ? { id: targetBiz.id, name: targetBiz.name, color_code: targetBiz.color_code }
          : null,
        searchable_index: `${data.title} ${data.content}`,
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
    // Optimistic delete
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    try {
      await api.deleteNote(noteId);
    } catch (e) {
      console.error("Erro ao eliminar nota:", e);
      await loadData();
    }
  };

  // ── Event mutations ───────────────────────────────────────
  const handleSaveEvent = async (data: {
    id?: string;
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type: string;
    business_id?: string | null;
  }) => {
    if (data.id) {
      setEvents((prev) => prev.map((e) => (e.id === data.id ? { ...e, ...data } : e)));
      try {
        const updated = await api.updateEvent(data.id, data);
        setEvents((prev) => prev.map((e) => (e.id === data.id ? updated : e)));
      } catch (e) {
        console.error("Erro ao actualizar evento:", e);
        await loadData();
      }
    } else {
      try {
        const created = await api.createEvent(data);
        setEvents((prev) => [...prev, created]);
      } catch (e) {
        console.error("Erro ao criar evento:", e);
        await loadData();
      }
    }
  };

  const handleDeleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    try {
      await api.deleteEvent(id);
    } catch (e) {
      console.error("Erro ao eliminar evento:", e);
      await loadData();
    }
  };

  return (
    <CRMContext.Provider
      value={{
        businesses,
        isDatabaseLive,
        tasks,
        events,
        notes,
        isLoading,
        activeTab,
        setActiveTab,
        selectedBizId,
        openBusiness,
        currentDateStr,
        theme,
        toggleTheme,
        refreshData: loadData,
        saveTask: handleSaveTask,
        toggleTask,
        deleteTask,
        saveNote: handleSaveNote,
        deleteNote: handleDeleteNote,
        openNewTaskModal,
        openEditTaskModal,
        openNewEventModal,
        openEditEventModal,
        openMobileMenu: () => setIsOpenMobile(true),
        onOpenCommandBar: () => setIsCommandBarOpen(true),
      }}
    >
      <div className="flex min-h-screen bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] transition-colors duration-200">
        <Sidebar
          businesses={businesses}
          isDatabaseLive={isDatabaseLive}
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          onOpenNewTaskModal={() => openNewTaskModal()}
          onOpenCommandBar={() => setIsCommandBarOpen(true)}
        />
        <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] pb-20 lg:pb-0 transition-colors duration-200">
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
