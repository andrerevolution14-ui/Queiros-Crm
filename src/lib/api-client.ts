import { Business, Task, Event, Note, Priority, TaskStatus } from "./types";
import { PRECONFIGURED_BUSINESSES } from "./constants";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  databaseLive?: boolean;
}

// ═══ CLIENT-SIDE CACHE & HYDRATION (0ms Latency on Page Navigation) ═══
let clientTasks: Task[] | null = null;
let clientEvents: Event[] | null = null;
let clientNotes: Note[] | null = null;
let clientBusinesses: { businesses: Business[]; isLive: boolean } | null = null;

function getStored<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStored<T>(key: string, data: T) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  // Negócios
  async getBusinesses(): Promise<{ businesses: Business[]; isLive: boolean }> {
    if (clientBusinesses) return clientBusinesses;
    const stored = getStored<{ businesses: Business[]; isLive: boolean }>("crm_biz_cache");
    if (stored) clientBusinesses = stored;

    try {
      const res = await fetchWithTimeout("/api/businesses", { cache: "no-store" }, 4000);
      const json: ApiResponse<Business[]> = await res.json();
      if (json.success && json.data && json.data.length > 0) {
        clientBusinesses = {
          businesses: json.data,
          isLive: Boolean(json.databaseLive),
        };
        setStored("crm_biz_cache", clientBusinesses);
        return clientBusinesses;
      }
    } catch {}

    if (clientBusinesses) return clientBusinesses;

    const fallback = {
      businesses: PRECONFIGURED_BUSINESSES.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
      })),
      isLive: false,
    };
    clientBusinesses = fallback;
    return fallback;
  },

  // Tarefas (Com Cache SWR instantâneo para 0ms de espera ao trocar de página)
  async getTasks(params?: { business_id?: string; status?: TaskStatus }): Promise<Task[]> {
    // 1. Tenta memória imediata
    if (!clientTasks) {
      clientTasks = getStored<Task[]>("crm_tasks_cache") || [];
    }

    // 2. Se temos tarefas em cache, podemos responder de imediato e revalidar em background
    const hasCache = clientTasks && clientTasks.length > 0;
    const filterCached = (list: Task[]) => {
      let filtered = [...list];
      if (params?.business_id) filtered = filtered.filter((t) => t.business_id === params.business_id);
      if (params?.status) filtered = filtered.filter((t) => t.status === params.status);
      return filtered;
    };

    const revalidate = async () => {
      try {
        const query = new URLSearchParams();
        if (params?.business_id) query.set("business_id", params.business_id);
        if (params?.status) query.set("status", params.status);

        const res = await fetchWithTimeout(`/api/tasks?${query.toString()}`, { cache: "no-store" }, 4500);
        const json: ApiResponse<Task[]> = await res.json();
        if (json.success && Array.isArray(json.data)) {
          if (!params?.business_id && !params?.status) {
            clientTasks = json.data;
            setStored("crm_tasks_cache", clientTasks);
          } else {
            // Merge into clientTasks
            const incomingIds = new Set(json.data.map((t) => t.id));
            const retained = (clientTasks || []).filter((t) => !incomingIds.has(t.id));
            clientTasks = [...json.data, ...retained];
            setStored("crm_tasks_cache", clientTasks);
          }
          return json.data;
        }
      } catch (err) {
        console.warn("Revalidação de tarefas em background:", (err as Error).message);
      }
      return null;
    };

    if (hasCache) {
      // Background revalidation
      revalidate();
      return filterCached(clientTasks!);
    }

    // Se ainda não temos cache, aguarda a primeira carga
    const fresh = await revalidate();
    if (fresh) return fresh;

    return filterCached(clientTasks || []);
  },

  async createTask(data: {
    title: string;
    description?: string;
    priority: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id: string;
  }): Promise<Task> {
    const tempId = `task-${Date.now()}`;
    const optimisticTask: Task = {
      id: tempId,
      title: data.title.trim(),
      description: data.description?.trim() || undefined,
      priority: data.priority,
      status: data.status || "TODO",
      due_date: data.due_date || null,
      business_id: data.business_id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Atualização otimista imediata (0ms)
    clientTasks = [optimisticTask, ...(clientTasks || [])];
    setStored("crm_tasks_cache", clientTasks);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Task> = await res.json();
      if (json.success && json.data) {
        // Substitui a tarefa otimista pela oficial do PostgreSQL
        const serverTask = json.data;
        clientTasks = (clientTasks || []).map((t) => (t.id === tempId ? serverTask : t));
        setStored("crm_tasks_cache", clientTasks);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("crm:data-changed"));
        }
        return serverTask;
      }
    } catch (e) {
      console.error("Erro na rede ao criar tarefa, mantendo local:", e);
    }

    return optimisticTask;
  },

  async updateTask(
    id: string,
    data: Partial<{
      title: string;
      description: string | null;
      priority: Priority;
      status: TaskStatus;
      due_date: string | null;
      business_id: string;
    }>
  ): Promise<Task> {
    // Atualização otimista imediata (0ms)
    if (clientTasks) {
      clientTasks = clientTasks.map((t) => (t.id === id ? { ...t, ...data, updated_at: new Date().toISOString() } : t));
      setStored("crm_tasks_cache", clientTasks);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Task> = await res.json();
      if (json.success && json.data) {
        const serverTask = json.data;
        if (clientTasks) {
          clientTasks = clientTasks.map((t) => (t.id === id ? serverTask : t));
          setStored("crm_tasks_cache", clientTasks);
        }
        return serverTask;
      }
    } catch (e) {
      console.error("Erro ao atualizar tarefa no servidor:", e);
    }

    const current = (clientTasks || []).find((t) => t.id === id);
    return current || ({} as Task);
  },

  async deleteTask(id: string): Promise<void> {
    // Remoção otimista imediata (0ms)
    if (clientTasks) {
      clientTasks = clientTasks.filter((t) => t.id !== id);
      setStored("crm_tasks_cache", clientTasks);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    } catch (e) {
      console.error("Erro ao eliminar tarefa no servidor:", e);
    }
  },

  // Eventos (Com Cache SWR instantâneo)
  async getEvents(): Promise<Event[]> {
    if (!clientEvents) {
      clientEvents = getStored<Event[]>("crm_events_cache") || [];
    }

    const hasCache = clientEvents && clientEvents.length > 0;

    const revalidate = async () => {
      try {
        const res = await fetchWithTimeout("/api/events", { cache: "no-store" }, 4500);
        const json: ApiResponse<Event[]> = await res.json();
        if (json.success && Array.isArray(json.data)) {
          clientEvents = json.data;
          setStored("crm_events_cache", clientEvents);
          return json.data;
        }
      } catch {}
      return null;
    };

    if (hasCache) {
      revalidate();
      return clientEvents!;
    }

    const fresh = await revalidate();
    return fresh || clientEvents || [];
  },

  async createEvent(data: {
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type?: string;
    business_id?: string | null;
  }): Promise<Event> {
    const tempId = `evt-${Date.now()}`;
    const optimisticEvent: Event = {
      id: tempId,
      title: data.title.trim(),
      date: data.date,
      start_time: data.start_time,
      end_time: data.end_time,
      type: data.type || "MEETING",
      business_id: data.business_id || null,
      created_at: new Date().toISOString(),
    };

    clientEvents = [...(clientEvents || []), optimisticEvent];
    setStored("crm_events_cache", clientEvents);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    }

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Event> = await res.json();
      if (json.success && json.data) {
        clientEvents = (clientEvents || []).map((e) => (e.id === tempId ? json.data! : e));
        setStored("crm_events_cache", clientEvents);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("crm:data-changed"));
        }
        return json.data;
      }
    } catch {}

    return optimisticEvent;
  },

  async updateEvent(
    id: string,
    data: Partial<{
      title: string;
      date: string;
      start_time: string | null;
      end_time: string | null;
      type: string;
      business_id: string | null;
    }>
  ): Promise<Event> {
    if (clientEvents) {
      clientEvents = clientEvents.map((e) => (e.id === id ? { ...e, ...data } : e));
      setStored("crm_events_cache", clientEvents);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      const res = await fetch(`/api/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Event> = await res.json();
      if (json.success && json.data) {
        if (clientEvents) {
          clientEvents = clientEvents.map((e) => (e.id === id ? json.data! : e));
          setStored("crm_events_cache", clientEvents);
        }
        return json.data;
      }
    } catch {}

    const cur = (clientEvents || []).find((e) => e.id === id);
    return cur || ({} as Event);
  },

  async deleteEvent(id: string): Promise<void> {
    if (clientEvents) {
      clientEvents = clientEvents.filter((e) => e.id !== id);
      setStored("crm_events_cache", clientEvents);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      await fetch(`/api/events/${id}`, { method: "DELETE" });
    } catch {}
  },

  // Notas (Com Cache SWR instantâneo)
  async getNotes(params?: { business_id?: string; search?: string }): Promise<Note[]> {
    if (!clientNotes) {
      clientNotes = getStored<Note[]>("crm_notes_cache") || [];
    }

    const hasCache = clientNotes && clientNotes.length > 0;
    const filterNotes = (list: Note[]) => {
      let filtered = [...list];
      if (params?.business_id) filtered = filtered.filter((n) => n.business_id === params.business_id);
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
      }
      return filtered;
    };

    const revalidate = async () => {
      try {
        const query = new URLSearchParams();
        if (params?.business_id) query.set("business_id", params.business_id);
        if (params?.search) query.set("search", params.search);

        const res = await fetchWithTimeout(`/api/notes?${query.toString()}`, { cache: "no-store" }, 4500);
        const json: ApiResponse<Note[]> = await res.json();
        if (json.success && Array.isArray(json.data)) {
          if (!params?.business_id && !params?.search) {
            clientNotes = json.data;
            setStored("crm_notes_cache", clientNotes);
          }
          return json.data;
        }
      } catch {}
      return null;
    };

    if (hasCache) {
      revalidate();
      return filterNotes(clientNotes!);
    }

    const fresh = await revalidate();
    return fresh ? filterNotes(fresh) : filterNotes(clientNotes || []);
  },

  async createNote(data: { title: string; content: string; business_id?: string | null }): Promise<Note> {
    const tempId = `note-${Date.now()}`;
    const optimisticNote: Note = {
      id: tempId,
      title: data.title.trim(),
      content: data.content,
      business_id: data.business_id || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    clientNotes = [optimisticNote, ...(clientNotes || [])];
    setStored("crm_notes_cache", clientNotes);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
    }

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Note> = await res.json();
      if (json.success && json.data) {
        clientNotes = (clientNotes || []).map((n) => (n.id === tempId ? json.data! : n));
        setStored("crm_notes_cache", clientNotes);
        return json.data;
      }
    } catch {}

    return optimisticNote;
  },

  async updateNote(id: string, data: Partial<{ title: string; content: string; business_id: string | null }>): Promise<Note> {
    if (clientNotes) {
      clientNotes = clientNotes.map((n) => (n.id === id ? { ...n, ...data, updated_at: new Date().toISOString() } : n));
      setStored("crm_notes_cache", clientNotes);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json: ApiResponse<Note> = await res.json();
      if (json.success && json.data) {
        if (clientNotes) {
          clientNotes = clientNotes.map((n) => (n.id === id ? json.data! : n));
          setStored("crm_notes_cache", clientNotes);
        }
        return json.data;
      }
    } catch {}

    const cur = (clientNotes || []).find((n) => n.id === id);
    return cur || ({} as Note);
  },

  async deleteNote(id: string): Promise<void> {
    if (clientNotes) {
      clientNotes = clientNotes.filter((n) => n.id !== id);
      setStored("crm_notes_cache", clientNotes);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("crm:data-changed"));
      }
    }

    try {
      await fetch(`/api/notes/${id}`, { method: "DELETE" });
    } catch {}
  },
};
