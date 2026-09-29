import { prisma } from "./prisma";
import { PRECONFIGURED_BUSINESSES } from "./constants";
import { Business, Task, Event, Note, TaskStatus, Priority } from "./types";
import { sortTasksByPriorityAndDueDate } from "./task-utils";

// Armazenamento em memória caso a base de dados Neon ainda não tenha credenciais ativas
interface MemoryStore {
  businesses: Business[];
  tasks: Task[];
  events: Event[];
  notes: Note[];
  initialized: boolean;
}

const memoryStore: MemoryStore = {
  businesses: [],
  tasks: [],
  events: [],
  notes: [],
  initialized: false,
};

function initMemoryStore() {
  if (memoryStore.initialized) return;

  memoryStore.businesses = PRECONFIGURED_BUSINESSES.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    color_code: b.color_code,
    created_at: new Date().toISOString(),
  }));

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  memoryStore.tasks = [
    {
      id: "task-1",
      title: "Análise de contrato-promessa do imóvel em Setúbal",
      description: "Revisar cláusulas resolutivas e prazos de escritura com advogado antes da assinatura.",
      priority: "URGENT",
      status: "TODO",
      due_date: tomorrow.toISOString(),
      business_id: "biz-wholetailing",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[0],
    },
    {
      id: "task-2",
      title: "Submissão de alterações do projeto de arquitetura na Câmara",
      description: "Entregar telas finais respondendo aos esclarecimentos do técnico camarário para emissão de alvará.",
      priority: "URGENT",
      status: "TODO",
      due_date: tomorrow.toISOString(),
      business_id: "biz-promocao",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[2],
    },
    {
      id: "task-3",
      title: "Aprovação de autos de medição da Obra Cascais",
      description: "Validar medições de betonagem e armaduras com o encarregado antes da emissão de fatura.",
      priority: "HIGH",
      status: "IN_PROGRESS",
      due_date: inTwoDays.toISOString(),
      business_id: "biz-construcao",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[1],
    },
    {
      id: "task-4",
      title: "Follow-up dos 5 leads empresariais para projetos fotovoltaicos",
      description: "Ligar para diretores de operações para agendar auditoria energética gratuita.",
      priority: "HIGH",
      status: "TODO",
      due_date: inTwoDays.toISOString(),
      business_id: "biz-renovaveis",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[4],
    },
    {
      id: "task-5",
      title: "Adjudicação de carpintarias e cozinhas (Apartamento Benfica)",
      description: "Comparar 2 orçamentos finais e fechar contrato de fornecimento com prazo de 15 dias.",
      priority: "MEDIUM",
      status: "TODO",
      due_date: inThreeDays.toISOString(),
      business_id: "biz-fixflip",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[3],
    },
    {
      id: "task-6",
      title: "Vistoria prévia do imóvel adjudicado em leilão",
      description: "Avaliar custos preliminares de demolição e desobstrução.",
      priority: "MEDIUM",
      status: "DONE",
      due_date: now.toISOString(),
      business_id: "biz-wholetailing",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[0],
    },
    {
      id: "task-7",
      title: "Reunião de alinhamento com fornecedores de perfis de alumínio",
      description: "Negociar desconto por volume para as próximas duas moradias.",
      priority: "LOW",
      status: "DONE",
      due_date: now.toISOString(),
      business_id: "biz-construcao",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      business: memoryStore.businesses[1],
    },
  ];

  memoryStore.events = [
    {
      id: "evt-1",
      title: "Reunião de Coordenação de Obra (Cascais)",
      date: now.toISOString(),
      start_time: "10:30",
      end_time: "12:00",
      type: "SITE_VISIT",
      business_id: "biz-construcao",
      business: memoryStore.businesses[1],
      created_at: now.toISOString(),
    },
    {
      id: "evt-2",
      title: "Assinatura de CPCV - Cartório Notarial",
      date: now.toISOString(),
      start_time: "15:00",
      end_time: "16:00",
      type: "MEETING",
      business_id: "biz-wholetailing",
      business: memoryStore.businesses[0],
      created_at: now.toISOString(),
    },
    {
      id: "evt-3",
      title: "Apresentação de Proposta Solar (Indústria Alimentar)",
      date: tomorrow.toISOString(),
      start_time: "11:00",
      end_time: "12:30",
      type: "CALL",
      business_id: "biz-renovaveis",
      business: memoryStore.businesses[4],
      created_at: now.toISOString(),
    },
  ];

  memoryStore.notes = [
    {
      id: "note-1",
      title: "Metas Estratégicas do Trimestre",
      content: "## Objetivos Q4\n- Fechar 3 operações lucrativas de Wholetailing\n- Finalizar licenciamento das 4 Moradias em Sintra\n- Adjudicar empreitada de reabilitação no apartamento de Benfica\n- Ultrapassar 50 kWp em novos contratos de autoconsumo fotovoltaico",
      business_id: null,
      searchable_index: "Metas Estratégicas do Trimestre Q4 Wholetailing Sintra Benfica fotovoltaico",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
    {
      id: "note-2",
      title: "Checklist de Due Diligence - Imóveis Wholetailing",
      content: "- [ ] Certidão permanente atualizada\n- [ ] Caderneta predial urbana\n- [ ] Licença de utilização ou isenção camarária\n- [ ] Verificação de ónus e encargos no Registo Predial\n- [ ] Estimativa conservadora de saída a 30 dias",
      business_id: "biz-wholetailing",
      business: memoryStore.businesses[0],
      searchable_index: "Checklist de Due Diligence Imóveis Wholetailing Certidão Caderneta Registo",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    },
  ];

  memoryStore.initialized = true;
}

