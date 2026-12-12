import { Business, Task, Event, Note, Goal, Deal, FutureDeal, Website, Priority, TaskStatus, CrmDocument, DocumentStorageStatus, StudyItem, WaitingItem, Sheet, Situation } from "./types";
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
    studies: StudyItem[];
    waiting: WaitingItem[];
    sheets: Sheet[];
    situations: Situation[];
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
        studies: Array.isArray(data.studies) ? data.studies : [],
        waiting: Array.isArray(data.waiting) ? data.waiting : [],
        sheets: Array.isArray(data.sheets) ? data.sheets : [],
        situations: Array.isArray(data.situations) ? data.situations : [],
      };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  },

  // ── Situações ──────────────────────────────────────────────
  async createSituation(data: Partial<Situation>): Promise<Situation> {
    return apiFetch<Situation>("/api/situations", { method: "POST", body: JSON.stringify(data) });
  },
  async updateSituation(id: string, data: Partial<Situation>): Promise<Situation> {
    return apiFetch<Situation>(`/api/situations/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  },
  async deleteSituation(id: string): Promise<void> {
    await fetch(`/api/situations/${id}`, { method: "DELETE" });
  },

  // ── Folhas ─────────────────────────────────────────────────
  async createSheet(data: Partial<Sheet>): Promise<Sheet> {
    return apiFetch<Sheet>("/api/sheets", { method: "POST", body: JSON.stringify(data) });
  },
  async updateSheet(id: string, data: Partial<Sheet>): Promise<Sheet> {
    return apiFetch<Sheet>(`/api/sheets/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  },
  async deleteSheet(id: string): Promise<void> {
    await fetch(`/api/sheets/${id}`, { method: "DELETE" });
  },

  // ── À espera de ────────────────────────────────────────────
  async createWaiting(data: Partial<WaitingItem> & { title: string }): Promise<WaitingItem> {
    return apiFetch<WaitingItem>("/api/waiting", { method: "POST", body: JSON.stringify(data) });
  },
  async updateWaiting(id: string, data: Partial<WaitingItem>): Promise<WaitingItem> {
    return apiFetch<WaitingItem>(`/api/waiting/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  },
  async deleteWaiting(id: string): Promise<void> {
    await fetch(`/api/waiting/${id}`, { method: "DELETE" });
  },

  // ── A Estudar ──────────────────────────────────────────────
  async createStudy(data: Partial<StudyItem> & { title: string }): Promise<StudyItem> {
    return apiFetch<StudyItem>("/api/studies", { method: "POST", body: JSON.stringify(data) });
  },
  async updateStudy(id: string, data: Partial<StudyItem>): Promise<StudyItem> {
    return apiFetch<StudyItem>(`/api/studies/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  },
  async deleteStudy(id: string): Promise<void> {
    await fetch(`/api/studies/${id}`, { method: "DELETE" });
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
    parent_id?: string | null;
    waiting_for?: string | null;
    waiting_since?: string | null;
    situation_id?: string | null;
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
      waiting_for: string | null;
      waiting_since: string | null;
      situation_id: string | null;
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

  // ── Documentos ──────────────────────────────────────────────
  async getDocuments(trash = false): Promise<{ documents: CrmDocument[]; storage: DocumentStorageStatus }> {
    return docFetch(`/api/documents?trash=${trash ? 1 : 0}&_t=${Date.now()}`);
  },

  /** Upload com progresso (0–100). Usa XHR porque o fetch não expõe progresso de envio. */
  uploadDocument(
    data: { file: File; title: string; business_id?: string | null },
    onProgress?: (percent: number) => void
  ): Promise<CrmDocument> {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append("file", data.file);
      form.append("title", data.title);
      if (data.business_id) form.append("business_id", data.business_id);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/documents");
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText) as ApiResponse<CrmDocument>;
          if (xhr.status >= 200 && xhr.status < 300 && json.success && json.data) resolve(json.data);
          else reject(new Error(json.error || `Erro ${xhr.status} ao enviar o documento.`));
        } catch {
          reject(new Error(`Erro ${xhr.status} ao enviar o documento.`));
        }
      };
      xhr.onerror = () => reject(new Error("Falha de rede ao enviar o documento."));
      xhr.send(form);
    });
  },

  async updateDocument(id: string, data: { title?: string; business_id?: string | null }): Promise<CrmDocument> {
    return docFetch(`/api/documents/${id}`, { method: "PATCH", body: JSON.stringify(data) });
  },

  async restoreDocument(id: string): Promise<CrmDocument> {
    return docFetch(`/api/documents/${id}`, { method: "PATCH", body: JSON.stringify({ action: "restore" }) });
  },

  async trashDocument(id: string): Promise<void> {
    await docFetch(`/api/documents/${id}`, { method: "DELETE" });
  },

  async deleteDocumentPermanently(id: string): Promise<void> {
    await docFetch(`/api/documents/${id}?permanent=1`, { method: "DELETE" });
  },

  async syncDocuments(): Promise<{ synced: number; failed: number; storage: DocumentStorageStatus }> {
    return docFetch(`/api/documents/sync`, { method: "POST" });
  },
};

/** Fetch para a aba de Documentos: devolve mensagens de erro limpas (PT) vindas da API. */
async function docFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    ...options,
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
  });
  let json: ApiResponse<T> | null = null;
  try {
    json = await res.json();
  } catch {
    // resposta sem JSON
  }
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || `Erro ${res.status}`);
  }
  return json.data as T;
}

