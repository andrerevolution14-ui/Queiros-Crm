import { prisma } from "./prisma";
import { PRECONFIGURED_BUSINESSES } from "./constants";
import { Business, Task, Event, Note, TaskStatus, Priority } from "./types";
import { sortTasksByPriorityAndDueDate } from "./task-utils";
import fs from "fs";
import path from "path";

// Armazenamento persistente em disco (.crm-data/local-db.json)
// Garante 100% de resiliência caso a rede com o Neon tenha latência ou cold start
interface PersistentStore {
  businesses: Business[];
  tasks: Task[];
  events: Event[];
  notes: Note[];
  initialized: boolean;
}

const DATA_DIR = path.join(process.cwd(), ".crm-data");
const DATA_FILE = path.join(DATA_DIR, "local-db.json");

let memoryCache: PersistentStore | null = null;

function getStore(): PersistentStore {
  if (memoryCache) return memoryCache;

  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      memoryCache = JSON.parse(content);
      if (memoryCache && Array.isArray(memoryCache.tasks)) {
        return memoryCache;
      }
    }
  } catch (e) {
    console.warn("Aviso ao ler store local de backup:", (e as Error).message);
  }

  memoryCache = {
    businesses: PRECONFIGURED_BUSINESSES.map((b) => ({
      id: b.id,
      name: b.name,
      description: b.description,
      color_code: b.color_code,
      created_at: new Date().toISOString(),
    })),
    tasks: [],
    events: [],
    notes: [],
    initialized: true,
  };
  saveStore(memoryCache);
  return memoryCache;
}

function saveStore(store: PersistentStore) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf-8");
  } catch (e) {
    console.error("Erro ao gravar backup local em disco:", (e as Error).message);
  }
}

let isDatabaseConnected: boolean | null = null;
let lastCheckTime = 0;

export async function checkDatabaseConnection(): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("ep-sample-crm-pooler")) {
    isDatabaseConnected = false;
    return false;
  }

  const now = Date.now();
  if (isDatabaseConnected === true && now - lastCheckTime < 45000) {
    return true;
  }

  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout de conexão Neon")), 6000)
    );
    await Promise.race([prisma.$queryRawUnsafe("SELECT 1 as connected"), timeoutPromise]);
    isDatabaseConnected = true;
    lastCheckTime = now;
    return true;
  } catch (error) {
    console.warn("Neon DB status check:", (error as Error).message);
    isDatabaseConnected = false;
    return false;
  }
}

// -------------------------------------------------------------
// BUSINESSES
// -------------------------------------------------------------
export async function getBusinesses(): Promise<Business[]> {
  try {
    const dbBusinesses = await prisma.business.findMany({
      include: {
        _count: {
          select: { tasks: true, events: true, notes: true },
        },
      },
      orderBy: { created_at: "asc" },
    });

    if (dbBusinesses.length > 0) {
      isDatabaseConnected = true;
      return dbBusinesses.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
        created_at: b.created_at.toISOString(),
        _count: b._count,
      }));
    }

    // Inicializa se tabela estiver vazia
    for (const b of PRECONFIGURED_BUSINESSES) {
      await prisma.business.upsert({
        where: { id: b.id },
        update: { name: b.name, description: b.description, color_code: b.color_code },
        create: { id: b.id, name: b.name, description: b.description, color_code: b.color_code },
      });
    }
  } catch (e) {
    console.warn("Prisma getBusinesses fallback para store local:", (e as Error).message);
  }

  const store = getStore();
  return store.businesses.map((b) => {
    const taskCount = store.tasks.filter((t) => t.business_id === b.id).length;
    const noteCount = store.notes.filter((n) => n.business_id === b.id).length;
    return {
      ...b,
      _count: { tasks: taskCount, notes: noteCount, events: 0 },
    };
  });
}

// -------------------------------------------------------------
// TASKS
// -------------------------------------------------------------
export async function getTasks(options?: {
  business_id?: string;
  status?: TaskStatus;
}): Promise<Task[]> {
  try {
    const where: { business_id?: string; status?: TaskStatus } = {};
    if (options?.business_id) where.business_id = options.business_id;
    if (options?.status) where.status = options.status;

    const tasks = await prisma.task.findMany({
      where,
      include: { business: true },
      orderBy: { created_at: "desc" },
    });

    isDatabaseConnected = true;
    const formatted: Task[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      priority: t.priority as Priority,
      status: t.status as TaskStatus,
      due_date: t.due_date ? t.due_date.toISOString() : null,
      business_id: t.business_id,
      business: t.business
        ? {
            id: t.business.id,
            name: t.business.name,
            color_code: t.business.color_code,
            description: t.business.description,
          }
        : undefined,
      created_at: t.created_at.toISOString(),
      updated_at: t.updated_at.toISOString(),
    }));

    return sortTasksByPriorityAndDueDate(formatted);
  } catch (e) {
    console.warn("Prisma getTasks fallback:", (e as Error).message);
  }

  const store = getStore();
  let list = store.tasks;
  if (options?.business_id) {
    list = list.filter((t) => t.business_id === options.business_id);
  }
  if (options?.status) {
    list = list.filter((t) => t.status === options.status);
  }

  return sortTasksByPriorityAndDueDate(list);
}

