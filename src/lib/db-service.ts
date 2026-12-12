import { prisma, withRetry } from "./prisma";
import type { Prisma } from "@prisma/client";
import { emptySheet, type SheetData } from "./sheet-engine";
import { ensureSchema } from "./schema-guard";
import { PRECONFIGURED_BUSINESSES, HIDDEN_BUSINESS_IDS, displayColor } from "./constants";
import { Business, Task, Event, Note, Goal, Deal, FutureDeal, Website, TaskStatus, Priority, StudyItem, WaitingItem, Sheet, Situation, SituationChecklistItem, SituationLogEntry } from "./types";
import { sortTasksByPriorityAndDueDate } from "./task-utils";
import { stripHtml } from "./note-utils";
import { generateRecurrenceDates } from "./event-utils";

// ─── Mappers ──────────────────────────────────────────────────
function mapTask(t: any): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description ?? null,
    priority: t.priority as Priority,
    status: t.status as TaskStatus,
    due_date: t.due_date ? t.due_date.toISOString() : null,
    business_id: t.business_id ?? null,
    parent_id: t.parent_id ?? null,
    waiting_for: t.waiting_for ?? null,
    waiting_since: t.waiting_since ? t.waiting_since.toISOString() : null,
    situation_id: t.situation_id ?? null,
    business: t.business
      ? { id: t.business.id, name: t.business.name, color_code: displayColor(t.business.id, t.business.color_code), description: t.business.description }
      : null,
    created_at: t.created_at.toISOString(),
    updated_at: t.updated_at.toISOString(),
  };
}

function mapEvent(e: any): Event {
  return {
    id: e.id,
    title: e.title,
    date: e.date.toISOString(),
    start_time: e.start_time ?? null,
    end_time: e.end_time ?? null,
    type: e.type,
    recurrence: e.recurrence ?? "NONE",
    recurrence_id: e.recurrence_id ?? null,
    business_id: e.business_id ?? null,
    business: e.business
      ? { id: e.business.id, name: e.business.name, color_code: displayColor(e.business.id, e.business.color_code) }
      : null,
    created_at: e.created_at.toISOString(),
  };
}

function mapNote(n: any): Note {
  return {
    id: n.id,
    title: n.title,
    content: n.content,
    business_id: n.business_id ?? null,
    business: n.business
      ? { id: n.business.id, name: n.business.name, color_code: displayColor(n.business.id, n.business.color_code) }
      : null,
    searchable_index: n.searchable_index,
    created_at: n.created_at.toISOString(),
    updated_at: n.updated_at.toISOString(),
  };
}

function mapGoal(g: any): Goal {
  return {
    id: g.id,
    title: g.title,
    description: g.description ?? null,
    quarter: g.quarter,
    year: g.year,
    quarter_number: g.quarter_number,
    completed: g.completed,
    completed_at: g.completed_at ? g.completed_at.toISOString() : null,
    target_value: g.target_value !== null ? Number(g.target_value) : null,
    current_value: g.current_value !== null ? Number(g.current_value) : null,
    unit: g.unit ?? null,
    business_id: g.business_id ?? null,
    business: g.business
      ? { id: g.business.id, name: g.business.name, color_code: displayColor(g.business.id, g.business.color_code) }
      : null,
    created_at: g.created_at.toISOString(),
    updated_at: g.updated_at.toISOString(),
  };
}

function mapDeal(d: any): Deal {
  return {
    id: d.id,
    title: d.title,
    description: d.description ?? null,
    amount: Number(d.amount),
    date: d.date.toISOString(),
    type: d.type,
    status: d.status,
    business_id: d.business_id ?? null,
    business: d.business
      ? { id: d.business.id, name: d.business.name, color_code: displayColor(d.business.id, d.business.color_code) }
      : null,
    created_at: d.created_at.toISOString(),
    updated_at: d.updated_at.toISOString(),
  };
}

function mapFutureDeal(d: any): FutureDeal {
  return {
    id: d.id,
    title: d.title,
    description: d.description ?? null,
    amount: Number(d.amount),
    date: d.date.toISOString(),
    type: d.type,
    status: d.status,
    business_id: d.business_id ?? null,
    business: d.business
      ? { id: d.business.id, name: d.business.name, color_code: displayColor(d.business.id, d.business.color_code) }
      : null,
    created_at: d.created_at.toISOString(),
    updated_at: d.updated_at.toISOString(),
  };
}

function mapWebsite(w: any): Website {
  return {
    id: w.id,
    name: w.name,
    url: w.url,
    status: w.status,
    category: w.category ?? "WEBSITE",
    notes: w.notes ?? null,
    order: typeof w.order === "number" ? w.order : 0,
    business_id: w.business_id ?? null,
    business: w.business
      ? { id: w.business.id, name: w.business.name, color_code: displayColor(w.business.id, w.business.color_code) }
      : null,
    created_at: w.created_at.toISOString(),
    updated_at: w.updated_at.toISOString(),
  };
}

// ─── DB connection check ──────────────────────────────────────
export async function checkDatabaseConnection(): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("ep-sample-crm-pooler")) return false;
  try {
    await withRetry(() => prisma.$queryRawUnsafe("SELECT 1 as connected"), 2, 300);
    return true;
  } catch {
    return false;
  }
}

