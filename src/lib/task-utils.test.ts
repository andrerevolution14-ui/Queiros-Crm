import { describe, it, expect } from "vitest";
import { sortTasksByPriorityAndDueDate, calculateWeeklyProgress, isTaskOverdue } from "./task-utils";
import { Task } from "./types";

describe("sortTasksByPriorityAndDueDate", () => {
  it("deve ordenar estritamente por prioridade: URGENT > HIGH > MEDIUM > LOW", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Tarefa Média",
        priority: "MEDIUM",
        status: "TODO",
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "2",
        title: "Tarefa Baixa",
        priority: "LOW",
        status: "TODO",
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "3",
        title: "Tarefa Urgente",
        priority: "URGENT",
        status: "TODO",
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "4",
        title: "Tarefa Alta",
        priority: "HIGH",
        status: "TODO",
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
    ];

    const sorted = sortTasksByPriorityAndDueDate(tasks);
    expect(sorted.map((t) => t.priority)).toEqual(["URGENT", "HIGH", "MEDIUM", "LOW"]);
  });

  it("deve desempatar tarefas de mesma prioridade pela data de vencimento mais próxima", () => {
    const tasks: Task[] = [
      {
        id: "1",
        title: "Urgente na próxima semana",
        priority: "URGENT",
        status: "TODO",
        due_date: new Date("2026-10-10"),
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "2",
        title: "Urgente sem data",
        priority: "URGENT",
        status: "TODO",
        due_date: null,
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "3",
        title: "Urgente amanhã",
        priority: "URGENT",
        status: "TODO",
        due_date: new Date("2026-09-29"),
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
    ];

    const sorted = sortTasksByPriorityAndDueDate(tasks);
    expect(sorted.map((t) => t.id)).toEqual(["3", "1", "2"]);
  });

  it("tarefas com data devem ter precedência sobre tarefas sem data dentro da mesma prioridade", () => {
    const tasks: Task[] = [
      {
        id: "no-date",
        title: "Alta sem data",
        priority: "HIGH",
        status: "TODO",
        due_date: null,
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
      {
        id: "with-date",
        title: "Alta com data",
        priority: "HIGH",
        status: "TODO",
        due_date: new Date("2026-10-01"),
        business_id: "biz-1",
        created_at: new Date("2026-09-01"),
        updated_at: new Date("2026-09-01"),
      },
    ];

    const sorted = sortTasksByPriorityAndDueDate(tasks);
    expect(sorted[0].id).toBe("with-date");
    expect(sorted[1].id).toBe("no-date");
  });
});

describe("calculateWeeklyProgress", () => {
  it("deve calcular corretamente a percentagem e métricas de progresso", () => {
    const refDate = new Date("2026-09-28T12:00:00Z"); // Segunda-feira
    const tasks: Task[] = [
      {
        id: "t1",
        title: "Concluída 1",
        priority: "URGENT",
        status: "DONE",
        due_date: new Date("2026-09-29"),
        business_id: "biz-1",
        created_at: new Date("2026-09-28"),
        updated_at: new Date("2026-09-28"),
      },
      {
        id: "t2",
        title: "Concluída 2",
        priority: "HIGH",
        status: "DONE",
        due_date: new Date("2026-09-30"),
        business_id: "biz-1",
        created_at: new Date("2026-09-28"),
        updated_at: new Date("2026-09-28"),
      },
      {
        id: "t3",
        title: "Em Progresso",
        priority: "MEDIUM",
        status: "IN_PROGRESS",
        due_date: new Date("2026-10-01"),
        business_id: "biz-1",
        created_at: new Date("2026-09-28"),
        updated_at: new Date("2026-09-28"),
      },
      {
        id: "t4",
        title: "A Fazer",
        priority: "LOW",
        status: "TODO",
        due_date: new Date("2026-10-02"),
        business_id: "biz-1",
        created_at: new Date("2026-09-28"),
        updated_at: new Date("2026-09-28"),
      },
    ];

    const progress = calculateWeeklyProgress(tasks, refDate);
    expect(progress.total).toBe(4);
    expect(progress.completed).toBe(2);
    expect(progress.inProgress).toBe(1);
    expect(progress.percentage).toBe(50);
    expect(progress.xpPoints).toBe(120 + 80); // URGENT (120) + HIGH (80) = 200 XP
  });

  it("deve retornar zeros quando lista estiver vazia", () => {
    const progress = calculateWeeklyProgress([]);
    expect(progress.total).toBe(0);
    expect(progress.completed).toBe(0);
    expect(progress.percentage).toBe(0);
    expect(progress.level).toBe(1);
  });
});

describe("isTaskOverdue", () => {
  it("deve identificar tarefa atrasada se data for anterior a hoje e não estiver concluída", () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    expect(isTaskOverdue(yesterday, "TODO")).toBe(true);
    expect(isTaskOverdue(yesterday, "DONE")).toBe(false); // Já feita, não está em atraso
  });

  it("não deve considerar atrasada se a data for futura", () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    expect(isTaskOverdue(future, "TODO")).toBe(false);
  });
});