let isDatabaseConnected: boolean | null = null;

export async function checkDatabaseConnection(): Promise<boolean> {
  if (isDatabaseConnected !== null) return isDatabaseConnected;

  const url = process.env.DATABASE_URL;
  if (!url || url.includes("ep-sample-crm-pooler")) {
    isDatabaseConnected = false;
    return false;
  }

  try {
    // Timeout rápido para não penalizar carregamento (<500ms)
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout de conexão")), 750)
    );
    await Promise.race([prisma.$queryRaw`SELECT 1`, timeoutPromise]);
    isDatabaseConnected = true;
    return true;
  } catch (error) {
    console.warn("Neon DB não acessível no momento, usando repositório seguro:", (error as Error).message);
    isDatabaseConnected = false;
    return false;
  }
}

// -------------------------------------------------------------
// BUSINESSES
// -------------------------------------------------------------
export async function getBusinesses(): Promise<Business[]> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const dbBusinesses = await prisma.business.findMany({
        include: {
          _count: {
            select: { tasks: true, events: true, notes: true },
          },
        },
        orderBy: { created_at: "asc" },
      });

      if (dbBusinesses.length === 0) {
        // Inicializa negócios se estiver vazio
        for (const b of PRECONFIGURED_BUSINESSES) {
          await prisma.business.create({
            data: {
              id: b.id,
              name: b.name,
              description: b.description,
              color_code: b.color_code,
            },
          });
        }
        return getBusinesses();
      }

      return dbBusinesses.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
        created_at: b.created_at.toISOString(),
        _count: b._count,
      }));
    } catch (e) {
      console.error("Erro ao obter businesses do Prisma:", e);
    }
  }

  initMemoryStore();
  return memoryStore.businesses.map((b) => {
    const taskCount = memoryStore.tasks.filter((t) => t.business_id === b.id).length;
    const noteCount = memoryStore.notes.filter((n) => n.business_id === b.id).length;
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
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const where: { business_id?: string; status?: TaskStatus } = {};
      if (options?.business_id) where.business_id = options.business_id;
      if (options?.status) where.status = options.status;

      const tasks = await prisma.task.findMany({
        where,
        include: { business: true },
      });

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
      console.error("Erro ao obter tasks do Prisma:", e);
    }
  }

  initMemoryStore();
  let list = memoryStore.tasks;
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
  const isLive = await checkDatabaseConnection();
  if (isLive) {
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

      return {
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
            }
          : undefined,
        created_at: created.created_at.toISOString(),
        updated_at: created.updated_at.toISOString(),
      };
    } catch (e) {
      console.error("Erro ao criar task no Prisma:", e);
    }
  }

  initMemoryStore();
  const business = memoryStore.businesses.find((b) => b.id === data.business_id);
  const now = new Date().toISOString();
  const newTask: Task = {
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

  memoryStore.tasks.unshift(newTask);
  return newTask;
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
  const isLive = await checkDatabaseConnection();
  if (isLive) {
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

      return {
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
            }
          : undefined,
        created_at: updated.created_at.toISOString(),
        updated_at: updated.updated_at.toISOString(),
      };
    } catch (e) {
      console.error("Erro ao atualizar task no Prisma:", e);
    }
  }

  initMemoryStore();
  const index = memoryStore.tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const current = memoryStore.tasks[index];
  const updated: Task = {
    ...current,
    ...data,
    updated_at: new Date().toISOString(),
  };

  if (data.business_id && data.business_id !== current.business_id) {
    updated.business = memoryStore.businesses.find((b) => b.id === data.business_id);
  }

  memoryStore.tasks[index] = updated;
  return updated;
}

export async function deleteTask(id: string): Promise<boolean> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      await prisma.task.delete({ where: { id } });
      return true;
    } catch (e) {
      console.error("Erro ao apagar task no Prisma:", e);
    }
  }

  initMemoryStore();
  const before = memoryStore.tasks.length;
  memoryStore.tasks = memoryStore.tasks.filter((t) => t.id !== id);
  return memoryStore.tasks.length < before;
}

// -------------------------------------------------------------
// EVENTS
// -------------------------------------------------------------
export async function getEvents(): Promise<Event[]> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const events = await prisma.event.findMany({
        include: { business: true },
        orderBy: { date: "asc" },
      });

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
      console.error("Erro ao obter eventos do Prisma:", e);
    }
  }

  initMemoryStore();
  return memoryStore.events;
}

