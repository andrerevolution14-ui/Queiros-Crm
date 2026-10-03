import { isToday, isTomorrow, format, addDays, addWeeks, addMonths } from "date-fns";
import { pt } from "date-fns/locale";

export interface EventLike {
  id?: string;
  title: string;
  date: string | Date;
  start_time?: string | null;
  end_time?: string | null;
  type?: string;
  recurrence?: string | null;
  recurrence_id?: string | null;
  business_id?: string | null;
  business?: any;
  [key: string]: any;
}

/**
 * Retorna true se a reunião/evento já passou.
 * Uma reunião é considerada passada se:
 * 1. A sua data de calendário for anterior ao dia de hoje (00:00).
 * 2. Se for hoje e tiver end_time (ou start_time), e esse horário já tiver passado.
 * 3. Se for hoje sem horário (todo o dia), expira apenas no fim do dia (23:59:59).
 */
export function isEventPassed(evt: EventLike): boolean {
  if (!evt?.date) return false;
  try {
    const d = new Date(evt.date);
    if (isNaN(d.getTime())) return false;
    const now = new Date();

    const timeStr = evt.end_time || evt.start_time;
    if (timeStr && typeof timeStr === "string" && timeStr.includes(":")) {
      const [hStr, mStr] = timeStr.split(":");
      const h = parseInt(hStr, 10);
      const m = parseInt(mStr, 10);
      const evtDateTime = new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate(),
        isNaN(h) ? 23 : h,
        isNaN(m) ? 59 : m,
        0
      );
      return evtDateTime.getTime() <= now.getTime();
    }

    // Evento de todo o dia: expira às 23:59:59 do respetivo dia
    const endOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    return endOfDay.getTime() <= now.getTime();
  } catch {
    return false;
  }
}

/**
 * Filtra apenas reuniões e eventos futuros (não passados), ordenados por data e hora.
 */
export function getUpcomingEvents<T extends EventLike>(events: T[]): T[] {
  if (!Array.isArray(events)) return [];
  return events
    .filter((e) => !isEventPassed(e))
    .sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (timeA !== timeB) return timeA - timeB;
      const startA = a.start_time || "00:00";
      const startB = b.start_time || "00:00";
      return startA.localeCompare(startB);
    });
}

/**
 * Para a Agenda Executiva e painéis de aviso:
 * Filtra eventos futuros e, para séries recorrentes (semanais/mensais),
 * inclui APENAS a próxima ocorrência imediata (1x por semana),
 * evitando encher o painel com 8 ou 10 instâncias futuras da mesma atividade.
 */
export function getAgendaUpcomingEvents<T extends EventLike>(
  events: T[],
  options?: { onlyToday?: boolean; maxDaysAhead?: number }
): T[] {
  const upcoming = getUpcomingEvents(events);
  const seenSeries = new Set<string>();
  const deduplicated: T[] = [];
  const now = new Date();

  for (const evt of upcoming) {
    const d = new Date(evt.date);
    if (isNaN(d.getTime())) continue;

    // Se o utilizador configurou para ver apenas no dia específico (Hoje)
    if (options?.onlyToday && !isToday(d)) {
      continue;
    }

    // Se houver janela máxima de dias (ex: 7 dias)
    if (options?.maxDaysAhead) {
      const diffTime = d.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > options.maxDaysAhead) {
        continue;
      }
    }

    // Chave da série recorrente: recurrence_id ou combinação título + horário
    const isRecurring = Boolean(
      evt.recurrence_id ||
      (evt.recurrence && evt.recurrence !== "NONE")
    );

    if (isRecurring) {
      const seriesKey = evt.recurrence_id
        ? `rec_id:${evt.recurrence_id}`
        : `rec_title:${(evt.title || "").trim().toLowerCase()}_${evt.start_time || ""}`;

      if (seenSeries.has(seriesKey)) {
        // Ignora ocorrências futuras distantes — mostra apenas a mais próxima!
        continue;
      }
      seenSeries.add(seriesKey);
    }

    deduplicated.push(evt);
  }

  return deduplicated;
}

/**
 * Calcula a hora final automática ("até") garantindo no mínimo 1 hora de duração
 * a partir da hora de início indicada (ex: 15:00 -> 16:00).
 */
export function getAutoEndTime(newStart: string, currentEnd?: string): string {
  if (!newStart || !newStart.includes(":")) return currentEnd || "";
  const [shStr, smStr] = newStart.split(":");
  const sh = parseInt(shStr, 10);
  const sm = parseInt(smStr, 10);
  if (isNaN(sh) || isNaN(sm)) return currentEnd || "";

  const startMinutes = sh * 60 + sm;
  const minEndMinutes = startMinutes + 60; // No mínimo uma hora depois

  let currentEndMinutes = -1;
  if (currentEnd && currentEnd.includes(":")) {
    const [ehStr, emStr] = currentEnd.split(":");
    const eh = parseInt(ehStr, 10);
    const em = parseInt(emStr, 10);
    if (!isNaN(eh) && !isNaN(em)) {
      currentEndMinutes = eh * 60 + em;
    }
  }

  // Se a hora de fim for vazia, inválida ou inferior ao mínimo de 1 hora após o início
  if (currentEndMinutes === -1 || currentEndMinutes < minEndMinutes) {
    if (minEndMinutes >= 24 * 60) {
      return "23:59";
    }
    const endH = Math.floor(minEndMinutes / 60);
    const endM = minEndMinutes % 60;
    return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
  }

  return currentEnd || "";
}

export interface RecurrenceConfig {
  type: string; // "NONE" | "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY"
  count?: number;
  until?: string | Date | null;
}

/**
 * Gera as datas das ocorrências com base na regra de recorrência
 */
export function generateRecurrenceDates(
  startDateStr: string | Date,
  config: RecurrenceConfig
): Date[] {
  const start = typeof startDateStr === "string" ? new Date(startDateStr) : startDateStr;
  if (!config || !config.type || config.type === "NONE") return [start];

  const dates: Date[] = [start];
  const maxOccurrences = config.count && config.count > 0 ? Math.min(config.count, 104) : 12;
  const untilDate = config.until ? new Date(config.until) : null;

  for (let i = 1; i < maxOccurrences; i++) {
    let nextDate: Date;
    switch (config.type) {
      case "DAILY":
        nextDate = addDays(start, i);
        break;
      case "WEEKLY":
        nextDate = addWeeks(start, i);
        break;
      case "BIWEEKLY":
        nextDate = addWeeks(start, i * 2);
        break;
      case "MONTHLY":
        nextDate = addMonths(start, i);
        break;
      default:
        nextDate = addWeeks(start, i);
    }

    if (untilDate && nextDate.getTime() > untilDate.getTime()) {
      break;
    }

    dates.push(nextDate);
  }

  return dates;
}

/**
 * Retorna uma descrição em português da recorrência (ex: "Todas as quartas-feiras")
 */
export function getRecurrenceHumanLabel(
  recurrenceType?: string | null,
  date?: string | Date
): string | null {
  if (!recurrenceType || recurrenceType === "NONE") return null;

  const d = date ? (typeof date === "string" ? new Date(date) : date) : new Date();
  const dayName = format(d, "EEEE", { locale: pt });
  const dayOfMonth = format(d, "d");

  switch (recurrenceType) {
    case "WEEKLY":
      return `Todas as semanas (${dayName})`;
    case "BIWEEKLY":
      return `A cada 2 semanas (${dayName})`;
    case "MONTHLY":
      return `Todos os meses (dia ${dayOfMonth})`;
    case "DAILY":
      return "Todos os dias";
    default:
      return recurrenceType;
  }
}

