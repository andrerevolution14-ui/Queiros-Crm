"use client";

import { Task, Business } from "@/lib/types";
import { PRIORITY_STYLES } from "@/lib/constants";
import { isTaskDueToday, isTaskOverdue } from "@/lib/task-utils";
import { format, isTomorrow } from "date-fns";
import { pt } from "date-fns/locale";
import {
  CheckCircle2,
  Circle,
  Plus,
  ArrowUpRight,
  Clock,
  AlertCircle,
  Building2,
  HardHat,
  Home,
  RefreshCw,
  Handshake,
  Sun,
  MoreHorizontal,
  Trash2,
  Edit2,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface BusinessTaskBlocksProps {
  businesses: Business[];
  tasks: Task[];
  onToggleTaskStatus: (task: Task) => void;
  onOpenNewTaskModal: (businessId: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
}

const BUSINESS_ICONS: Record<string, React.ElementType> = {
  Mediação: Handshake,
  Mediacao: Handshake,
  Wholetailing: Handshake,
  Construção: HardHat,
  Promoção: Building2,
  Fix: Home,
  Renováveis: Sun,
};

function getBusinessIcon(name: string) {
  for (const [key, icon] of Object.entries(BUSINESS_ICONS)) {
    if (name.includes(key)) return icon;
  }
  return Building2;
}

function formatDueDate(dateStr?: string | Date | null) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (isTaskDueToday(date)) return { text: "Hoje", isToday: true, isOverdue: false };
  if (isTomorrow(date)) return { text: "Amanhã", isToday: false, isOverdue: false };
  const overdue = isTaskOverdue(date);
  return { text: format(date, "dd MMM", { locale: pt }), isToday: false, isOverdue: overdue };
}

export function BusinessTaskBlocks({
  businesses,
  tasks,
  onToggleTaskStatus,
  onOpenNewTaskModal,
  onEditTask,
  onDeleteTask,
}: BusinessTaskBlocksProps) {
  const [activeMenuTaskId, setActiveMenuTaskId] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className="w-1 h-5 rounded-full"
            style={{ background: "linear-gradient(180deg, #8b5e3c, #c49a6c)" }}
          />
          <h2
            className="text-[15px] font-bold"
            style={{ color: "#1c1612", letterSpacing: "-0.02em" }}
          >
            Os Meus Negócios
          </h2>
        </div>
        <span className="text-[12px] font-medium hidden sm:block" style={{ color: "#9c8e82" }}>
          {businesses.length} negócios · Clique no círculo para marcar feita
        </span>
      </div>

      {/* Business grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {businesses.map((biz) => {
          const BizIcon = getBusinessIcon(biz.name);
          const bizTasks = tasks.filter((t) => t.business_id === biz.id);
          const doneTasks = bizTasks.filter((t) => t.status === "DONE");
          const pendingTasks = bizTasks.filter((t) => t.status !== "DONE");
          const totalCount = bizTasks.length;
          const pct = totalCount > 0 ? Math.round((doneTasks.length / totalCount) * 100) : 0;

          return (
            <div
              key={biz.id}
              className="rounded-2xl flex flex-col overflow-hidden transition-all hover:-translate-y-0.5"
              style={{
                background: "#ffffff",
                border: "1px solid #e8e0d4",
                boxShadow: "0 1px 4px rgba(60,40,20,0.06)",
              }}
            >
              {/* Color accent bar */}
              <div className="h-0.5 w-full" style={{ background: biz.color_code }} />

              {/* Card header */}
              <div className="px-5 pt-4 pb-3 border-b" style={{ borderColor: "#f0ebe3" }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: `${biz.color_code}12`,
                        border: `1.5px solid ${biz.color_code}30`,
                      }}
                    >
                      <BizIcon className="w-4 h-4" style={{ color: biz.color_code }} />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/businesses/${biz.id}`}
                        className="block text-[14px] font-bold truncate transition-colors"
                        style={{ color: "#1c1612" }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = "#8b5e3c")}
                        onMouseLeave={(e) => (e.currentTarget.style.color = "#1c1612")}
                      >
                        {biz.name}
                      </Link>
                      <p className="text-[11px] line-clamp-1 mt-0.5" style={{ color: "#9c8e82" }}>
                        {biz.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onOpenNewTaskModal(biz.id)}
                      className="h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
                      style={{
                        color: "#6b5e52",
                        background: "#f5f2ee",
                        border: "1px solid #e8e0d4",
                      }}
                    >
                      <Plus className="w-3 h-3" style={{ color: "#8b5e3c" }} />
                      <span>Tarefa</span>
                    </button>
                    <Link
                      href={`/businesses/${biz.id}`}
                      className="h-7 w-7 rounded-lg flex items-center justify-center transition-colors"
                      style={{
                        color: "#8b5e3c",
                        background: "#fdf7f0",
                        border: "1px solid #edddc8",
                      }}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Progress */}
                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span style={{ color: "#9c8e82" }}>
                      {doneTasks.length} de {totalCount} tarefas concluídas
                    </span>
                    <span className="font-bold font-mono" style={{ color: "#8b5e3c" }}>
                      {pct}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ background: "#f0ece6" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.max(pct, totalCount === 0 ? 0 : 2)}%`,
                        background:
                          pct === 100
                            ? "#2d7a4a"
                            : biz.color_code,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Tasks list */}
              <div className="px-4 py-3 flex-1">
                <div
                  className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-2.5"
                  style={{ color: "#c8bfb5" }}
                >
                  <span>
                    {pendingTasks.length > 0
                      ? `${pendingTasks.length} por fazer`
                      : "Sem tarefas pendentes"}
                  </span>
                  {doneTasks.length > 0 && (
                    <span style={{ color: "#2d7a4a" }}>{doneTasks.length} feitas</span>
                  )}
                </div>

                {bizTasks.length === 0 ? (
                  <div
                    className="py-8 text-center rounded-xl"
                    style={{ background: "#fdf9f6" }}
                  >
                    <p className="text-[12px]" style={{ color: "#c8bfb5" }}>
                      Sem tarefas. Clique em{" "}
                      <button
                        onClick={() => onOpenNewTaskModal(biz.id)}
                        className="font-semibold transition-colors"
                        style={{ color: "#8b5e3c" }}
                      >
                        + Tarefa
                      </button>{" "}
                      para adicionar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                    {bizTasks.map((task) => {
                      const isDone = task.status === "DONE";
                      const priorityStyle = PRIORITY_STYLES[task.priority];
                      const dueInfo = formatDueDate(task.due_date);

                      return (
                        <div
                          key={task.id}
                          className={cn(
                            "group/task flex items-center gap-2.5 p-2.5 rounded-xl transition-all",
                            isDone
                              ? "opacity-50"
                              : "hover:bg-[#fdf9f6]"
                          )}
                          style={{
                            border: isDone ? "1px solid #f0ebe3" : "1px solid #f0ebe3",
                            background: isDone ? "transparent" : "#fdfcfa",
                          }}
                        >
                          {/* Check button */}
                          <button
                            onClick={() => onToggleTaskStatus(task)}
                            className="shrink-0 transition-all"
                            title={isDone ? "Marcar como Não Feita" : "Marcar como Feita"}
                          >
                            {isDone ? (
                              <CheckCircle2
                                className="w-4 h-4"
                                style={{ color: "#2d7a4a", fill: "#dcfce7" }}
                              />
                            ) : (
                              <Circle
                                className="w-4 h-4 group-hover/task:text-[#8b5e3c] transition-colors"
                                style={{ color: "#d1c4b8" }}
                              />
                            )}
                          </button>

                          {/* Title & description */}
                          <div className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "text-[12.5px] font-semibold block leading-snug",
                                isDone && "line-through"
                              )}
                              style={{ color: isDone ? "#c8bfb5" : "#1c1612" }}
                            >
                              {task.title}
                            </span>
                            {task.description && !isDone && (
                              <p
                                className="text-[11px] line-clamp-1 mt-0.5"
                                style={{ color: "#9c8e82" }}
                              >
                                {task.description}
                              </p>
                            )}
                          </div>

                          {/* Priority + Due + Menu */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Priority badge */}
                            <span
                              className={cn(
                                "px-1.5 py-0.5 rounded text-[9px] font-bold",
                                priorityStyle.badge
                              )}
                            >
                              {priorityStyle.label}
                            </span>

                            {/* Due date */}
                            {dueInfo && !isDone && (
                              <span
                                className="flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                style={
                                  dueInfo.isOverdue
                                    ? {
                                        background: "#fef2f2",
                                        color: "#b83030",
                                        border: "1px solid #fca5a5",
                                      }
                                    : dueInfo.isToday
                                    ? {
                                        background: "#fffbeb",
                                        color: "#92400e",
                                        border: "1px solid #fcd34d",
                                      }
                                    : {
                                        background: "#f5f2ee",
                                        color: "#9c8e82",
                                        border: "1px solid #e8e0d4",
                                      }
                                }
                              >
                                {dueInfo.isOverdue ? (
                                  <AlertCircle className="w-2.5 h-2.5" />
                                ) : (
                                  <Clock className="w-2.5 h-2.5" />
                                )}
                                <span>{dueInfo.text}</span>
                              </span>
                            )}

                            {/* Action menu */}
                            <div className="relative">
                              <button
                                onClick={() =>
                                  setActiveMenuTaskId(
                                    activeMenuTaskId === task.id ? null : task.id
                                  )
                                }
                                className="p-1 rounded-lg opacity-0 group-hover/task:opacity-100 transition-opacity"
                                style={{ color: "#9c8e82" }}
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>

                              {activeMenuTaskId === task.id && (
                                <div
                                  className="absolute right-0 top-7 z-30 w-28 rounded-xl py-1 shadow-xl"
                                  style={{
                                    background: "#ffffff",
                                    border: "1px solid #e8e0d4",
                                    boxShadow: "0 8px 24px rgba(60,40,20,0.12)",
                                  }}
                                >
                                  <button
                                    onClick={() => {
                                      setActiveMenuTaskId(null);
                                      onEditTask(task);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-1.5 transition-colors hover:bg-[#fdf7f0]"
                                    style={{ color: "#1c1612" }}
                                  >
                                    <Edit2 className="w-3 h-3" style={{ color: "#8b5e3c" }} />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setActiveMenuTaskId(null);
                                      onDeleteTask(task.id);
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-[12px] flex items-center gap-1.5 transition-colors hover:bg-red-50"
                                    style={{ color: "#b83030" }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Eliminar</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