export async function createEvent(data: {
  title: string;
  date: string;
  start_time?: string;
  end_time?: string;
  type?: string;
  business_id?: string | null;
}): Promise<Event> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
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

      return {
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
    } catch (e) {
      console.error("Erro ao criar evento no Prisma:", e);
    }
  }

  initMemoryStore();
  const business = data.business_id
    ? memoryStore.businesses.find((b) => b.id === data.business_id) ?? null
    : null;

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

  memoryStore.events.push(newEvent);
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
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const updated = await prisma.event.update({
        where: { id },
        data: {
          title: data.title,
          date: data.date ? new Date(data.date) : undefined,
          start_time: data.start_time,
          end_time: data.end_time,
          type: data.type,
          business_id: data.business_id === null ? null : data.business_id,
        },
        include: { business: true },
      });

      return {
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
    } catch (e) {
      console.error("Erro ao atualizar evento no Prisma:", e);
    }
  }

  initMemoryStore();
  const index = memoryStore.events.findIndex((e) => e.id === id);
  if (index === -1) return null;

  const current = memoryStore.events[index];
  const updated: Event = {
    ...current,
    ...data,
  };
  if (data.business_id !== undefined) {
    updated.business = data.business_id
      ? memoryStore.businesses.find((b) => b.id === data.business_id) ?? null
      : null;
  }
  memoryStore.events[index] = updated;
  return updated;
}

export async function deleteEvent(id: string): Promise<boolean> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      await prisma.event.delete({ where: { id } });
      return true;
    } catch (e) {
      console.error("Erro ao apagar evento no Prisma:", e);
    }
  }

  initMemoryStore();
  const before = memoryStore.events.length;
  memoryStore.events = memoryStore.events.filter((e) => e.id !== id);
  return memoryStore.events.length < before;
}

// -------------------------------------------------------------
// NOTES
// -------------------------------------------------------------
export async function getNotes(options?: {
  business_id?: string | null;
  search?: string;
}): Promise<Note[]> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const where: {
        business_id?: string | null;
        OR?: Array<{ title?: { contains: string; mode: "insensitive" }; content?: { contains: string; mode: "insensitive" }; searchable_index?: { contains: string; mode: "insensitive" } }>;
      } = {};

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
      console.error("Erro ao obter notas do Prisma:", e);
    }
  }

  initMemoryStore();
  let list = memoryStore.notes;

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

  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const created = await prisma.note.create({
        data: {
          title: data.title || "Sem título",
          content: data.content,
          business_id: data.business_id ?? null,
          searchable_index,
        },
        include: { business: true },
      });

      return {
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
    } catch (e) {
      console.error("Erro ao criar nota no Prisma:", e);
    }
  }

  initMemoryStore();
  const business = data.business_id
    ? memoryStore.businesses.find((b) => b.id === data.business_id) ?? null
    : null;

  const now = new Date().toISOString();
  const newNote: Note = {
    id: `note-${Date.now()}`,
    title: data.title || "Sem título",
    content: data.content,
    business_id: data.business_id ?? null,
    business,
    searchable_index,
    created_at: now,
    updated_at: now,
  };

  memoryStore.notes.unshift(newNote);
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
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      const updatePayload: Record<string, unknown> = { ...data };
      if (data.title || data.content) {
        const existing = await prisma.note.findUnique({ where: { id } });
        const finalTitle = data.title ?? existing?.title ?? "";
        const finalContent = data.content ?? existing?.content ?? "";
        updatePayload.searchable_index = `${finalTitle} ${finalContent}`.replace(/[#*`\n_-]/g, " ");
      }

      const updated = await prisma.note.update({
        where: { id },
        data: updatePayload,
        include: { business: true },
      });

      return {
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
    } catch (e) {
      console.error("Erro ao atualizar nota no Prisma:", e);
    }
  }

  initMemoryStore();
  const index = memoryStore.notes.findIndex((n) => n.id === id);
  if (index === -1) return null;

  const current = memoryStore.notes[index];
  const finalTitle = data.title ?? current.title;
  const finalContent = data.content ?? current.content;
  const searchable_index = `${finalTitle} ${finalContent}`.replace(/[#*`\n_-]/g, " ");

  const updated: Note = {
    ...current,
    ...data,
    searchable_index,
    updated_at: new Date().toISOString(),
  };

  if (data.business_id !== undefined) {
    updated.business = data.business_id
      ? memoryStore.businesses.find((b) => b.id === data.business_id) ?? null
      : null;
  }

  memoryStore.notes[index] = updated;
  return updated;
}

export async function deleteNote(id: string): Promise<boolean> {
  const isLive = await checkDatabaseConnection();
  if (isLive) {
    try {
      await prisma.note.delete({ where: { id } });
      return true;
    } catch (e) {
      console.error("Erro ao apagar nota no Prisma:", e);
    }
  }

  initMemoryStore();
  const before = memoryStore.notes.length;
  memoryStore.notes = memoryStore.notes.filter((n) => n.id !== id);
  return memoryStore.notes.length < before;
}