export async function createTask(data: {
  title: string;
  description?: string;
  priority: Priority;
  status?: TaskStatus;
  due_date?: string | null;
  business_id: string;
}): Promise<Task> {
  const store = getStore();
  const business = store.businesses.find((b) => b.id === data.business_id);
  const now = new Date().toISOString();

  // Try Prisma directly
  try {
    const created = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        status: data.status ?? "TODO",
        due_date: data.due_date ? new Date(data.due_date) : null,
        business_id: data.business_id,
      },
      include: { business: true },
    });

    isDatabaseConnected = true;
    const task: Task = {
      id: created.id,
      title: created.title,
      description: created.description,
      priority: created.priority as Priority,
      status: created.status as TaskStatus,
      due_date: created.due_date ? created.due_date.toISOString() : null,
      business_id: created.business_id,
      business: created.business
        ? {
            id: created.business.id,
            name: created.business.name,
            color_code: created.business.color_code,
            description: created.business.description,
          }
        : undefined,
      created_at: created.created_at.toISOString(),
      updated_at: created.updated_at.toISOString(),
    };

    // Mirror to backup store for instant local resilience
    store.tasks.unshift(task);
    saveStore(store);

    return task;
  } catch (e) {
    console.error("Prisma createTask error, a gravar no backup persistente:", (e as Error).message);
  }

  const fallbackTask: Task = {
    id: `task-${Date.now()}`,
    title: data.title,
    description: data.description ?? null,
    priority: data.priority,
    status: data.status ?? "TODO",
    due_date: data.due_date ?? null,
    business_id: data.business_id,
    business,
    created_at: now,
    updated_at: now,
  };

  store.tasks.unshift(fallbackTask);
  saveStore(store);
  return fallbackTask;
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
  const store = getStore();

  try {
    const updatePayload: Record<string, unknown> = { ...data };
    if (data.due_date !== undefined) {
      updatePayload.due_date = data.due_date ? new Date(data.due_date) : null;
    }

    const updated = await prisma.task.update({
      where: { id },
      data: updatePayload,
      include: { business: true },
    });

    isDatabaseConnected = true;
    const task: Task = {
      id: updated.id,
      title: updated.title,
      description: updated.description,
      priority: updated.priority as Priority,
      status: updated.status as TaskStatus,
      due_date: updated.due_date ? updated.due_date.toISOString() : null,
      business_id: updated.business_id,
      business: updated.business
        ? {
            id: updated.business.id,
            name: updated.business.name,
            color_code: updated.business.color_code,
            description: updated.business.description,
          }
        : undefined,
      created_at: updated.created_at.toISOString(),
      updated_at: updated.updated_at.toISOString(),
    };

    const idx = store.tasks.findIndex((t) => t.id === id);
    if (idx !== -1) {
      store.tasks[idx] = task;
      saveStore(store);
    }

    return task;
  } catch (e) {
    console.warn("Prisma updateTask fallback:", (e as Error).message);
  }

  const index = store.tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const current = store.tasks[index];
  const updatedTask: Task = {
    ...current,
    ...data,
    updated_at: new Date().toISOString(),
  };

  if (data.business_id && data.business_id !== current.business_id) {
    updatedTask.business = store.businesses.find((b) => b.id === data.business_id);
  }

  store.tasks[index] = updatedTask;
  saveStore(store);
  return updatedTask;
}

export async function deleteTask(id: string): Promise<boolean> {
  const store = getStore();

  try {
    await prisma.task.delete({ where: { id } });
    isDatabaseConnected = true;
  } catch (e) {
    console.warn("Prisma deleteTask fallback:", (e as Error).message);
  }

  const before = store.tasks.length;
  store.tasks = store.tasks.filter((t) => t.id !== id);
  saveStore(store);
  return store.tasks.length < before;
}