// ─── BUSINESSES ──────────────────────────────────────────────
export async function getBusinesses(): Promise<Business[]> {
  try {
    await withRetry(() => ensureSchema(prisma));
    let rows = await withRetry(() =>
      prisma.business.findMany({
        include: { _count: { select: { tasks: { where: { parent_id: null } }, events: true, notes: true } } },
        orderBy: { created_at: "asc" },
      })
    );

    // If any preconfigured business is missing or needs updating, ensure it
    const existingIds = new Set(rows.map((r) => r.id));
    const missing = PRECONFIGURED_BUSINESSES.filter((b) => !existingIds.has(b.id));

    if (missing.length > 0) {
      for (const b of missing) {
        await prisma.business.upsert({
          where: { id: b.id },
          update: { name: b.name, description: b.description, color_code: b.color_code },
          create: { id: b.id, name: b.name, description: b.description, color_code: b.color_code },
        });
      }
      // Re-fetch after upsert
      rows = await withRetry(() =>
        prisma.business.findMany({
          include: { _count: { select: { tasks: { where: { parent_id: null } }, events: true, notes: true } } },
          orderBy: { created_at: "asc" },
        })
      );
    }

    // Ensure preconfigured businesses stay in sync with constants if names change
    for (const b of PRECONFIGURED_BUSINESSES) {
      const match = rows.find((r) => r.id === b.id);
      if (match && (match.name !== b.name || match.description !== b.description)) {
        await withRetry(() =>
          prisma.business.update({
            where: { id: b.id },
            data: { name: b.name, description: b.description },
          })
        ).catch(() => null);
        match.name = b.name;
        match.description = b.description;
      }
    }

    if (rows.length > 0) {
      return rows.filter((b) => !HIDDEN_BUSINESS_IDS.includes(b.id)).map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: displayColor(b.id, b.color_code),
        created_at: b.created_at.toISOString(),
        _count: b._count,
      }));
    }
  } catch (e) {
    console.error("getBusinesses error:", e);
  }
  return PRECONFIGURED_BUSINESSES.map((b) => ({
    id: b.id, name: b.name, description: b.description, color_code: displayColor(b.id, b.color_code),
  }));
}

// ─── TASKS ───────────────────────────────────────────────────
export async function getTasks(options?: {
  business_id?: string;
  status?: TaskStatus;
}): Promise<Task[]> {
  const where: {
    business_id?: string;
    status?: TaskStatus;
    OR?: ({ business_id: null } | { business_id: { notIn: string[] } })[];
  } = {
    // tarefas de negócios retirados ficam guardadas, mas não aparecem
    OR: [{ business_id: null }, { business_id: { notIn: HIDDEN_BUSINESS_IDS } }],
  };
  if (options?.business_id) where.business_id = options.business_id;
  if (options?.status) where.status = options.status;

  await withRetry(() => ensureSchema(prisma));
  const tasks = await withRetry(() =>
    prisma.task.findMany({
      where,
      include: { business: true },
      orderBy: { created_at: "desc" },
    })
  );
  return sortTasksByPriorityAndDueDate(tasks.map(mapTask));
}

export async function createTask(data: {
  title: string;
  description?: string | null;
  priority: Priority;
  status?: TaskStatus;
  due_date?: string | null;
  business_id?: string | null;
  parent_id?: string | null;
  waiting_for?: string | null;
  waiting_since?: string | null;
  situation_id?: string | null;
}): Promise<Task> {
  await withRetry(() => ensureSchema(prisma));
  let businessId = data.business_id ?? null;
  if (data.parent_id) {
    // Um passo herda sempre o negócio da tarefa-mãe
    const parent = await withRetry(() =>
      prisma.task.findUnique({ where: { id: data.parent_id! }, select: { business_id: true } })
    );
    if (!parent) throw new Error("Tarefa-mãe não encontrada.");
    businessId = parent.business_id ?? null;
  }
  const created = await withRetry(() =>
    prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        status: data.status ?? "TODO",
        due_date: data.due_date ? new Date(data.due_date) : null,
        business_id: businessId,
        parent_id: data.parent_id ?? null,
        waiting_for: data.waiting_for?.trim() || null,
        waiting_since: data.waiting_since ? new Date(data.waiting_since) : null,
        situation_id: data.situation_id || null,
      },
      include: { business: true },
    })
  );
  return mapTask(created);
}

