"use client";

import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { TaskModal } from "../tasks/task-modal";
import { EventModal } from "../events/event-modal";
import { CommandBar } from "../search/command-bar";
import { Business, Task, Priority, TaskStatus, Event, Note } from "@/lib/types";
import { api } from "@/lib/api-client";
import { PRECONFIGURED_BUSINESSES } from "@/lib/constants";

interface CRMContextType {
  businesses: Business[];
  isDatabaseLive: boolean;
  tasks: Task[];
  events: Event[];
  notes: Note[];
  refreshData: () => Promise<void>;
  toggleTask: (task: Task) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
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

const INITIAL_BUSINESSES_FALLBACK: Business[] = PRECONFIGURED_BUSINESSES.map((b) => ({
  id: b.id,
  name: b.name,
  description: b.description,
  color_code: b.color_code,
}));

export function CRMShell({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>(INITIAL_BUSINESSES_FALLBACK);
  const [isDatabaseLive, setIsDatabaseLive] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCommandBarOpen, setIsCommandBarOpen] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [eventToEdit, setEventToEdit] = useState<Event | null>(null);
  const [modalDefaultBizId, setModalDefaultBizId] = useState<string | undefined>();
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>();

  const loadData = useCallback(async () => {
    try {
      const [bData, tData, eData, nData] = await Promise.all([
        api.getBusinesses(),
        api.getTasks(),
        api.getEvents(),
        api.getNotes(),
      ]);
      if (bData.businesses && bData.businesses.length > 0) {
        setBusinesses(bData.businesses);
      }
      setIsDatabaseLive(bData.isLive);
      if (Array.isArray(tData)) setTasks(tData);
      if (Array.isArray(eData)) setEvents(eData);
      if (Array.isArray(nData)) setNotes(nData);
    } catch (e) {
      console.error("Erro ao carregar dados no CRMShell:", e);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleDataChanged = () => {
      // Re-sincroniza o estado global sem piscar
      api.getTasks().then(setTasks).catch(() => {});
      api.getEvents().then(setEvents).catch(() => {});
      api.getNotes().then(setNotes).catch(() => {});
    };
    window.addEventListener("crm:data-changed", handleDataChanged);
    return () => window.removeEventListener("crm:data-changed", handleDataChanged);
  }, [loadData]);

  // Global Cmd+K / Ctrl+K keyboard shortcut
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
    const dateStr = typeof event.date === "string" ? event.date : event.date ? new Date(event.date).toISOString() : undefined;
    setModalDefaultDate(dateStr);
    setIsEventModalOpen(true);
  };

  const handleSaveTask = async (data: {
    id?: string;
    title: string;
    description?: string;
    priority: Priority;
    status: TaskStatus;
    due_date?: string | null;
    business_id: string;
  }) => {
    if (data.id) {
      // Otimista
      setTasks((prev) =>
        prev.map((t) => (t.id === data.id ? { ...t, ...data, updated_at: new Date().toISOString() } : t))
      );
      const updated = await api.updateTask(data.id, data);
      setTasks((prev) => prev.map((t) => (t.id === data.id ? updated : t)));
    } else {
      const created = await api.createTask(data);
      setTasks((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
    }
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
  };

  const toggleTask = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === "DONE" ? "TODO" : "DONE";
    // Atualização otimista imediata 0ms
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    await api.updateTask(task.id, { status: nextStatus });
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
  };

  const deleteTask = async (taskId: string) => {
    // Atualização otimista imediata 0ms
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await api.deleteTask(taskId);
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
  };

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
      const updated = await api.updateEvent(data.id, data);
      setEvents((prev) => prev.map((e) => (e.id === data.id ? updated : e)));
    } else {
      const created = await api.createEvent(data);
      setEvents((prev) => [...prev.filter((e) => e.id !== created.id), created]);
    }
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
  };

  const handleDeleteEvent = async (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await api.deleteEvent(id);
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
  };

  return (
    <CRMContext.Provider
      value={{
        businesses,
        isDatabaseLive,
        tasks,
        events,
        notes,
        refreshData: loadData,
        toggleTask,
        deleteTask,
        openNewTaskModal,
        openEditTaskModal,
        openNewEventModal,
        openEditEventModal,
        openMobileMenu: () => setIsOpenMobile(true),
        onOpenCommandBar: () => setIsCommandBarOpen(true),
      }}
    >
      <div className="flex min-h-screen bg-[#f8fafc]">
        <Sidebar
          businesses={businesses}
          isDatabaseLive={isDatabaseLive}
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          onOpenNewTaskModal={() => openNewTaskModal()}
          onOpenCommandBar={() => setIsCommandBarOpen(true)}
        />
        <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc]">
          {children}
        </div>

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