// -------------------------------------------------------------
// EVENTS
// -------------------------------------------------------------
export async function getEvents(): Promise<Event[]> {
  try {
    const events = await prisma.event.findMany({
      include: { business: true },
      orderBy: { date: "asc" },
    });

    isDatabaseConnected = true;
    return events.map((e) => ({
      id: e.id,
      title: e.title,
      date: e.date.toISOString(),
      start_time: e.start_time,
      end_time: e.end_time,
      type: e.type,
      business_id: e.business_id,
      business: e.business
        ? {
            id: e.business.id,
            name: e.business.name,
            color_code: e.business.color_code,
          }
        : null,
      created_at: e.created_at.toISOString(),
    }));
  } catch (e) {
    console.warn("Prisma getEvents fallback:", (e as Error).message);
  }

  const store = getStore();
  return store.events;
}

export async function createEvent(data: {
  title: string;
  date: string;
  start_time?: string;
  end_time?: string;
  type?: string;
  business_id?: string | null;
}): Promise<Event> {
  const store = getStore();
  const business = data.business_id
    ? store.businesses.find((b) => b.id === data.business_id) ?? null
    : null;

  try {
    const created = await prisma.event.create({
      data: {
        title: data.title,
        date: new Date(data.date),
        start_time: data.start_time ?? null,
        end_time: data.end_time ?? null,
        type: data.type ?? "MEETING",
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    });

    isDatabaseConnected = true;
    const event: Event = {
      id: created.id,
      title: created.title,
      date: created.date.toISOString(),
      start_time: created.start_time,
      end_time: created.end_time,
      type: created.type,
      business_id: created.business_id,
      business: created.business
        ? {
            id: created.business.id,
            name: created.business.name,
            color_code: created.business.color_code,
          }
        : null,
      created_at: created.created_at.toISOString(),
    };

    store.events.push(event);
    saveStore(store);
    return event;
  } catch (e) {
    console.warn("Prisma createEvent fallback:", (e as Error).message);
  }

  const newEvent: Event = {
    id: `evt-${Date.now()}`,
    title: data.title,
    date: data.date,
    start_time: data.start_time ?? null,
    end_time: data.end_time ?? null,
    type: data.type ?? "MEETING",
    business_id: data.business_id ?? null,
    business,
    created_at: new Date().toISOString(),
  };

  store.events.push(newEvent);
  saveStore(store);
  return newEvent;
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
  const store = getStore();

  try {
    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: data.title,
        date: data.date ? new Date(data.date) : undefined,
        start_time: data.start_time,
        end_time: data.end_time,
        type: data.type,
        business_id: data.business_id,
      },
      include: { business: true },
    });

    isDatabaseConnected = true;
    const event: Event = {
      id: updated.id,
      title: updated.title,
      date: updated.date.toISOString(),
      start_time: updated.start_time,
      end_time: updated.end_time,
      type: updated.type,
      business_id: updated.business_id,
      business: updated.business
        ? {
            id: updated.business.id,
            name: updated.business.name,
            color_code: updated.business.color_code,
          }
        : null,
      created_at: updated.created_at.toISOString(),
    };

    const idx = store.events.findIndex((e) => e.id === id);
    if (idx !== -1) {
      store.events[idx] = event;
      saveStore(store);
    }

    return event;
  } catch (e) {
    console.warn("Prisma updateEvent fallback:", (e as Error).message);
  }

  const index = store.events.findIndex((e) => e.id === id);
  if (index === -1) return null;

  const current = store.events[index];
  const updatedEvent: Event = {
    ...current,
    ...data,
  };

  if (data.business_id !== undefined) {
    updatedEvent.business = data.business_id
      ? store.businesses.find((b) => b.id === data.business_id) ?? null
      : null;
  }

  store.events[index] = updatedEvent;
  saveStore(store);
  return updatedEvent;
}

export async function deleteEvent(id: string): Promise<boolean> {
  const store = getStore();

  try {
    await prisma.event.delete({ where: { id } });
    isDatabaseConnected = true;
  } catch (e) {
    console.warn("Prisma deleteEvent fallback:", (e as Error).message);
  }

  const before = store.events.length;
  store.events = store.events.filter((e) => e.id !== id);
  saveStore(store);
  return store.events.length < before;
}