export async function updateTask(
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
): Promise<Task | null> {
  const ALLOWED = ["title", "description", "priority", "status", "due_date", "business_id", "waiting_for", "waiting_since", "situation_id"] as const;
  const payload: Record<string, unknown> = {};
  for (const k of ALLOWED) {
    if ((data as Record<string, unknown>)[k] !== undefined) payload[k] = (data as Record<string, unknown>)[k];
  }
  if (data.due_date !== undefined) {
    payload.due_date = data.due_date ? new Date(data.due_date) : null;
  }
  if (data.waiting_since !== undefined) {
    payload.waiting_since = data.waiting_since ? new Date(data.waiting_since) : null;
  }
  if (data.waiting_for !== undefined) {
    payload.waiting_for = typeof data.waiting_for === "string" && data.waiting_for.trim() ? data.waiting_for.trim() : null;
  }
  try {
    await withRetry(() => ensureSchema(prisma));
    const updated = await withRetry(() =>
      prisma.task.update({ where: { id }, data: payload, include: { business: true } })
    );
    // Mudar o negócio de uma tarefa leva os seus passos consigo
    if (payload.business_id !== undefined) {
      const ids = await collectDescendantIds(id);
      if (ids.length > 0) {
        await withRetry(() =>
          prisma.task.updateMany({ where: { id: { in: ids } }, data: { business_id: payload.business_id as string | null } })
        );
      }
    }
    return mapTask(updated);
  } catch {
    return null;
  }
}

/** IDs de todos os passos (e sub-passos) de uma tarefa. */
async function collectDescendantIds(rootId: string): Promise<string[]> {
  const result: string[] = [];
  let frontier = [rootId];
  while (frontier.length > 0) {
    const children = await withRetry(() =>
      prisma.task.findMany({ where: { parent_id: { in: frontier } }, select: { id: true } })
    );
    frontier = children.map((c) => c.id).filter((cid) => !result.includes(cid) && cid !== rootId);
    result.push(...frontier);
  }
  return result;
}

