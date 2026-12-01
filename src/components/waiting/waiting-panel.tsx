"use client";

import { useEffect, useMemo, useState } from "react";
import { Hourglass, PackageCheck, Plus } from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import type { Task } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Dias desde que está à espera (0 = hoje). */
function daysWaiting(since?: string | Date | null, now?: Date | null): number | null {
  if (!since || !now) return null;
  const d = new Date(since);
  if (isNaN(d.getTime())) return null;
  const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

function ageLabel(days: number | null) {
  if (days === null) return "";
  if (days === 0) return "desde hoje";
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}

/** Relógio só no cliente (evita diferenças servidor/browser). */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setNow(new Date()), 0);
    const id = setInterval(() => setNow(new Date()), 60 * 60 * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, []);
  return now;
}

export function isWaiting(t: Task) {
  return Boolean(t.waiting_since) && t.status !== "DONE";
}

// ─────────────────────────────────────────────────────────────
// Etiqueta para as linhas de tarefas
// ─────────────────────────────────────────────────────────────
export function WaitingBadge({ task, className }: { task: Task; className?: string }) {
  const now = useNow();
  if (!isWaiting(task)) return null;
  const days = daysWaiting(task.waiting_since, now);
  const late = days !== null && days >= 7;
  return (
    <span
      suppressHydrationWarning
      className={cn(
        "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold border max-w-full",
        late
          ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30"
          : "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-400/30",
        className
      )}
      title={`À espera${task.waiting_for ? ` de ${task.waiting_for}` : ""} ${ageLabel(days)}`}
    >
      <Hourglass className="w-3 h-3 shrink-0" />
      <span className="truncate">
        À espera{task.waiting_for ? ` · ${task.waiting_for}` : ""}
        {days !== null ? ` · ${ageLabel(days)}` : ""}
      </span>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// Lista (dashboard e página de negócio)
// ─────────────────────────────────────────────────────────────
export function WaitingList({ businessId, limit }: { businessId?: string; limit?: number }) {
  const { allTasks, businesses, setTaskWaiting, openEditTaskModal } = useCRM();
  const now = useNow();

  const items = useMemo(() => {
    const byId = new Map(allTasks.map((t) => [t.id, t]));
    return allTasks
      .filter(isWaiting)
      .filter((t) => !businessId || t.business_id === businessId)
      .sort((a, b) => new Date(a.waiting_since!).getTime() - new Date(b.waiting_since!).getTime())
      .map((t) => ({ task: t, parent: t.parent_id ? byId.get(t.parent_id) : undefined }));
  }, [allTasks, businessId]);

  if (items.length === 0) {
    return (
      <p className="text-xs text-slate-500 text-center py-3">
        Nada pendente de terceiros{businessId ? " neste negócio" : ""}.
      </p>
    );
  }

  const shown = limit ? items.slice(0, limit) : items;

  return (
    <div className="space-y-2">
      {shown.map(({ task, parent }) => {
        const biz = businesses.find((b) => b.id === task.business_id);
        const days = daysWaiting(task.waiting_since, now);
        const late = days !== null && days >= 7;
        return (
          <div
            key={task.id}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 flex items-start gap-2.5"
            style={{ borderLeft: `3px solid ${biz?.color_code || "#64748b"}` }}
          >
            <Hourglass className={cn("w-4 h-4 mt-0.5 shrink-0", late ? "text-rose-600" : "text-violet-600")} />
            <button
              type="button"
              onClick={() => openEditTaskModal(parent ?? task)}
              className="flex-1 min-w-0 text-left cursor-pointer"
              title="Abrir tarefa"
            >
              <div className="text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2">{task.title}</div>
              <div suppressHydrationWarning className="text-[11px] text-slate-500 mt-0.5 truncate">
                {task.waiting_for ? <span className="font-semibold text-slate-700">{task.waiting_for}</span> : "Sem contacto definido"}
                {" · "}
                <span className={cn(late && "text-rose-600 font-semibold")}>{ageLabel(days)}</span>
                {!businessId && biz ? ` · ${biz.name}` : ""}
                {parent ? ` · passo de "${parent.title}"` : ""}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTaskWaiting(task, false)}
              className="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-emerald-700 flex items-center gap-1 shrink-0 cursor-pointer"
              title="Já chegou — deixa de estar à espera (a tarefa continua aberta)"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              Chegou
            </button>
          </div>
        );
      })}
      {limit && items.length > limit && (
        <p className="text-[11px] text-slate-500 text-center">+ {items.length - limit} à espera</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Adicionar rapidamente algo de que estou à espera
// ─────────────────────────────────────────────────────────────
function QuickAddWaiting({ fixedBusinessId }: { fixedBusinessId?: string }) {
  const { businesses, saveTask } = useCRM();
  const [title, setTitle] = useState("");
  const [who, setWho] = useState("");
  const [biz, setBiz] = useState(fixedBusinessId ?? "");
  const [open, setOpen] = useState(false);

  const submit = async () => {
    if (!title.trim()) return;
    await saveTask({
      title: title.trim(),
      priority: "MEDIUM",
      status: "TODO",
      business_id: (fixedBusinessId ?? biz) || null,
      waiting_for: who.trim() || null,
      waiting_since: new Date().toISOString(),
    });
    setTitle("");
    setWho("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full h-9 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" /> Estou à espera de…
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5"
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="O quê? (ex: Orçamento de caixilharia)"
        className="w-full h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none"
      />
      <div className="flex gap-2">
        <input
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="De quem? (ex: Personosa)"
          className="flex-1 min-w-0 h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none"
        />
        {!fixedBusinessId && (
          <select
            value={biz}
            onChange={(e) => setBiz(e.target.value)}
            className="w-36 h-9 px-2 rounded-lg text-xs border border-slate-200 bg-white focus:outline-none"
          >
            <option value="">Geral</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">
          Cancelar
        </button>
        <button type="submit" disabled={!title.trim()} className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer">
          Adicionar
        </button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Painel do dashboard
// ─────────────────────────────────────────────────────────────
export function WaitingPanel({ businessId }: { businessId?: string }) {
  const { allTasks } = useCRM();
  const count = allTasks.filter(isWaiting).filter((t) => !businessId || t.business_id === businessId).length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 flex items-center justify-between gap-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl glass-orb flex items-center justify-center">
            <Hourglass className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">À espera de</h3>
            <p className="text-[11px] text-slate-500">Pendente de terceiros · mais antigo primeiro</p>
          </div>
        </div>
        {count > 0 && (
          <span className="min-w-6 h-6 px-2 rounded-full bg-violet-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
            {count}
          </span>
        )}
      </div>
      <div className="p-3 space-y-2">
        <WaitingList businessId={businessId} limit={businessId ? undefined : 6} />
        <QuickAddWaiting fixedBusinessId={businessId} />
      </div>
    </div>
  );
}