// -------------------------------------------------------------
// NOTES
// -------------------------------------------------------------
export async function getNotes(options?: {
  business_id?: string | null;
  search?: string;
}): Promise<Note[]> {
  try {
    const where: any = {};
    if (options?.business_id !== undefined) {
      where.business_id = options.business_id;
    }
    if (options?.search) {
      const s = options.search;
      where.OR = [
        { title: { contains: s, mode: "insensitive" } },
        { content: { contains: s, mode: "insensitive" } },
        { searchable_index: { contains: s, mode: "insensitive" } },
      ];
    }

    const notes = await prisma.note.findMany({
      where,
      include: { business: true },
      orderBy: { updated_at: "desc" },
    });

    isDatabaseConnected = true;
    return notes.map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      business_id: n.business_id,
      business: n.business
        ? {
            id: n.business.id,
            name: n.business.name,
            color_code: n.business.color_code,
          }
        : null,
      searchable_index: n.searchable_index,
      created_at: n.created_at.toISOString(),
      updated_at: n.updated_at.toISOString(),
    }));
  } catch (e) {
    console.warn("Prisma getNotes fallback:", (e as Error).message);
  }

  const store = getStore();
  let list = store.notes;

  if (options?.business_id !== undefined) {
    list = list.filter((n) => n.business_id === options.business_id);
  }

  if (options?.search) {
    const q = options.search.toLowerCase();
    list = list.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.searchable_index && n.searchable_index.toLowerCase().includes(q))
    );
  }

  return [...list].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
  );
}

export async function createNote(data: {
  title: string;
  content: string;
  business_id?: string | null;
}): Promise<Note> {
  const searchable_index = `${data.title} ${data.content}`.replace(/[#*`\n_-]/g, " ");
  const store = getStore();
  const business = data.business_id
    ? store.businesses.find((b) => b.id === data.business_id) ?? null
    : null;

  try {
    const created = await prisma.note.create({
      data: {
        title: data.title,
        content: data.content,
        searchable_index,
        business_id: data.business_id ?? null,
      },
      include: { business: true },
    });

    isDatabaseConnected = true;
    const note: Note = {
      id: created.id,
      title: created.title,
      content: created.content,
      business_id: created.business_id,
      business: created.business
        ? {
            id: created.business.id,
            name: created.business.name,
            color_code: created.business.color_code,
          }
        : null,
      searchable_index: created.searchable_index,
      created_at: created.created_at.toISOString(),
      updated_at: created.updated_at.toISOString(),
    };

    store.notes.unshift(note);
    saveStore(store);
    return note;
  } catch (e) {
    console.warn("Prisma createNote fallback:", (e as Error).message);
  }

  const newNote: Note = {
    id: `note-${Date.now()}`,
    title: data.title,
    content: data.content,
    business_id: data.business_id ?? null,
    business,
    searchable_index,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  store.notes.unshift(newNote);
  saveStore(store);
  return newNote;
}

export async function updateNote(
  id: string,
  data: Partial<{
    title: string;
    content: string;
    business_id: string | null;
  }>
): Promise<Note | null> {
  const store = getStore();

  try {
    const existing = await prisma.note.findUnique({ where: { id } });
    if (existing) {
      const title = data.title ?? existing.title;
      const content = data.content ?? existing.content;
      const searchable_index = `${title} ${content}`.replace(/[#*`\n_-]/g, " ");

      const updated = await prisma.note.update({
        where: { id },
        data: {
          title: data.title,
          content: data.content,
          business_id: data.business_id,
          searchable_index,
        },
        include: { business: true },
      });

      isDatabaseConnected = true;
      const note: Note = {
        id: updated.id,
        title: updated.title,
        content: updated.content,
        business_id: updated.business_id,
        business: updated.business
          ? {
              id: updated.business.id,
              name: updated.business.name,
              color_code: updated.business.color_code,
            }
          : null,
        searchable_index: updated.searchable_index,
        created_at: updated.created_at.toISOString(),
        updated_at: updated.updated_at.toISOString(),
      };

      const idx = store.notes.findIndex((n) => n.id === id);
      if (idx !== -1) {
        store.notes[idx] = note;
        saveStore(store);
      }

      return note;
    }
  } catch (e) {
    console.warn("Prisma updateNote fallback:", (e as Error).message);
  }

  const index = store.notes.findIndex((n) => n.id === id);
  if (index === -1) return null;

  const current = store.notes[index];
  const updatedNote: Note = {
    ...current,
    ...data,
    updated_at: new Date().toISOString(),
  };

  if (data.business_id !== undefined) {
    updatedNote.business = data.business_id
      ? store.businesses.find((b) => b.id === data.business_id) ?? null
      : null;
  }

  store.notes[index] = updatedNote;
  saveStore(store);
  return updatedNote;
}

export async function deleteNote(id: string): Promise<boolean> {
  const store = getStore();

  try {
    await prisma.note.delete({ where: { id } });
    isDatabaseConnected = true;
  } catch (e) {
    console.warn("Prisma deleteNote fallback:", (e as Error).message);
  }

  const before = store.notes.length;
  store.notes = store.notes.filter((n) => n.id !== id);
  saveStore(store);
  return store.notes.length < before;
}