export async function deleteTask(id: string): Promise<boolean> {
  try {
    await withRetry(() => ensureSchema(prisma));
    const descendants = await collectDescendantIds(id);
    if (descendants.length > 0) {
      await withRetry(() => prisma.task.deleteMany({ where: { id: { in: descendants } } }));
    }
    await withRetry(() => prisma.task.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── EVENTS ──────────────────────────────────────────────────
export async function getEvents(): Promise<Event[]> {
  try {
    const events = await withRetry(() =>
      prisma.event.findMany({ include: { business: true }, orderBy: { date: "asc" } })
    );
    return events.map(mapEvent);
  } catch (e) {
    console.error("getEvents error:", e);
    return [];
  }
}

export async function createEvent(data: {
  title: string;
  date: string;
  start_time?: string | null;
  end_time?: string | null;
  type?: string;
  recurrence?: string | null;
  recurrence_count?: number;
  recurrence_until?: string | null;
  business_id?: string | null;
}): Promise<Event | Event[]> {
  const isRecurrent = data.recurrence && data.recurrence !== "NONE";

  if (!isRecurrent) {
    const created = await withRetry(() =>
      prisma.event.create({
        data: {
          title: data.title,
          date: new Date(data.date),
          start_time: data.start_time ?? null,
          end_time: data.end_time ?? null,
          type: data.type ?? "MEETING",
          recurrence: "NONE",
          recurrence_id: null,
          business_id: data.business_id ?? null,
        },
        include: { business: true },
      })
    );
    return mapEvent(created);
  }

  // Gera todas as datas da recorrência (ex: todas as semanas durante 12 semanas ou até à data indicada)
  const dates = generateRecurrenceDates(data.date, {
    type: data.recurrence!,
    count: data.recurrence_count || 12,
    until: data.recurrence_until,
  });

  const recurrenceId = `rec_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

  const createdEvents = await withRetry(async () => {
    return prisma.$transaction(
      dates.map((d) =>
        prisma.event.create({
          data: {
            title: data.title,
            date: d,
            start_time: data.start_time ?? null,
            end_time: data.end_time ?? null,
            type: data.type ?? "MEETING",
            recurrence: data.recurrence,
            recurrence_id: recurrenceId,
            business_id: data.business_id ?? null,
          },
          include: { business: true },
        })
      )
    );
  });

  return createdEvents.map(mapEvent);
}

export async function updateEvent(
  id: string,
  data: Partial<{
    title: string;
    date: string;
    start_time: string | null;
    end_time: string | null;
    type: string;
    recurrence: string | null;
    business_id: string | null;
  }>,
  options?: { updateSeries?: boolean }
): Promise<{ event?: Event; events?: Event[] } | null> {
  try {
    const existing = await withRetry(() => prisma.event.findUnique({ where: { id } }));
    if (!existing) return null;

    if (options?.updateSeries && existing.recurrence_id) {
      const payload: Record<string, unknown> = {};
      if (data.title !== undefined) payload.title = data.title;
      if (data.start_time !== undefined) payload.start_time = data.start_time;
      if (data.end_time !== undefined) payload.end_time = data.end_time;
      if (data.type !== undefined) payload.type = data.type;
      if (data.business_id !== undefined) payload.business_id = data.business_id;

      await withRetry(() =>
        prisma.event.updateMany({
          where: { recurrence_id: existing.recurrence_id },
          data: payload,
        })
      );

      const allSeries = await withRetry(() =>
        prisma.event.findMany({
          where: { recurrence_id: existing.recurrence_id },
          include: { business: true },
          orderBy: { date: "asc" },
        })
      );
      return { events: allSeries.map(mapEvent) };
    }

    const payload: Record<string, unknown> = { ...data };
    if (data.date) payload.date = new Date(data.date);
    const updated = await withRetry(() =>
      prisma.event.update({ where: { id }, data: payload, include: { business: true } })
    );
    return { event: mapEvent(updated) };
  } catch (err) {
    console.error("updateEvent error:", err);
    return null;
  }
}

export async function deleteEvent(
  id: string,
  options?: { deleteSeries?: boolean }
): Promise<{ success: boolean; deletedIds: string[] }> {
  try {
    const existing = await withRetry(() => prisma.event.findUnique({ where: { id } }));
    if (!existing) return { success: false, deletedIds: [] };

    if (options?.deleteSeries && existing.recurrence_id) {
      const seriesEvents = await withRetry(() =>
        prisma.event.findMany({
          where: { recurrence_id: existing.recurrence_id },
          select: { id: true },
        })
      );
      const ids = seriesEvents.map((e) => e.id);

      await withRetry(() =>
        prisma.event.deleteMany({
          where: { recurrence_id: existing.recurrence_id },
        })
      );

      return { success: true, deletedIds: ids };
    }

    await withRetry(() => prisma.event.delete({ where: { id } }));
    return { success: true, deletedIds: [id] };
  } catch (err) {
    console.error("deleteEvent error:", err);
    return { success: false, deletedIds: [] };
  }
}

// ─── NOTES ───────────────────────────────────────────────────
export async function getNotes(options?: {
  business_id?: string | null;
  search?: string;
}): Promise<Note[]> {
  try {
    const where: any = {};
    if (options?.business_id !== undefined) where.business_id = options.business_id;
    if (options?.search) {
      const s = options.search;
      where.OR = [
        { title: { contains: s, mode: "insensitive" } },
        { content: { contains: s, mode: "insensitive" } },
      ];
    }
    const notes = await withRetry(() =>
      prisma.note.findMany({ where, include: { business: true }, orderBy: { updated_at: "desc" } })
    );
    return notes.map(mapNote);
  } catch (e) {
    console.error("getNotes error:", e);
    return [];
  }
}

export async function createNote(data: {
  title: string;
  content: string;
  business_id?: string | null;
}): Promise<Note> {
  const plainText = stripHtml(data.content);
  const searchable_index = `${data.title} ${plainText}`.replace(/[#*`\n_-]/g, " ").trim();
  const created = await withRetry(() =>
    prisma.note.create({
      data: { title: data.title, content: data.content, searchable_index, business_id: data.business_id ?? null },
      include: { business: true },
    })
  );
  return mapNote(created);
}

export async function updateNote(
  id: string,
  data: Partial<{ title: string; content: string; business_id: string | null }>
): Promise<Note | null> {
  try {
    const existing = await withRetry(() => prisma.note.findUnique({ where: { id } }));
    if (!existing) return null;
    const title = data.title !== undefined ? data.title : existing.title;
    const content = data.content !== undefined ? data.content : existing.content;
    const business_id = data.business_id !== undefined ? data.business_id : existing.business_id;
    const plainText = stripHtml(content);
    const searchable_index = `${title} ${plainText}`.replace(/[#*`\n_-]/g, " ").trim();
    const updated = await withRetry(() =>
      prisma.note.update({
        where: { id },
        data: { title, content, business_id, searchable_index },
        include: { business: true },
      })
    );
    return mapNote(updated);
  } catch {
    return null;
  }
}

export async function deleteNote(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.note.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── GOALS (OBJETIVOS TRIMESTRAIS) ───────────────────────────
export async function getGoals(options?: {
  quarter?: string;
  business_id?: string | null;
}): Promise<Goal[]> {
  try {
    const where: any = {};
    if (options?.quarter) where.quarter = options.quarter;
    if (options?.business_id !== undefined && options.business_id !== null && options.business_id !== "ALL") {
      where.business_id = options.business_id === "NONE" ? null : options.business_id;
    }
    const goals = await withRetry(() =>
      prisma.goal.findMany({
        where,
        include: { business: true },
        orderBy: [{ completed: "asc" }, { created_at: "desc" }],
      })
    );
    return goals.map(mapGoal);
  } catch (e) {
    console.error("getGoals error:", e);
    return [];
  }
}

export async function createGoal(data: {
  title: string;
  description?: string | null;
  quarter: string;
  target_value?: number | null;
  current_value?: number | null;
  unit?: string | null;
  business_id?: string | null;
}): Promise<Goal> {
  const match = data.quarter.match(/Q([1-4])\s*(\d{4})/i);
  const quarter_number = match ? parseInt(match[1], 10) : 1;
  const year = match ? parseInt(match[2], 10) : new Date().getFullYear();

  const created = await withRetry(() =>
    prisma.goal.create({
      data: {
        title: data.title.trim(),
        description: data.description ? data.description.trim() : null,
        quarter: data.quarter,
        year,
        quarter_number,
        target_value: data.target_value ?? null,
        current_value: data.current_value ?? null,
        unit: data.unit ?? null,
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    })
  );
  return mapGoal(created);
}

export async function updateGoal(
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
): Promise<Goal | null> {
  try {
    const payload: any = { ...data };
    if (data.quarter) {
      const match = data.quarter.match(/Q([1-4])\s*(\d{4})/i);
      if (match) {
        payload.quarter_number = parseInt(match[1], 10);
        payload.year = parseInt(match[2], 10);
      }
    }
    if (data.completed !== undefined) {
      payload.completed_at = data.completed ? new Date() : null;
    }
    const updated = await withRetry(() =>
      prisma.goal.update({
        where: { id },
        data: payload,
        include: { business: true },
      })
    );
    return mapGoal(updated);
  } catch (e) {
    console.error("updateGoal error:", e);
    return null;
  }
}

export async function toggleGoal(id: string): Promise<Goal | null> {
  try {
    const existing = await withRetry(() => prisma.goal.findUnique({ where: { id } }));
    if (!existing) return null;
    const nextCompleted = !existing.completed;
    const updated = await withRetry(() =>
      prisma.goal.update({
        where: { id },
        data: {
          completed: nextCompleted,
          completed_at: nextCompleted ? new Date() : null,
        },
        include: { business: true },
      })
    );
    return mapGoal(updated);
  } catch (e) {
    console.error("toggleGoal error:", e);
    return null;
  }
}

export async function deleteGoal(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.goal.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── DEALS & TRANSACTIONS (LUCRO & TRANSAÇÕES) ────────────────
export async function getDeals(options?: {
  business_id?: string | null;
  year?: number;
  month?: number;
}): Promise<Deal[]> {
  try {
    const where: any = {};
    if (options?.business_id !== undefined && options.business_id !== null && options.business_id !== "ALL") {
      where.business_id = options.business_id === "NONE" ? null : options.business_id;
    }
    const deals = await withRetry(() =>
      prisma.deal.findMany({
        where,
        include: { business: true },
        orderBy: { date: "desc" },
      })
    );
    return deals.map(mapDeal);
  } catch (e) {
    console.error("getDeals error:", e);
    return [];
  }
}

export async function createDeal(data: {
  title: string;
  description?: string | null;
  amount: number;
  date: string | Date;
  type?: string;
  status?: string;
  business_id?: string | null;
}): Promise<Deal> {
  const created = await withRetry(() =>
    prisma.deal.create({
      data: {
        title: data.title.trim(),
        description: data.description ? data.description.trim() : null,
        amount: Number(data.amount),
        date: new Date(data.date),
        type: data.type || "SALE",
        status: data.status || "COMPLETED",
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    })
  );
  return mapDeal(created);
}

export async function updateDeal(
  id: string,
  data: Partial<{
    title: string;
    description: string | null;
    amount: number;
    date: string | Date;
    type: string;
    status: string;
    business_id: string | null;
  }>
): Promise<Deal | null> {
  try {
    const payload: any = { ...data };
    if (data.amount !== undefined) payload.amount = Number(data.amount);
    if (data.date) payload.date = new Date(data.date);
    const updated = await withRetry(() =>
      prisma.deal.update({
        where: { id },
        data: payload,
        include: { business: true },
      })
    );
    return mapDeal(updated);
  } catch (e) {
    console.error("updateDeal error:", e);
    return null;
  }
}

export async function deleteDeal(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.deal.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── FUTURE DEALS (LUCROS VINDOUROS / MANIFESTAÇÃO) ───────────
export async function getFutureDeals(options?: {
  business_id?: string | null;
  year?: number;
  month?: number;
}): Promise<FutureDeal[]> {
  try {
    const where: any = {};
    if (options?.business_id !== undefined && options.business_id !== null && options.business_id !== "ALL") {
      where.business_id = options.business_id === "NONE" ? null : options.business_id;
    }
    const deals = await withRetry(() =>
      prisma.futureDeal.findMany({
        where,
        include: { business: true },
        orderBy: { date: "desc" },
      })
    );
    return deals.map(mapFutureDeal);
  } catch (e) {
    console.error("getFutureDeals error:", e);
    return [];
  }
}

export async function createFutureDeal(data: {
  title: string;
  description?: string | null;
  amount: number;
  date: string | Date;
  type?: string;
  status?: string;
  business_id?: string | null;
}): Promise<FutureDeal> {
  const created = await withRetry(() =>
    prisma.futureDeal.create({
      data: {
        title: data.title.trim(),
        description: data.description ? data.description.trim() : null,
        amount: Number(data.amount),
        date: new Date(data.date),
        type: data.type || "SALE",
        status: data.status || "COMPLETED",
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    })
  );
  return mapFutureDeal(created);
}

export async function updateFutureDeal(
  id: string,
  data: Partial<{
    title: string;
    description: string | null;
    amount: number;
    date: string | Date;
    type: string;
    status: string;
    business_id: string | null;
  }>
): Promise<FutureDeal | null> {
  try {
    const payload: any = { ...data };
    if (data.amount !== undefined) payload.amount = Number(data.amount);
    if (data.date) payload.date = new Date(data.date);
    const updated = await withRetry(() =>
      prisma.futureDeal.update({
        where: { id },
        data: payload,
        include: { business: true },
      })
    );
    return mapFutureDeal(updated);
  } catch (e) {
    console.error("updateFutureDeal error:", e);
    return null;
  }
}

export async function deleteFutureDeal(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.futureDeal.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}


// ─── WEBSITES & PLATAFORMAS ──────────────────────────────────
export async function getWebsites(options?: {
  business_id?: string | null;
  status?: string;
}): Promise<Website[]> {
  try {
    const where: any = {};
    if (options?.business_id !== undefined && options.business_id !== null && options.business_id !== "ALL") {
      where.business_id = options.business_id === "NONE" ? null : options.business_id;
    }
    if (options?.status && options.status !== "ALL") {
      where.status = options.status;
    }
    const websites = await withRetry(() =>
      prisma.website.findMany({
        where,
        include: { business: true },
        orderBy: [{ order: "asc" }, { created_at: "asc" }],
      })
    );
    return websites.map(mapWebsite);
  } catch (e) {
    console.error("getWebsites error:", e);
    return [];
  }
}

export async function createWebsite(data: {
  name: string;
  url: string;
  status?: string;
  category?: string | null;
  notes?: string | null;
  order?: number;
  business_id?: string | null;
}): Promise<Website> {
  let url = data.url.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  // Se a ordem não for indicada, coloca no final
  let order = typeof data.order === "number" ? data.order : 0;
  if (data.order === undefined) {
    try {
      const maxOrder = await prisma.website.aggregate({
        _max: { order: true },
        where: data.business_id ? { business_id: data.business_id } : {},
      });
      order = (maxOrder._max.order ?? -1) + 1;
    } catch {}
  }

  const created = await withRetry(() =>
    prisma.website.create({
      data: {
        name: data.name.trim(),
        url,
        status: data.status || "ACTIVE",
        category: data.category || "WEBSITE",
        notes: data.notes ? data.notes.trim() : null,
        order,
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    })
  );
  return mapWebsite(created);
}

export async function updateWebsite(
  id: string,
  data: Partial<{
    name: string;
    url: string;
    status: string;
    category: string | null;
    notes: string | null;
    order: number;
    business_id: string | null;
  }>
): Promise<Website | null> {
  try {
    const payload: any = { ...data };
    if (payload.name) payload.name = payload.name.trim();
    if (payload.url) {
      let url = payload.url.trim();
      if (!/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      payload.url = url;
    }
    if (payload.notes !== undefined) {
      payload.notes = payload.notes ? payload.notes.trim() : null;
    }
    if (typeof payload.order === "number") {
      payload.order = payload.order;
    }
    const updated = await withRetry(() =>
      prisma.website.update({
        where: { id },
        data: payload,
        include: { business: true },
      })
    );
    return mapWebsite(updated);
  } catch (e) {
    console.error("updateWebsite error:", e);
    return null;
  }
}

export async function reorderWebsites(orderedIds: string[]): Promise<boolean> {
  try {
    const updates = orderedIds.map((id, index) =>
      prisma.website.update({
        where: { id },
        data: { order: index },
      })
    );
    await withRetry(() => prisma.$transaction(updates));
    return true;
  } catch (e) {
    console.error("reorderWebsites error:", e);
    return false;
  }
}

export async function deleteWebsite(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.website.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}


// ─── A ESTUDAR ────────────────────────────────────────────────
function mapStudy(s: {
  id: string; title: string; notes: string | null; url: string | null; topic: string | null;
  status: string; created_at: Date; updated_at: Date;
}): StudyItem {
  return {
    id: s.id,
    title: s.title,
    notes: s.notes ?? null,
    url: s.url ?? null,
    topic: s.topic ?? null,
    status: s.status,
    created_at: s.created_at.toISOString(),
    updated_at: s.updated_at.toISOString(),
  };
}

const STUDY_STATUSES = ["TODO", "STUDYING", "DONE"];

function cleanStudyInput(data: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  if (typeof data.title === "string") out.title = data.title.trim();
  for (const k of ["notes", "url", "topic"] as const) {
    if (data[k] !== undefined) out[k] = typeof data[k] === "string" && (data[k] as string).trim() ? (data[k] as string).trim() : null;
  }
  if (typeof data.status === "string" && STUDY_STATUSES.includes(data.status)) out.status = data.status;
  return out;
}

export async function getStudyItems(): Promise<StudyItem[]> {
  await withRetry(() => ensureSchema(prisma));
  const rows = await withRetry(() => prisma.studyItem.findMany({ orderBy: { created_at: "desc" } }));
  return rows.map(mapStudy);
}

export async function createStudyItem(data: Record<string, unknown>): Promise<StudyItem> {
  await withRetry(() => ensureSchema(prisma));
  const clean = cleanStudyInput(data);
  if (!clean.title) throw new Error("O título é obrigatório.");
  const created = await withRetry(() =>
    prisma.studyItem.create({ data: clean as { title: string } })
  );
  return mapStudy(created);
}

export async function updateStudyItem(id: string, data: Record<string, unknown>): Promise<StudyItem | null> {
  try {
    await withRetry(() => ensureSchema(prisma));
    const clean = cleanStudyInput(data);
    if (clean.title === "") delete clean.title;
    const updated = await withRetry(() => prisma.studyItem.update({ where: { id }, data: clean }));
    return mapStudy(updated);
  } catch {
    return null;
  }
}

export async function deleteStudyItem(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.studyItem.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── À ESPERA DE (lista própria, não são tarefas) ─────────────
function mapWaiting(w: {
  id: string; title: string; waiting_for: string | null; business_id: string | null; situation_id: string | null; notes: string | null;
  since: Date; resolved_at: Date | null; created_at: Date; updated_at: Date;
}): WaitingItem {
  return {
    id: w.id,
    title: w.title,
    waiting_for: w.waiting_for ?? null,
    business_id: w.business_id ?? null,
    situation_id: w.situation_id ?? null,
    notes: w.notes ?? null,
    since: w.since.toISOString(),
    resolved_at: w.resolved_at ? w.resolved_at.toISOString() : null,
    created_at: w.created_at.toISOString(),
    updated_at: w.updated_at.toISOString(),
  };
}

function cleanWaitingInput(data: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  if (typeof data.title === "string" && data.title.trim()) out.title = data.title.trim();
  for (const k of ["waiting_for", "business_id", "situation_id", "notes"] as const) {
    if (data[k] !== undefined) out[k] = typeof data[k] === "string" && (data[k] as string).trim() ? (data[k] as string).trim() : null;
  }
  if (data.resolved_at !== undefined) out.resolved_at = data.resolved_at ? new Date(String(data.resolved_at)) : null;
  if (data.since !== undefined && data.since) out.since = new Date(String(data.since));
  return out;
}

export async function getWaitingItems(): Promise<WaitingItem[]> {
  await withRetry(() => ensureSchema(prisma));
  const rows = await withRetry(() => prisma.waitingItem.findMany({ orderBy: { since: "asc" } }));
  return rows.filter((r) => !r.business_id || !HIDDEN_BUSINESS_IDS.includes(r.business_id)).map(mapWaiting);
}

export async function createWaitingItem(data: Record<string, unknown>): Promise<WaitingItem> {
  await withRetry(() => ensureSchema(prisma));
  const clean = cleanWaitingInput(data);
  if (!clean.title) throw new Error("O título é obrigatório.");
  const created = await withRetry(() => prisma.waitingItem.create({ data: clean as { title: string } }));
  return mapWaiting(created);
}

export async function updateWaitingItem(id: string, data: Record<string, unknown>): Promise<WaitingItem | null> {
  try {
    await withRetry(() => ensureSchema(prisma));
    const updated = await withRetry(() => prisma.waitingItem.update({ where: { id }, data: cleanWaitingInput(data) }));
    return mapWaiting(updated);
  } catch {
    return null;
  }
}

export async function deleteWaitingItem(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.waitingItem.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── FOLHAS (folhas de cálculo) ───────────────────────────────
function sanitizeSheetData(raw: unknown): SheetData {
  const d = (raw && typeof raw === "object" ? raw : {}) as Partial<SheetData>;
  const TYPES = ["text", "number", "currency", "percent", "date", "checkbox"];
  const cols = Array.isArray(d.cols) && d.cols.length
    ? d.cols.slice(0, 52).map((c) => ({
        type: (TYPES.includes(String(c?.type)) ? c.type : "text") as SheetData["cols"][number]["type"],
        ...(typeof c?.width === "number" ? { width: Math.max(50, Math.min(600, Math.round(c.width))) } : {}),
      }))
    : emptySheet().cols;
  const rows = Math.max(1, Math.min(2000, Math.round(Number(d.rows) || 20)));
  const cells: Record<string, string> = {};
  if (d.cells && typeof d.cells === "object") {
    for (const [k, v] of Object.entries(d.cells)) {
      if (!/^\d+,\d+$/.test(k) || typeof v !== "string" || v === "") continue;
      cells[k] = v.slice(0, 5000);
    }
  }
  return { cols, rows, cells, header: d.header !== false };
}

function mapSheet(s: { id: string; title: string; business_id: string | null; situation_id: string | null; data: unknown; created_at: Date; updated_at: Date }): Sheet {
  return {
    id: s.id,
    title: s.title,
    business_id: s.business_id ?? null,
    situation_id: s.situation_id ?? null,
    data: sanitizeSheetData(s.data),
    created_at: s.created_at.toISOString(),
    updated_at: s.updated_at.toISOString(),
  };
}

export async function getSheets(): Promise<Sheet[]> {
  await withRetry(() => ensureSchema(prisma));
  const rows = await withRetry(() => prisma.sheet.findMany({ orderBy: { updated_at: "desc" } }));
  return rows.map(mapSheet);
}

export async function createSheet(data: { title?: string; business_id?: string | null; situation_id?: string | null; data?: unknown }): Promise<Sheet> {
  await withRetry(() => ensureSchema(prisma));
  const created = await withRetry(() =>
    prisma.sheet.create({
      data: {
        title: (data.title || "").trim() || "Folha sem título",
        business_id: data.business_id || null,
        situation_id: data.situation_id || null,
        data: sanitizeSheetData(data.data) as unknown as Prisma.InputJsonValue,
      },
    })
  );
  return mapSheet(created);
}

export async function updateSheet(id: string, data: { title?: string; business_id?: string | null; situation_id?: string | null; data?: unknown }): Promise<Sheet | null> {
  try {
    await withRetry(() => ensureSchema(prisma));
    const patch: Prisma.SheetUpdateInput = {};
    if (typeof data.title === "string") patch.title = data.title.trim() || "Folha sem título";
    if (data.business_id !== undefined) patch.business_id = data.business_id || null;
    if (data.situation_id !== undefined) patch.situation_id = data.situation_id || null;
    if (data.data !== undefined) patch.data = sanitizeSheetData(data.data) as unknown as Prisma.InputJsonValue;
    const updated = await withRetry(() => prisma.sheet.update({ where: { id }, data: patch }));
    return mapSheet(updated);
  } catch {
    return null;
  }
}

export async function deleteSheet(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.sheet.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}

// ─── SITUAÇÕES (mini-projetos, não são tarefas) ───────────────
const SITUATION_STATUSES = ["OPEN", "PAUSED", "CLOSED"];

function cleanChecklist(raw: unknown): SituationChecklistItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === "object" && typeof (x as SituationChecklistItem).text === "string")
    .slice(0, 500)
    .map((x) => {
      const it = x as SituationChecklistItem;
      return { id: String(it.id || Math.random().toString(36).slice(2, 10)), text: it.text.slice(0, 1000), done: Boolean(it.done) };
    });
}

function cleanLog(raw: unknown): SituationLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === "object" && typeof (x as SituationLogEntry).text === "string")
    .slice(0, 2000)
    .map((x) => {
      const e = x as SituationLogEntry;
      const at = new Date(e.at);
      return { id: String(e.id || Math.random().toString(36).slice(2, 10)), at: isNaN(at.getTime()) ? new Date().toISOString() : at.toISOString(), text: e.text.slice(0, 5000) };
    });
}

function mapSituation(s: {
  id: string; title: string; business_id: string | null; status: string; contact: string | null; summary: string | null;
  next_step: string | null; checklist: unknown; log: unknown; last_activity: Date; created_at: Date; updated_at: Date;
}): Situation {
  return {
    id: s.id,
    title: s.title,
    business_id: s.business_id ?? null,
    status: s.status,
    contact: s.contact ?? null,
    summary: s.summary ?? null,
    next_step: s.next_step ?? null,
    checklist: cleanChecklist(s.checklist),
    log: cleanLog(s.log),
    last_activity: s.last_activity.toISOString(),
    created_at: s.created_at.toISOString(),
    updated_at: s.updated_at.toISOString(),
  };
}

function cleanSituationInput(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (typeof data.title === "string" && data.title.trim()) out.title = data.title.trim().slice(0, 300);
  for (const k of ["business_id", "contact", "next_step"] as const) {
    if (data[k] !== undefined) out[k] = typeof data[k] === "string" && (data[k] as string).trim() ? (data[k] as string).trim().slice(0, 1000) : null;
  }
  if (data.summary !== undefined) out.summary = typeof data.summary === "string" && data.summary.trim() ? data.summary.slice(0, 20000) : null;
  if (typeof data.status === "string" && SITUATION_STATUSES.includes(data.status)) out.status = data.status;
  if (data.checklist !== undefined) out.checklist = cleanChecklist(data.checklist) as unknown as Prisma.InputJsonValue;
  if (data.log !== undefined) out.log = cleanLog(data.log) as unknown as Prisma.InputJsonValue;
  // qualquer alteração conta como "novidade" (para avisar situações paradas)
  out.last_activity = new Date();
  return out;
}

export async function getSituations(): Promise<Situation[]> {
  await withRetry(() => ensureSchema(prisma));
  const rows = await withRetry(() => prisma.situation.findMany({ orderBy: { last_activity: "desc" } }));
  return rows.filter((r) => !r.business_id || !HIDDEN_BUSINESS_IDS.includes(r.business_id)).map(mapSituation);
}

export async function createSituation(data: Record<string, unknown>): Promise<Situation> {
  await withRetry(() => ensureSchema(prisma));
  const clean = cleanSituationInput(data);
  if (!clean.title) throw new Error("O título é obrigatório.");
  const created = await withRetry(() =>
    prisma.situation.create({
      data: {
        ...(clean as { title: string }),
        checklist: (clean.checklist ?? []) as Prisma.InputJsonValue,
        log: (clean.log ?? []) as Prisma.InputJsonValue,
      },
    })
  );
  return mapSituation(created);
}

export async function updateSituation(id: string, data: Record<string, unknown>): Promise<Situation | null> {
  try {
    await withRetry(() => ensureSchema(prisma));
    const updated = await withRetry(() => prisma.situation.update({ where: { id }, data: cleanSituationInput(data) }));
    return mapSituation(updated);
  } catch {
    return null;
  }
}

/** Elimina a situação. Tarefas, "à espera" e folhas ligadas NÃO são apagadas — só perdem a ligação. */
export async function deleteSituation(id: string): Promise<boolean> {
  try {
    await withRetry(() => ensureSchema(prisma));
    await withRetry(() => prisma.task.updateMany({ where: { situation_id: id }, data: { situation_id: null } }));
    await withRetry(() => prisma.waitingItem.updateMany({ where: { situation_id: id }, data: { situation_id: null } }));
    await withRetry(() => prisma.sheet.updateMany({ where: { situation_id: id }, data: { situation_id: null } }));
    await withRetry(() => prisma.situation.delete({ where: { id } }));
    return true;
  } catch {
    return false;
  }
}
