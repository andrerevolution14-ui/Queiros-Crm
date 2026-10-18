import { Business, Task, Event, Note, Goal, Deal, FutureDeal, Website, Priority, TaskStatus } from "./types";
import { PRECONFIGURED_BUSINESSES } from "./constants";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  databaseLive?: boolean;
}

// ─── Simple fetch wrapper ───────────────────────────────────
async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const isGet = !options.method || options.method.toUpperCase() === "GET";
  // Cache busting query param for GET requests to guarantee fresh mobile network fetches
  const separator = url.includes("?") ? "&" : "?";
  const finalUrl = isGet ? `${url}${separator}_t=${Date.now()}` : url;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!isGet && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(finalUrl, {
    cache: "no-store",
    ...options,
    headers,
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`[API ERROR] ${url} -> ${res.status}:`, text);
    throw new Error(`API ${url} → ${res.status}: ${text}`);
  }

  const json: ApiResponse<T> = await res.json();
  if (!json.success) throw new Error(json.error || "API error");
  return json.data as T;
}

export const api = {
  // ── Bootstrap (Single Fast All-in-One Call) ────────────────
  async getBootstrap(): Promise<{
    businesses: Business[];
    databaseLive: boolean;
    tasks: Task[];
    events: Event[];
    notes: Note[];
    goals: Goal[];
    deals: Deal[];
    futureDeals: FutureDeal[];
    websites: Website[];
  }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`/api/bootstrap?_t=${Date.now()}`, {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          Pragma: "no-cache",
        },
      });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`Bootstrap failed: HTTP ${res.status}`);
      }
      const data = await res.json();
      return {
        businesses:
          Array.isArray(data.businesses) && data.businesses.length > 0
            ? data.businesses
            : PRECONFIGURED_BUSINESSES.map((b) => ({
                id: b.id,
                name: b.name,
                description: b.description,
                color_code: b.color_code,
              })),
        databaseLive: Boolean(data.databaseLive),
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        events: Array.isArray(data.events) ? data.events : [],
        notes: Array.isArray(data.notes) ? data.notes : [],
        goals: Array.isArray(data.goals) ? data.goals : [],
        deals: Array.isArray(data.deals) ? data.deals : [],
        futureDeals: Array.isArray(data.futureDeals) ? data.futureDeals : [],
        websites: Array.isArray(data.websites) ? data.websites : [],
      };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  },

  // ── Negócios ───────────────────────────────────────────────
  async getBusinesses(): Promise<{ businesses: Business[]; isLive: boolean }> {
    try {
      const data = await apiFetch<Business[]>("/api/businesses");
      if (data && data.length > 0) {
        return { businesses: data, isLive: true };
      }
    } catch (e) {
      console.warn("getBusinesses fallback:", e);
    }
    return {
      businesses: PRECONFIGURED_BUSINESSES.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
      })),
      isLive: false,
    };
  },

  // ── Tarefas ────────────────────────────────────────────────
  async getTasks(params?: { business_id?: string; status?: TaskStatus }): Promise<Task[]> {
    const query = new URLSearchParams();
    if (params?.business_id) query.set("business_id", params.business_id);
    if (params?.status) query.set("status", params.status);
    try {
      return await apiFetch<Task[]>(`/api/tasks?${query.toString()}`);
    } catch (e) {
      console.error("getTasks error:", e);
      return [];
    }
  },

  async createTask(data: {
    title: string;
    description?: string;
    priority: Priority;
    status?: TaskStatus;
    due_date?: string | null;
    business_id?: string | null;
  }): Promise<Task> {
    return apiFetch<Task>("/api/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateTask(
    id: string,
    data: Partial<{
      title: string;
      description: string | null;
      priority: Priority;
      status: TaskStatus;
      due_date: string | null;
      business_id: string | null;
    }>
  ): Promise<Task> {
    return apiFetch<Task>(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteTask(id: string): Promise<void> {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
  },

  // ── Eventos ────────────────────────────────────────────────
  async getEvents(): Promise<Event[]> {
    try {
      return await apiFetch<Event[]>("/api/events");
    } catch (e) {
      console.error("getEvents error:", e);
      return [];
    }
  },

  async createEvent(data: {
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type?: string;
    recurrence?: string;
    recurrence_count?: number;
    recurrence_until?: string | null;
    business_id?: string | null;
  }): Promise<Event | Event[]> {
    return apiFetch<Event | Event[]>("/api/events", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateEvent(
    id: string,
    data: Partial<{
      title: string;
      date: string;
      start_time: string | null;
      end_time: string | null;
      type: string;
      recurrence: string | null;
      update_series?: boolean;
      business_id: string | null;
    }>
  ): Promise<Event | Event[]> {
    return apiFetch<Event | Event[]>(`/api/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteEvent(id: string, options?: { deleteSeries?: boolean }): Promise<{ deletedIds?: string[] }> {
    const url = options?.deleteSeries ? `/api/events/${id}?series=true` : `/api/events/${id}`;
    const res = await fetch(url, { method: "DELETE" });
    if (!res.ok) {
      throw new Error("Erro ao eliminar evento");
    }
    const json = await res.json();
    return json;
  },

  // ── Notas ─────────────────────────────────────────────────
  async getNotes(params?: { business_id?: string; search?: string }): Promise<Note[]> {
    const query = new URLSearchParams();
    if (params?.business_id) query.set("business_id", params.business_id);
    if (params?.search) query.set("search", params.search);
    try {
      return await apiFetch<Note[]>(`/api/notes?${query.toString()}`);
    } catch (e) {
      console.error("getNotes error:", e);
      return [];
    }
  },

  async createNote(data: {
    title: string;
    content: string;
    business_id?: string | null;
  }): Promise<Note> {
    return apiFetch<Note>("/api/notes", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateNote(
    id: string,
    data: Partial<{ title: string; content: string; business_id: string | null }>
  ): Promise<Note> {
    return apiFetch<Note>(`/api/notes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteNote(id: string): Promise<void> {
    const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro ao eliminar nota (${res.status}): ${text}`);
    }
  },

  // ── Objetivos Trimestrais ──────────────────────────────────
  async getGoals(params?: { quarter?: string; business_id?: string }): Promise<Goal[]> {
    const query = new URLSearchParams();
    if (params?.quarter) query.set("quarter", params.quarter);
    if (params?.business_id) query.set("business_id", params.business_id);
    try {
      return await apiFetch<Goal[]>(`/api/goals?${query.toString()}`);
    } catch (e) {
      console.error("getGoals error:", e);
      return [];
    }
  },

  async createGoal(data: {
    title: string;
    description?: string;
    quarter: string;
    target_value?: number | null;
    current_value?: number | null;
    unit?: string | null;
    business_id?: string | null;
  }): Promise<Goal> {
    return apiFetch<Goal>("/api/goals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateGoal(
    id: string,
    data: Partial<{
      title: string;
      description: string | null;
      quarter: string;
      completed: boolean;
      target_value: number | null;
      current_value: number | null;
      unit: string | null;
      business_id: string | null;
    }>
  ): Promise<Goal> {
    return apiFetch<Goal>(`/api/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async toggleGoal(id: string): Promise<Goal> {
    return apiFetch<Goal>(`/api/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ toggle: true }),
    });
  },

  async deleteGoal(id: string): Promise<void> {
    const res = await fetch(`/api/goals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro ao eliminar objetivo: ${text}`);
    }
  },

  // ── Lucro & Deals / Transações ──────────────────────────────
  async getDeals(params?: { business_id?: string; year?: number; month?: number }): Promise<Deal[]> {
    const query = new URLSearchParams();
    if (params?.business_id) query.set("business_id", params.business_id);
    if (params?.year) query.set("year", params.year.toString());
    if (params?.month) query.set("month", params.month.toString());
    try {
      return await apiFetch<Deal[]>(`/api/deals?${query.toString()}`);
    } catch (e) {
      console.error("getDeals error:", e);
      return [];
    }
  },

  async createDeal(data: {
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }): Promise<Deal> {
    return apiFetch<Deal>("/api/deals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateDeal(
    id: string,
    data: Partial<{
      title: string;
      description: string | null;
      amount: number;
      date: string;
      type: string;
      status: string;
      business_id: string | null;
    }>
  ): Promise<Deal> {
    return apiFetch<Deal>(`/api/deals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteDeal(id: string): Promise<void> {
    const res = await fetch(`/api/deals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro ao eliminar transação: ${text}`);
    }
  },

  // ── Lucros Vindouros / Manifestação ──────────────────────────
  async getFutureDeals(params?: { business_id?: string; year?: number; month?: number }): Promise<FutureDeal[]> {
    const query = new URLSearchParams();
    if (params?.business_id) query.set("business_id", params.business_id);
    if (params?.year) query.set("year", params.year.toString());
    if (params?.month) query.set("month", params.month.toString());
    try {
      return await apiFetch<FutureDeal[]>(`/api/future-deals?${query.toString()}`);
    } catch (e) {
      console.error("getFutureDeals error:", e);
      return [];
    }
  },

  async createFutureDeal(data: {
    title: string;
    description?: string;
    amount: number;
    date: string;
    type?: string;
    status?: string;
    business_id?: string | null;
  }): Promise<FutureDeal> {
    return apiFetch<FutureDeal>("/api/future-deals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateFutureDeal(
    id: string,
    data: Partial<{
      title: string;
      description: string | null;
      amount: number;
      date: string;
      type: string;
      status: string;
      business_id: string | null;
    }>
  ): Promise<FutureDeal> {
    return apiFetch<FutureDeal>(`/api/future-deals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteFutureDeal(id: string): Promise<void> {
    const res = await fetch(`/api/future-deals/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro ao eliminar lucro vindouro: ${text}`);
    }
  },

  // ── Websites & Plataformas ──────────────────────────────────
  async getWebsites(params?: { business_id?: string; status?: string }): Promise<Website[]> {
    const query = new URLSearchParams();
    if (params?.business_id) query.set("business_id", params.business_id);
    if (params?.status) query.set("status", params.status);
    try {
      return await apiFetch<Website[]>(`/api/websites?${query.toString()}`);
    } catch (e) {
      console.error("getWebsites error:", e);
      return [];
    }
  },

  async createWebsite(data: {
    name: string;
    url: string;
    status?: string;
    category?: string | null;
    notes?: string | null;
    business_id?: string | null;
  }): Promise<Website> {
    return apiFetch<Website>("/api/websites", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateWebsite(
    id: string,
    data: Partial<{
      name: string;
      url: string;
      status: string;
      category: string | null;
      notes: string | null;
      business_id: string | null;
    }>
  ): Promise<Website> {
    return apiFetch<Website>(`/api/websites/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async deleteWebsite(id: string): Promise<void> {
    const res = await fetch(`/api/websites/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Erro ao eliminar website: ${text}`);
    }
  },

  async reorderWebsites(orderedIds: string[]): Promise<boolean> {
    try {
      const res = await apiFetch<{ success: boolean }>("/api/websites/reorder", {
        method: "POST",
        body: JSON.stringify({ orderedIds }),
      });
      return Boolean(res);
    } catch (e) {
      console.error("reorderWebsites error:", e);
      return false;
    }
  },
};

