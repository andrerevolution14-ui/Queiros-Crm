import type { Task } from "./types";

export type GetSubtasks = (parentId: string) => Task[];

export interface StepProgress {
  /** Nº de passos diretos */
  total: number;
  /** Nº de passos diretos feitos */
  done: number;
  /** 0–100 */
  percentage: number;
  /** Caminho até ao próximo passo por fazer (ex: ["Fazer VSLs", "Arranjar câmara"]) */
  nextPath: Task[];
  /** Posição do passo atual (1-based) — "Etapa 3 de 7" */
  currentStep: number;
}

/** Progresso de uma tarefa com base nos seus passos (subtarefas). */
export function getStepProgress(taskId: string, getSubtasks: GetSubtasks, maxDepth = 6): StepProgress {
  const steps = getSubtasks(taskId);
  const total = steps.length;
  const done = steps.filter((s) => s.status === "DONE").length;
  const percentage = total === 0 ? 0 : Math.round((done / total) * 100);

  const nextPath: Task[] = [];
  let level = steps;
  const seen = new Set<string>([taskId]);
  for (let depth = 0; depth < maxDepth; depth++) {
    const next = level.find((s) => s.status !== "DONE" && !seen.has(s.id));
    if (!next) break;
    nextPath.push(next);
    seen.add(next.id);
    level = getSubtasks(next.id);
  }

  const firstOpenIndex = steps.findIndex((s) => s.status !== "DONE");
  const currentStep = total === 0 ? 0 : firstOpenIndex === -1 ? total : firstOpenIndex + 1;

  return { total, done, percentage, nextPath, currentStep };
}
