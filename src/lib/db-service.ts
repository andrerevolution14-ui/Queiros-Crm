import { prisma, withRetry } from "./prisma";
import { PRECONFIGURED_BUSINESSES } from "./constants";
import { Business, Task, Event, Note, TaskStatus, Priority } from "./types";
import { sortTasksByPriorityAndDueDate } from "./task-utils";
import { stripHtml } from "./note-utils";

// ─── Mappers ──────────────────────────────────────────────────
function mapTask(t: any): Task {
  return {
    id: t.id,
    title: t.title,
    description: t.description ?? null,
    priority: t.priority as Priority,
    status: t.status as TaskStatus,
    due_date: t.due_date ? t.due_date.toISOString() : null,
    business_id: t.business_id,
    business: t.business
      ? { id: t.business.id, name: t.business.name, color_code: t.business.color_code, description: t.business.description }
      : undefined,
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
    business_id: e.business_id ?? null,
    business: e.business
      ? { id: e.business.id, name: e.business.name, color_code: e.business.color_code }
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
      ? { id: n.business.id, name: n.business.name, color_code: n.business.color_code }
      : null,
    searchable_index: n.searchable_index,
    created_at: n.created_at.toISOString(),
    updated_at: n.updated_at.toISOString(),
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
    let rows = await withRetry(() =>
      prisma.business.findMany({
        include: { _count: { select: { tasks: true, events: true, notes: true } } },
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
          include: { _count: { select: { tasks: true, events: true, notes: true } } },
          orderBy: { created_at: "asc" },
        })
      );
    }

    if (rows.length > 0) {
      return rows.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
        created_at: b.created_at.toISOString(),
        _count: b._count,
      }));
    }
  } catch (e) {
    console.error("getBusinesses error:", e);
  }
  return PRECONFIGURED_BUSINESSES.map((b) => ({
    id: b.id, name: b.name, description: b.description, color_code: b.color_code,
  }));
}

// ─── TASKS ───────────────────────────────────────────────────
export async function getTasks(options?: {
  business_id?: string;
  status?: TaskStatus;
}): Promise<Task[]> {
  const where: { business_id?: string; status?: TaskStatus } = {};
  if (options?.business_id) where.business_id = options.business_id;
  if (options?.status) where.status = options.status;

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
  business_id: string;
}): Promise<Task> {
  const created = await withRetry(() =>
    prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        status: data.status ?? "TODO",
        due_date: data.due_date ? new Date(data.due_date) : null,
        business_id: data.business_id,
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
    business_id: string;
  }>
): Promise<Task | null> {
  const payload: Record<string, unknown> = { ...data };
  if (data.due_date !== undefined) {
    payload.due_date = data.due_date ? new Date(data.due_date) : null;
  }
  try {
    const updated = await withRetry(() =>
      prisma.task.update({ where: { id }, data: payload, include: { business: true } })
    );
    return mapTask(updated);
  } catch {
    return null;
  }
}

export async function deleteTask(id: string): Promise<boolean> {
  try {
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
  business_id?: string | null;
}): Promise<Event> {
  const created = await withRetry(() =>
    prisma.event.create({
      data: {
        title: data.title,
        date: new Date(data.date),
        start_time: data.start_time ?? null,
        end_time: data.end_time ?? null,
        type: data.type ?? "MEETING",
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    })
  );
  return mapEvent(created);
}

export async function updateEvent(
  id: string,
  data: Partial<{
    title: string;
    date: string;
    start_time: string | null;
    end_time: string | null;
    type: string;
    business_id: string | null;
  }>
): Promise<Event | null> {
  try {
    const payload: Record<string, unknown> = { ...data };
    if (data.date) payload.date = new Date(data.date);
    const updated = await withRetry(() =>
      prisma.event.update({ where: { id }, data: payload, include: { business: true } })
    );
    return mapEvent(updated);
  } catch {
    return null;
  }
}

export async function deleteEvent(id: string): Promise<boolean> {
  try {
    await withRetry(() => prisma.event.delete({ where: { id } }));
    return true;
  } catch {
    return false;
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
