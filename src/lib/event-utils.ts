import { isToday, isTomorrow, format } from "date-fns";
import { pt } from "date-fns/locale";

export interface EventLike {
  id?: string;
  title: string;
  date: string | Date;
  start_time?: string | null;
  end_time?: string | null;
  type?: string;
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

