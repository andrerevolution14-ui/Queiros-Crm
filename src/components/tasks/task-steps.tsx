"use client";

import { useState, useRef } from "react";
import { Check, ChevronRight, CornerDownRight, ListTree, Plus, Trash2, Flag, Hourglass } from "lucide-react";
import type { Task } from "@/lib/types";
import { useCRM } from "@/components/layout/crm-shell";
import { getStepProgress } from "@/lib/task-steps";
import { cn } from "@/lib/utils";

const MAX_DEPTH = 4;

// ─────────────────────────────────────────────────────────────
// Barra de progresso em vidro
// ─────────────────────────────────────────────────────────────
export function GlassProgress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("glass-track h-2 w-full", className)}>
      <div className="glass-fill h-full" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Resumo compacto para listas: "2/5 passos · Próximo: X"
// ─────────────────────────────────────────────────────────────
export function StepProgressPill({ task, className }: { task: Task; className?: string }) {
  const { getSubtasks } = useCRM();
  const p = getStepProgress(task.id, getSubtasks);
  if (p.total === 0) return null;
  const allDone = p.done === p.total;

  return (
    <div className={cn("mt-2 space-y-1.5", className)}>
      <div className="flex items-center gap-2">
        <GlassProgress value={p.percentage} className="h-1.5 flex-1" />
        <span className="text-[10.5px] font-extrabold text-teal-700 tabular-nums shrink-0">
          {p.done}/{p.total}
        </span>
      </div>
      {allDone ? (
        <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
          <Check className="w-3 h-3" /> Todos os passos feitos — falta só fechar a tarefa
        </p>
      ) : p.nextPath.length > 0 ? (
        <p className="text-[11px] text-slate-600 flex items-center gap-1 min-w-0">
          <Flag className="w-3 h-3 text-teal-600 shrink-0" />
          <span className="font-semibold text-slate-500 shrink-0">Próximo:</span>
          <span className="font-bold text-slate-800 truncate">
            {p.nextPath.map((s) => s.title).join(" › ")}
          </span>
        </p>
      ) : null}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Painel completo de passos (dentro da tarefa)
// ─────────────────────────────────────────────────────────────
export function TaskStepsPanel({ task }: { task: Task }) {
  const { getSubtasks } = useCRM();
  const p = getStepProgress(task.id, getSubtasks);
  const allDone = p.total > 0 && p.done === p.total;

  return (
    <section className="glass-inset rounded-2xl p-4 space-y-3">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="glass-orb w-9 h-9 rounded-xl flex items-center justify-center text-teal-700">
            <ListTree className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-[13px] font-extrabold text-slate-900">Passos da tarefa</h3>
            <p className="text-[11px] text-slate-500">
              {p.total === 0
                ? "Divide esta tarefa em etapas para saberes sempre onde estás."
                : allDone
                ? "Todos os passos feitos"
                : `Etapa ${p.currentStep} de ${p.total}`}
            </p>
          </div>
        </div>
        {p.total > 0 && (
          <span className="text-lg font-black text-teal-700 tabular-nums">{p.percentage}%</span>
        )}
      </header>

      {p.total > 0 && <GlassProgress value={p.percentage} className="h-2.5" />}

      {!allDone && p.nextPath.length > 0 && (
        <div className="glass-chip rounded-xl px-3 py-2 text-[12px] flex items-center gap-2 min-w-0">
          <Flag className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span className="font-semibold text-slate-500 shrink-0">Próximo passo:</span>
          <span className="font-bold text-slate-900 truncate">{p.nextPath.map((s) => s.title).join(" › ")}</span>
        </div>
      )}

      <StepList parent={task} depth={0} />
    </section>
  );
}

function StepList({ parent, depth }: { parent: Task; depth: number }) {
  const { getSubtasks, addSubtask } = useCRM();
  const steps = getSubtasks(parent.id);

  return (
    <div className={cn("space-y-1.5", depth > 0 && "pl-5 border-l border-slate-200 dark:border-slate-700 ml-3")}>
      {steps.map((s, i) => (
        <StepRow key={s.id} step={s} index={i + 1} depth={depth} />
      ))}
      <AddStepInput
        placeholder={depth === 0 ? "Adicionar passo… (Enter)" : "Adicionar sub-passo… (Enter)"}
        disabled={parent.id.startsWith("temp-")}
        onAdd={(title) => addSubtask(parent, title)}
      />
    </div>
  );
}

function StepRow({ step, index, depth }: { step: Task; index: number; depth: number }) {
  const { getSubtasks, toggleTask, deleteTask, renameTask, setTaskWaiting } = useCRM();
  const children = getSubtasks(step.id);
  const [open, setOpen] = useState(children.some((c) => c.status !== "DONE"));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(step.title);
  const isDone = step.status === "DONE";
  const isTemp = step.id.startsWith("temp-");
  const sub = children.length > 0 ? getStepProgress(step.id, getSubtasks) : null;
  const canNest = depth < MAX_DEPTH - 1;

  const commit = () => {
    setEditing(false);
    if (draft.trim() && draft.trim() !== step.title) renameTask(step, draft);
    else setDraft(step.title);
  };

  return (
    <div>
      <div
        className={cn(
          "group/step glass-row rounded-xl flex items-center gap-2 pl-1.5 pr-1 py-1 transition-all",
          isDone && "opacity-60"
        )}
      >
        <button
          type="button"
          disabled={isTemp}
          onClick={() => toggleTask(step)}
          className={cn(
            "w-7 h-7 shrink-0 rounded-full flex items-center justify-center transition-all cursor-pointer",
            isDone ? "glass-check-on text-white" : "glass-check text-transparent hover:text-slate-400"
          )}
          title={isDone ? "Marcar como por fazer" : "Marcar como feito"}
        >
          <Check className="w-3.5 h-3.5" strokeWidth={3} />
        </button>

        <span className="text-[10px] font-black text-slate-400 tabular-nums w-4 shrink-0 text-center">{index}</span>

        <div className="flex-1 min-w-0">
          {editing ? (
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") {
                  setDraft(step.title);
                  setEditing(false);
                }
              }}
              className="w-full bg-white/70 rounded-lg px-2 py-1 text-[13px] font-semibold text-slate-900 outline-none ring-2 ring-teal-600/30"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isTemp) return;
                setDraft(step.title);
                setEditing(true);
              }}
              className={cn(
                "w-full text-left text-[13px] font-semibold text-slate-800 truncate py-1 cursor-text",
                isDone && "line-through text-slate-400 font-medium"
              )}
              title="Clica para editar"
            >
              {step.title}
            </button>
          )}
        </div>

        {step.waiting_since && !isDone && (
          <span
            className="hidden sm:inline-flex items-center gap-1 max-w-[180px] px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-violet-50 text-violet-800 border border-violet-200 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30 shrink-0"
            title={`À espera${step.waiting_for ? ` de ${step.waiting_for}` : ""}`}
          >
            <Hourglass className="w-3 h-3 shrink-0" />
            <span className="truncate">{step.waiting_for || "À espera"}</span>
          </span>
        )}

        {!isDone && (
          <button
            type="button"
            disabled={isTemp}
            onClick={() => {
              if (step.waiting_since) {
                setTaskWaiting(step, false);
              } else {
                const who = window.prompt("De quem / de quê estás à espera? (opcional)", "");
                if (who !== null) setTaskWaiting(step, who);
              }
            }}
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer shrink-0",
              step.waiting_since
                ? "text-violet-600 hover:bg-violet-50"
                : "text-slate-300 hover:text-violet-600 hover:bg-violet-50 opacity-0 group-hover/step:opacity-100 focus:opacity-100 max-sm:opacity-100"
            )}
            title={step.waiting_since ? "Já chegou (deixa de estar à espera)" : "Marcar como à espera de alguém"}
          >
            <Hourglass className="w-3.5 h-3.5" />
          </button>
        )}

        {sub && (
          <span className="glass-chip rounded-full px-2 py-0.5 text-[10px] font-extrabold text-teal-700 tabular-nums shrink-0">
            {sub.done}/{sub.total}
          </span>
        )}

        {canNest && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className={cn(
              "h-7 px-1.5 rounded-lg flex items-center gap-1 text-[10.5px] font-bold text-slate-500 hover:text-teal-700 hover:bg-white/60 transition-colors cursor-pointer shrink-0",
              children.length === 0 && "opacity-0 group-hover/step:opacity-100 focus:opacity-100 max-sm:opacity-100"
            )}
            title={children.length > 0 ? "Mostrar sub-passos" : "Dividir em sub-passos"}
          >
            {children.length > 0 ? (
              <ChevronRight className={cn("w-4 h-4 transition-transform", open && "rotate-90")} />
            ) : (
              <>
                <CornerDownRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sub-passos</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          disabled={isTemp}
          onClick={() => {
            const extra = children.length > 0 ? ` e os seus ${children.length} sub-passos` : "";
            if (confirm(`Eliminar o passo "${step.title}"${extra}?`)) deleteTask(step.id);
          }}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50/70 opacity-0 group-hover/step:opacity-100 focus:opacity-100 max-sm:opacity-100 transition-all cursor-pointer shrink-0"
          title="Eliminar passo"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {canNest && open && (
        <div className="mt-1.5">
          <StepList parent={step} depth={depth + 1} />
        </div>
      )}
    </div>
  );
}

function AddStepInput({
  onAdd,
  placeholder,
  disabled,
}: {
  onAdd: (title: string) => void | Promise<void>;
  placeholder: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  const submit = () => {
    const v = value.trim();
    if (!v) return;
    onAdd(v);
    setValue("");
    ref.current?.focus();
  };

  return (
    <div className="flex items-center gap-2 rounded-xl px-2 py-1 border border-dashed border-slate-300 dark:border-slate-600 bg-transparent focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:border-teal-600 transition-colors">
      <Plus className="w-4 h-4 text-teal-600 shrink-0" />
      <input
        ref={ref}
        disabled={disabled}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={disabled ? "A guardar a tarefa…" : placeholder}
        className="flex-1 bg-transparent! border-0! outline-none text-[13px] font-medium text-slate-800 placeholder:text-slate-400 py-1.5 min-w-0"
      />
      {value.trim() && (
        <button
          type="button"
          onClick={submit}
          className="glass-btn-primary h-7 px-3 rounded-lg text-[11px] font-extrabold text-white cursor-pointer"
        >
          Adicionar
        </button>
      )}
    </div>
  );
}
