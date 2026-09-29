"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { Sidebar } from "./sidebar";
import { TaskModal } from "../tasks/task-modal";
import { EventModal } from "../events/event-modal";
import { CommandBar } from "../search/command-bar";
import { Business, Task, Priority, TaskStatus, Event } from "@/lib/types";
import { api } from "@/lib/api-client";

import { PRECONFIGURED_BUSINESSES } from "@/lib/constants";

interface CRMContextType {
  businesses: Business[];
  isDatabaseLive: boolean;
  refreshData: () => Promise<void>;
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
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isCommandBarOpen, setIsCommandBarOpen] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [eventToEdit, setEventToEdit] = useState<Event | null>(null);
  const [modalDefaultBizId, setModalDefaultBizId] = useState<string | undefined>();
  const [modalDefaultDate, setModalDefaultDate] = useState<string | undefined>();

  const loadData = async () => {
    try {
      const data = await api.getBusinesses();
      if (data.businesses && data.businesses.length > 0) {
        setBusinesses(data.businesses);
      }
      setIsDatabaseLive(data.isLive);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
    if (data.id) await api.updateTask(data.id, data);
    else await api.createTask(data);
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
    await loadData();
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
    if (data.id) await api.updateEvent(data.id, data);
    else await api.createEvent(data);
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
    await loadData();
  };

  const handleDeleteEvent = async (id: string) => {
    await api.deleteEvent(id);
    window.dispatchEvent(new CustomEvent("crm:data-changed"));
    await loadData();
  };

  return (
    <CRMContext.Provider
      value={{
        businesses,
        isDatabaseLive,
        refreshData: loadData,
        openNewTaskModal,
        openEditTaskModal,
        openNewEventModal,
        openEditEventModal,
        openMobileMenu: () => setIsOpenMobile(true),
        onOpenCommandBar: () => setIsCommandBarOpen(true),
      }}
    >
      <div className="flex min-h-screen bg-[#f7f5f0]">
        <Sidebar
          businesses={businesses}
          isDatabaseLive={isDatabaseLive}
          isOpenMobile={isOpenMobile}
          onCloseMobile={() => setIsOpenMobile(false)}
          onOpenNewTaskModal={() => openNewTaskModal()}
          onOpenCommandBar={() => setIsCommandBarOpen(true)}
        />
        <div className="flex-1 flex flex-col min-w-0 bg-[#f7f5f0]">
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
