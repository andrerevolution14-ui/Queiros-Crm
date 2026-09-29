import { Business, Task, Event, Note, Priority, TaskStatus } from "./types";
import { PRECONFIGURED_BUSINESSES } from "./constants";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  databaseLive?: boolean;
}

// Timeout resiliente (4 segundos máx) para conexões móveis ou serverless cold starts
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 4000): Promise<Response> {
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
    try {
      const res = await fetchWithTimeout("/api/businesses", { cache: "no-store" }, 3500);
      const json: ApiResponse<Business[]> = await res.json();
      if (!json.success || !json.data) {
        throw new Error(json.error || "Falha ao obter lista de negócios.");
      }
      return {
        businesses: json.data,
        isLive: Boolean(json.databaseLive),
      };
    } catch {
      // Fallback gracioso para os negócios pré-configurados
      return {
        businesses: PRECONFIGURED_BUSINESSES.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          color_code: b.color_code,
        })),
        isLive: false,
      };
    }
  },

  // Tarefas
  async getTasks(params?: { business_id?: string; status?: TaskStatus }): Promise<Task[]> {
    try {
      const query = new URLSearchParams();
      if (params?.business_id) query.set("business_id", params.business_id);
      if (params?.status) query.set("status", params.status);

      const res = await fetchWithTimeout(`/api/tasks?${query.toString()}`, { cache: "no-store" }, 3500);
      const json: ApiResponse<Task[]> = await res.json();
      if (!json.success || !json.data) {
        return [];
      }
      return json.data;
    } catch {
      return [];
    }
  },

  async createTask(data: {
    title: string;
    description?: string;
    priority: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id: string;
  }): Promise<Task> {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Task> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Não foi possível criar a tarefa.");
    }
    return json.data;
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
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Task> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Não foi possível atualizar a tarefa.");
    }
    return json.data;
  },

  async deleteTask(id: string): Promise<void> {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    const json: ApiResponse<unknown> = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Não foi possível eliminar a tarefa.");
    }
  },

  // Eventos
  async getEvents(): Promise<Event[]> {
    try {
      const res = await fetchWithTimeout("/api/events", { cache: "no-store" }, 3500);
      const json: ApiResponse<Event[]> = await res.json();
      if (!json.success || !json.data) {
        return [];
      }
      return json.data;
    } catch {
      return [];
    }
  },

  async createEvent(data: {
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type?: string;
    business_id?: string | null;
  }): Promise<Event> {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Event> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Falha ao criar evento.");
    }
    return json.data;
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
    const res = await fetch(`/api/events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Event> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Falha ao atualizar evento.");
    }
    return json.data;
  },

  async deleteEvent(id: string): Promise<void> {
    const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
    const json: ApiResponse<unknown> = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Falha ao eliminar evento.");
    }
  },

  // Notas
  async getNotes(params?: { business_id?: string | null; search?: string }): Promise<Note[]> {
    try {
      const query = new URLSearchParams();
      if (params?.business_id !== undefined) {
        query.set("business_id", params.business_id === null ? "null" : params.business_id);
      }
      if (params?.search) query.set("search", params.search);

      const res = await fetchWithTimeout(`/api/notes?${query.toString()}`, { cache: "no-store" }, 3500);
      const json: ApiResponse<Note[]> = await res.json();
      if (!json.success || !json.data) {
        return [];
      }
      return json.data;
    } catch {
      return [];
    }
  },

  async createNote(data: {
    title: string;
    content: string;
    business_id?: string | null;
  }): Promise<Note> {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Note> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Falha ao criar nota.");
    }
    return json.data;
  },

  async updateNote(
    id: string,
    data: Partial<{
      title: string;
      content: string;
      business_id: string | null;
    }>
  ): Promise<Note> {
    const res = await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json: ApiResponse<Note> = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.error || "Falha ao atualizar nota.");
    }
    return json.data;
  },

  async deleteNote(id: string): Promise<void> {
    const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    const json: ApiResponse<unknown> = await res.json();
    if (!json.success) {
      throw new Error(json.error || "Falha ao eliminar nota.");
    }
  },
};
