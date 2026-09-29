import { Task, WeeklyProgress } from "./types";
import { PRIORITY_WEIGHTS } from "./constants";
import { startOfWeek, endOfWeek, isWithinInterval, isToday, isBefore, startOfDay } from "date-fns";

/**
 * Ordena tarefas estritamente por Prioridade (Urgente -> Alta -> Média -> Baixa)
 * e desempatando pela Data Limite mais próxima.
 * Tarefas sem data limite ficam no fim do seu grupo de prioridade.
 */
export function sortTasksByPriorityAndDueDate(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    // 1. Prioridade (descendente: URGENT > HIGH > MEDIUM > LOW)
    const weightA = PRIORITY_WEIGHTS[a.priority] ?? 0;
    const weightB = PRIORITY_WEIGHTS[b.priority] ?? 0;

    if (weightA !== weightB) {
      return weightB - weightA;
    }

    // 2. Data Limite (ascendente: datas mais próximas primeiro)
    const timeA = a.due_date ? new Date(a.due_date).getTime() : null;
    const timeB = b.due_date ? new Date(b.due_date).getTime() : null;

    if (timeA !== null && timeB !== null) {
      if (timeA !== timeB) {
        return timeA - timeB;
      }
    } else if (timeA !== null && timeB === null) {
      return -1; // Com data vem primeiro
    } else if (timeA === null && timeB !== null) {
      return 1;
    }

    // 3. Critério de desempate final: data de criação mais recente
    const createdA = new Date(a.created_at).getTime();
    const createdB = new Date(b.created_at).getTime();
    return createdB - createdA;
  });
}

/**
 * Calcula o progresso semanal de tarefas e métricas de desempenho estilo RPG/gamificação sutil.
 * Permite passar uma data de referência (padrão é hoje).
 */
export function calculateWeeklyProgress(
  tasks: Task[],
  referenceDate: Date = new Date()
): WeeklyProgress {
  if (!tasks || tasks.length === 0) {
    return {
      total: 0,
      completed: 0,
      inProgress: 0,
      percentage: 0,
      urgentsRemaining: 0,
      streakDays: 0,
      xpPoints: 0,
      level: 1,
    };
  }

  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 }); // Segunda-feira
  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 1 });

  // Tarefas relevantes para a semana corrente:
  // Se tem due_date nesta semana, OU se foi concluída esta semana, OU tarefas ativas (TODO / IN_PROGRESS)
  const weekTasks = tasks.filter((t) => {
    // Se está concluída, verificar se foi atualizada nesta semana
    if (t.status === "DONE") {
      const updated = new Date(t.updated_at || t.created_at);
      return isWithinInterval(updated, { start: weekStart, end: weekEnd });
    }

    // Se tem data limite nesta semana
    if (t.due_date) {
      const due = new Date(t.due_date);
      return isWithinInterval(due, { start: weekStart, end: weekEnd });
    }

    // Tarefas ativas abertas entram no total de foco semanal
    return true;
  });

  const total = weekTasks.length;
  const completed = weekTasks.filter((t) => t.status === "DONE").length;
  const inProgress = weekTasks.filter((t) => t.status === "IN_PROGRESS").length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  const urgentsRemaining = weekTasks.filter(
    (t) => (t.priority === "URGENT" || t.priority === "HIGH") && t.status !== "DONE"
  ).length;

  // Cálculo de XP sutil por tarefas concluídas
  let xpPoints = 0;
  for (const t of weekTasks) {
    if (t.status === "DONE") {
      if (t.priority === "URGENT") xpPoints += 120;
      else if (t.priority === "HIGH") xpPoints += 80;
      else if (t.priority === "MEDIUM") xpPoints += 45;
      else xpPoints += 25;
    }
  }

  // Nível baseado em XP (a cada 250 XP sobe um nível de produtividade)
  const level = Math.max(1, Math.floor(xpPoints / 250) + 1);

  return {
    total,
    completed,
    inProgress,
    percentage,
    urgentsRemaining,
    streakDays: completed > 0 ? Math.min(completed, 7) : 0,
    xpPoints,
    level,
  };
}

/**
 * Verifica se a data limite é hoje
 */
export function isTaskDueToday(dueDate?: string | Date | null): boolean {
  if (!dueDate) return false;
  return isToday(new Date(dueDate));
}

/**
 * Verifica se a data limite já passou e a tarefa está atrasada
 */
export function isTaskOverdue(dueDate?: string | Date | null, status?: string): boolean {
  if (!dueDate || status === "DONE") return false;
  const today = startOfDay(new Date());
  const due = startOfDay(new Date(dueDate));
  return isBefore(due, today);
}
