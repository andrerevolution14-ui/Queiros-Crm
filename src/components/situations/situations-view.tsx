"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Check, ChevronDown, FileSpreadsheet, Flag, FolderKanban, History, Hourglass,
  Link2, ListChecks, PackageCheck, Plus, Trash2, UserRound,
} from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import { SheetEditor } from "@/components/sheets/sheet-editor";
import { SHEET_TEMPLATES } from "@/lib/sheet-engine";
import type { Situation, SituationChecklistItem, SituationLogEntry, Task } from "@/lib/types";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────
// Utilidades
// ─────────────────────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Pedido para abrir uma situação a partir de outro sítio (dashboard, negócio). */
let pendingOpenId: string | null = null;
export function requestOpenSituation(id: string) {
  pendingOpenId = id;
}

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setNow(new Date()), 0);
    const i = setInterval(() => setNow(new Date()), 60 * 60 * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, []);
  return now;
}

function daysSince(d: string | Date | null | undefined, now: Date | null) {
  if (!d || !now) return null;
  const t = new Date(d);
  if (isNaN(t.getTime())) return null;
  const a = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

function freshness(days: number | null): { label: string; tone: "ok" | "warn" | "late" } {
  if (days === null) return { label: "", tone: "ok" };
  if (days === 0) return { label: "atualizada hoje", tone: "ok" };
  if (days === 1) return { label: "atualizada ontem", tone: "ok" };
  if (days < 7) return { label: `atualizada há ${days} dias`, tone: "ok" };
  return { label: `sem novidades há ${days} dias`, tone: days >= 14 ? "late" : "warn" };
}

const STATUS: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "Ativa", cls: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30" },
  PAUSED: { label: "Em pausa", cls: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/30" },
  CLOSED: { label: "Fechada", cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10" },
};

function fmtDay(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("pt-PT", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return "";
  }
}

// ─────────────────────────────────────────────────────────────
// Cartão (listas e dashboard)
// ─────────────────────────────────────────────────────────────
function SituationCard({ s, onOpen, compact = false }: { s: Situation; onOpen: () => void; compact?: boolean }) {
  const { businesses, allTasks, waitingItems } = useCRM();
  const now = useNow();
  const biz = businesses.find((b) => b.id === s.business_id);
  const done = s.checklist.filter((c) => c.done).length;
  const total = s.checklist.length;
  const fresh = freshness(daysSince(s.last_activity, now));
  const openTasks = allTasks.filter((t) => t.situation_id === s.id && t.status !== "DONE").length;
  const waiting = waitingItems.filter((w) => w.situation_id === s.id && !w.resolved_at).length;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "w-full bg-white rounded-2xl border border-slate-200 text-left cursor-pointer hover:border-slate-300 flex flex-col gap-2",
        compact ? "p-3" : "p-4"
      )}
      style={{ borderLeft: `4px solid ${biz?.color_code || "#334155"}` }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={cn("font-semibold text-slate-900 leading-snug line-clamp-2", compact ? "text-[13.5px]" : "text-[15px]")}>{s.title}</span>
        {s.status !== "OPEN" && (
          <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded-md border shrink-0", STATUS[s.status]?.cls)}>
            {STATUS[s.status]?.label}
          </span>
        )}
      </div>
      {s.next_step && (
        <p className="text-[12px] text-slate-700 flex items-start gap-1.5 min-w-0">
          <Flag className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
          <span className="line-clamp-2"><span className="font-semibold">Próximo:</span> {s.next_step}</span>
        </p>
      )}
      {!compact && s.summary && <p className="text-[12px] text-slate-500 line-clamp-2">{s.summary}</p>}
      {total > 0 && (
        <div className="flex items-center gap-2">
          <div className="glass-track h-1.5 flex-1"><div className="glass-fill h-full" style={{ width: `${Math.round((done / total) * 100)}%` }} /></div>
          <span className="text-[10.5px] font-semibold text-slate-600 tabular-nums">{done}/{total}</span>
        </div>
      )}
      <div suppressHydrationWarning className="text-[11px] text-slate-500 flex flex-wrap gap-x-1.5 gap-y-0.5">
        {[
          !compact ? <span key="b">{biz ? biz.name : "Geral"}</span> : null,
          openTasks > 0 ? <span key="t">{openTasks} {openTasks === 1 ? "tarefa" : "tarefas"}</span> : null,
          waiting > 0 ? <span key="w" className="text-violet-700">{waiting} à espera</span> : null,
          fresh.label ? (
            <span key="f" className={cn(fresh.tone === "warn" && "text-amber-700 font-semibold", fresh.tone === "late" && "text-rose-600 font-semibold")}>
              {fresh.label}
            </span>
          ) : null,
        ]
          .filter(Boolean)
          .flatMap((el, i) => (i === 0 ? [el] : [<span key={`d${i}`}>·</span>, el]))}
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Ficha da situação
// ─────────────────────────────────────────────────────────────
function Section({ icon: Icon, title, right, children }: { icon: typeof Flag; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-slate-900 flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-500" /> {title}
        </h3>
        {right}
      </header>
      {children}
    </section>
  );
}

function SituationDetail({ s, onBack }: { s: Situation; onBack: () => void }) {
  const {
    businesses, updateSituation, deleteSituation, allTasks, saveTask, toggleTask, openEditTaskModal,
    waitingItems, saveWaiting, sheets, createSheet, getSubtasks,
  } = useCRM();
  const now = useNow();
  const [title, setTitle] = useState(s.title);
  const [summary, setSummary] = useState(s.summary ?? "");
  const [nextStep, setNextStep] = useState(s.next_step ?? "");
  const [contact, setContact] = useState(s.contact ?? "");
  const [newItem, setNewItem] = useState("");
  const [logText, setLogText] = useState("");
  const [logDate, setLogDate] = useState("");
  const [newTask, setNewTask] = useState("");
  const [newWait, setNewWait] = useState("");
  const [newWaitWho, setNewWaitWho] = useState("");
  const [showDoneTasks, setShowDoneTasks] = useState(false);
  const [openSheetId, setOpenSheetId] = useState<string | null>(null);

  useEffect(() => {
    if (!logDate) {
      const t = setTimeout(() => setLogDate(new Date().toISOString().slice(0, 10)), 0);
      return () => clearTimeout(t);
    }
  }, [logDate]);

  const save = (patch: Partial<Situation>) => updateSituation(s.id, patch);
  const fresh = freshness(daysSince(s.last_activity, now));

  const tasks = allTasks.filter((t) => t.situation_id === s.id);
  const openTasks = tasks.filter((t) => t.status !== "DONE");
  const doneTasks = tasks.filter((t) => t.status === "DONE");
  const linkable = allTasks.filter((t) => !t.parent_id && !t.situation_id && t.status !== "DONE" && (!s.business_id || t.business_id === s.business_id));
  const waits = waitingItems.filter((w) => w.situation_id === s.id);
  const openWaits = waits.filter((w) => !w.resolved_at);
  const mySheets = sheets.filter((x) => x.situation_id === s.id);
  const sheet = openSheetId ? sheets.find((x) => x.id === openSheetId) : null;

  if (sheet) return <SheetEditor key={sheet.id} sheet={sheet} onBack={() => setOpenSheetId(null)} />;

  // checklist
  const setChecklist = (list: SituationChecklistItem[]) => save({ checklist: list });
  const addItem = () => {
    const t = newItem.trim();
    if (!t) return;
    setChecklist([...s.checklist, { id: uid(), text: t, done: false }]);
    setNewItem("");
  };
  const done = s.checklist.filter((c) => c.done).length;

  // histórico
  const addLog = () => {
    const t = logText.trim();
    if (!t) return;
    const at = logDate ? new Date(`${logDate}T12:00:00`).toISOString() : new Date().toISOString();
    save({ log: [{ id: uid(), at, text: t }, ...s.log] });
    setLogText("");
  };
  const logSorted = [...s.log].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const linkTask = (t: Task) =>
    saveTask({
      id: t.id,
      title: t.title,
      description: t.description ?? undefined,
      priority: t.priority,
      status: t.status,
      due_date: t.due_date ? new Date(t.due_date).toISOString() : null,
      business_id: t.business_id ?? null,
      situation_id: s.id,
    });

  const inputCls = "w-full h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none";

  return (
    <main className="p-3 sm:p-6 lg:p-8 space-y-4 w-full max-w-[1400px] mx-auto">
      {/* Cabeçalho */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={onBack} className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer">
            <ArrowLeft className="w-4 h-4" /> Situações
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => title.trim() && title !== s.title && save({ title })}
            className="font-display flex-1 min-w-[200px] h-11 px-3 rounded-xl text-xl font-semibold border border-slate-200 bg-white focus:outline-none"
          />
          <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-white">
            {(["OPEN", "PAUSED", "CLOSED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => save({ status: st })}
                className={cn("h-9 px-3 text-xs font-semibold cursor-pointer", s.status === st ? "bg-slate-900 text-white" : "text-slate-600")}
              >
                {STATUS[st].label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={s.business_id ?? ""}
            onChange={(e) => save({ business_id: e.target.value || null })}
            className="h-10 px-2 rounded-xl text-sm border border-slate-200 bg-white"
          >
            <option value="">Geral (sem negócio)</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <div className="relative">
            <UserRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              onBlur={() => contact !== (s.contact ?? "") && save({ contact })}
              placeholder="Pessoa / contacto (ex: Bruno · 912 345 678)"
              className={cn(inputCls, "pl-9")}
            />
          </div>
          <div suppressHydrationWarning className={cn("h-10 px-3 rounded-xl border border-slate-200 bg-white/60 flex items-center text-xs font-semibold",
            fresh.tone === "warn" ? "text-amber-700" : fresh.tone === "late" ? "text-rose-600" : "text-slate-600")}>
            {fresh.label ? fresh.label.charAt(0).toUpperCase() + fresh.label.slice(1) : ""}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-4 items-start">
        {/* Coluna esquerda */}
        <div className="space-y-4">
          <Section icon={Flag} title="Próximo passo">
            <input
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              onBlur={() => nextStep !== (s.next_step ?? "") && save({ next_step: nextStep })}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              placeholder="O que é que tenho de fazer a seguir? (ex: ligar ao Bruno na segunda)"
              className={cn(inputCls, "font-semibold")}
            />
          </Section>

          <Section icon={FolderKanban} title="Ponto de situação — o que se está a passar">
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              onBlur={() => summary !== (s.summary ?? "") && save({ summary })}
              rows={5}
              placeholder="Resumo de onde estamos: o que já foi feito, o que foi combinado, problemas…"
              className="w-full p-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none resize-y leading-relaxed"
            />
          </Section>

          <Section
            icon={ListChecks}
            title="O que falta"
            right={s.checklist.length > 0 ? <span className="text-xs font-semibold text-slate-600 tabular-nums">{done}/{s.checklist.length}</span> : undefined}
          >
            {s.checklist.length > 0 && (
              <div className="glass-track h-2"><div className="glass-fill h-full" style={{ width: `${Math.round((done / s.checklist.length) * 100)}%` }} /></div>
            )}
            <div className="space-y-1.5">
              {s.checklist.map((it) => (
                <div key={it.id} className={cn("group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5", it.done && "opacity-60")}>
                  <button
                    type="button"
                    onClick={() => setChecklist(s.checklist.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                    className={cn("w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer", it.done ? "glass-check-on text-white" : "glass-check text-transparent")}
                    title={it.done ? "Reabrir" : "Marcar como resolvido"}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </button>
                  <span className={cn("flex-1 text-[13px] text-slate-800", it.done && "line-through")}>{it.text}</span>
                  <button
                    type="button"
                    onClick={() => setChecklist(s.checklist.filter((x) => x.id !== it.id))}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 max-sm:opacity-100 cursor-pointer"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); addItem(); }} className="flex gap-2">
              <input value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Acrescentar o que falta… (Enter)" className={inputCls} />
              <button type="submit" disabled={!newItem.trim()} className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"><Plus className="w-4 h-4" /></button>
            </form>
          </Section>

          <Section icon={History} title="Histórico — o que foi acontecendo">
            <form onSubmit={(e) => { e.preventDefault(); addLog(); }} className="space-y-2">
              <textarea
                value={logText}
                onChange={(e) => setLogText(e.target.value)}
                rows={2}
                placeholder="Ex: Liguei ao Bruno — ficou de enviar os documentos até sexta."
                className="w-full p-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none resize-y"
              />
              <div className="flex gap-2 justify-end">
                <input type="date" value={logDate} onChange={(e) => setLogDate(e.target.value)} className="h-9 px-2 rounded-xl text-xs border border-slate-200 bg-white" />
                <button type="submit" disabled={!logText.trim()} className="h-9 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer">Registar</button>
              </div>
            </form>
            {logSorted.length === 0 ? (
              <p className="text-xs text-slate-500">Ainda sem registos. Anota aqui chamadas, reuniões e decisões.</p>
            ) : (
              <ol className="relative border-l-2 border-slate-200 ml-2 space-y-3">
                {logSorted.map((e: SituationLogEntry) => (
                  <li key={e.id} className="group ml-4">
                    <span className="absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full bg-blue-600 border-2 border-white" />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-semibold text-slate-500 capitalize">{fmtDay(e.at)}</div>
                        <p className="text-[13px] text-slate-800 whitespace-pre-wrap">{e.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => confirm("Apagar este registo?") && save({ log: s.log.filter((x) => x.id !== e.id) })}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 max-sm:opacity-100 cursor-pointer shrink-0"
                        title="Apagar registo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        {/* Coluna direita: ligações */}
        <div className="space-y-4">
          <Section icon={ListChecks} title="Tarefas desta situação">
            {openTasks.length === 0 && <p className="text-xs text-slate-500">Sem tarefas em aberto.</p>}
            <div className="space-y-1.5">
              {openTasks.map((t) => {
                const steps = getSubtasks(t.id);
                const stepsDone = steps.filter((x) => x.status === "DONE").length;
                return (
                  <div key={t.id} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                    <button type="button" onClick={() => toggleTask(t)} className="w-6 h-6 rounded-full glass-check text-transparent hover:text-slate-400 flex items-center justify-center shrink-0 cursor-pointer" title="Marcar como feita">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </button>
                    <button type="button" onClick={() => openEditTaskModal(t)} className="flex-1 min-w-0 text-left cursor-pointer">
                      <span className="block text-[13px] font-semibold text-slate-900 truncate">{t.title}</span>
                      {steps.length > 0 && <span className="text-[11px] text-slate-500">{stepsDone}/{steps.length} passos</span>}
                    </button>
                  </div>
                );
              })}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTask.trim()) return;
                saveTask({ title: newTask.trim(), priority: "MEDIUM", status: "TODO", business_id: s.business_id ?? null, situation_id: s.id });
                setNewTask("");
              }}
              className="flex gap-2"
            >
              <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Nova tarefa nesta situação…" className={inputCls} />
              <button type="submit" disabled={!newTask.trim()} className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"><Plus className="w-4 h-4" /></button>
            </form>
            {linkable.length > 0 && (
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value=""
                  onChange={(e) => {
                    const t = linkable.find((x) => x.id === e.target.value);
                    if (t) linkTask(t);
                  }}
                  className="flex-1 h-9 px-2 rounded-xl text-xs border border-slate-200 bg-white"
                >
                  <option value="">Ligar uma tarefa que já existe…</option>
                  {linkable.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </div>
            )}
            {doneTasks.length > 0 && (
              <>
                <button type="button" onClick={() => setShowDoneTasks((v) => !v)} className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer">
                  <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showDoneTasks && "rotate-180")} />
                  {showDoneTasks ? "Esconder concluídas" : "Ver concluídas"}
                </button>
                {showDoneTasks &&
                  doneTasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 opacity-60">
                      <button type="button" onClick={() => toggleTask(t)} className="w-6 h-6 rounded-full glass-check-on text-white flex items-center justify-center shrink-0 cursor-pointer" title="Reabrir">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </button>
                      <span className="text-[13px] line-through text-slate-600 truncate">{t.title}</span>
                    </div>
                  ))}
              </>
            )}
          </Section>

          <Section icon={Hourglass} title="À espera de (nesta situação)">
            {openWaits.length === 0 && <p className="text-xs text-slate-500">Nada pendente de terceiros.</p>}
            <div className="space-y-1.5">
              {openWaits.map((w) => {
                const d = daysSince(w.since, now);
                return (
                  <div key={w.id} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2">
                    <Hourglass className={cn("w-4 h-4 shrink-0", d !== null && d >= 7 ? "text-rose-600" : "text-violet-600")} />
                    <div className="flex-1 min-w-0">
                      <span className="block text-[13px] font-semibold text-slate-900 truncate">{w.title}</span>
                      <span suppressHydrationWarning className="text-[11px] text-slate-500">
                        {w.waiting_for || "Sem contacto"}{d !== null ? ` · ${d === 0 ? "desde hoje" : `há ${d} dias`}` : ""}
                      </span>
                    </div>
                    <button type="button" onClick={() => saveWaiting({ id: w.id, resolved_at: new Date().toISOString() })} className="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-emerald-700 flex items-center gap-1 cursor-pointer shrink-0">
                      <PackageCheck className="w-3.5 h-3.5" /> Chegou
                    </button>
                  </div>
                );
              })}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newWait.trim()) return;
                saveWaiting({ title: newWait.trim(), waiting_for: newWaitWho.trim() || null, business_id: s.business_id ?? null, situation_id: s.id });
                setNewWait("");
                setNewWaitWho("");
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input value={newWait} onChange={(e) => setNewWait(e.target.value)} placeholder="Estou à espera de… (o quê)" className={inputCls} />
              <input value={newWaitWho} onChange={(e) => setNewWaitWho(e.target.value)} placeholder="De quem?" className={cn(inputCls, "sm:w-40")} />
              <button type="submit" disabled={!newWait.trim()} className="h-10 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"><Plus className="w-4 h-4" /></button>
            </form>
          </Section>

          <Section icon={FileSpreadsheet} title="Folhas desta situação">
            {mySheets.length === 0 && <p className="text-xs text-slate-500">Sem folhas. Cria uma tabela de valores ou uma lista.</p>}
            <div className="space-y-1.5">
              {mySheets.map((x) => (
                <button key={x.id} type="button" onClick={() => setOpenSheetId(x.id)} className="w-full flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-left cursor-pointer hover:border-slate-300">
                  <FileSpreadsheet className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-[13px] font-semibold text-slate-900 truncate">{x.title}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {SHEET_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={async () => {
                    const created = await createSheet({
                      title: tpl.id === "blank" ? `${s.title} — folha` : `${tpl.name} — ${s.title}`,
                      business_id: s.business_id ?? null,
                      situation_id: s.id,
                      data: tpl.build(),
                    });
                    if (created) setOpenSheetId(created.id);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {tpl.name}
                </button>
              ))}
            </div>
          </Section>

          <button
            type="button"
            onClick={() => {
              if (confirm(`Eliminar a situação "${s.title}"? As tarefas, "à espera" e folhas ligadas NÃO são apagadas — só deixam de estar ligadas.`)) {
                deleteSituation(s.id);
                onBack();
              }
            }}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-rose-600 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Eliminar situação
          </button>
        </div>
      </div>
    </main>
  );
}

// ─────────────────────────────────────────────────────────────
// Criar nova
// ─────────────────────────────────────────────────────────────
function NewSituationForm({ businessId, onCreated, onCancel }: { businessId?: string; onCreated: (s: Situation) => void; onCancel: () => void }) {
  const { businesses, createSituation } = useCRM();
  const [title, setTitle] = useState("");
  const [biz, setBiz] = useState(businessId ?? "");
  const [nextStep, setNextStep] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setBusy(true);
        const created = await createSituation({ title: title.trim(), business_id: (businessId ?? biz) || null, next_step: nextStep.trim() || null, status: "OPEN" });
        setBusy(false);
        if (created) onCreated(created);
      }}
      className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_1.4fr_auto] gap-2.5"
    >
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nome da situação (ex: Situação do Bruno)" className="h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none" />
      {!businessId ? (
        <select value={biz} onChange={(e) => setBiz(e.target.value)} className="h-10 px-2 rounded-xl text-sm border border-slate-200 bg-white">
          <option value="">Geral</option>
          {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      ) : <span className="hidden sm:block" />}
      <input value={nextStep} onChange={(e) => setNextStep(e.target.value)} placeholder="Próximo passo (opcional)" className="h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none" />
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancelar</button>
        <button type="submit" disabled={!title.trim() || busy} className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer">Criar</button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Página / separador
// ─────────────────────────────────────────────────────────────
export function SituationsView({ businessId }: { businessId?: string }) {
  const { situations, businesses } = useCRM();
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<string>("ALL");
  const [showClosed, setShowClosed] = useState(false);

  useEffect(() => {
    const id = pendingOpenId ?? (businessId ? null : new URLSearchParams(window.location.search).get("id"));
    pendingOpenId = null;
    if (id) {
      const t = setTimeout(() => setOpenId(id), 0);
      return () => clearTimeout(t);
    }
  }, [businessId]);

  const open = (id: string | null) => {
    setOpenId(id);
    if (!businessId) window.history.replaceState(null, "", id ? `/situacoes?id=${encodeURIComponent(id)}` : "/situacoes");
  };

  const mine = useMemo(
    () =>
      situations.filter((s) =>
        businessId ? s.business_id === businessId : filter === "ALL" || (filter === "GENERAL" ? !s.business_id : s.business_id === filter)
      ),
    [situations, businessId, filter]
  );
  const byStale = (a: Situation, b: Situation) => new Date(a.last_activity).getTime() - new Date(b.last_activity).getTime();
  const active = mine.filter((s) => s.status === "OPEN").sort(byStale);
  const paused = mine.filter((s) => s.status === "PAUSED").sort(byStale);
  const closed = mine.filter((s) => s.status === "CLOSED");

  const current = openId ? situations.find((s) => s.id === openId) : null;
  if (current) return <SituationDetail key={current.id} s={current} onBack={() => open(null)} />;

  return (
    <main className={cn("w-full mx-auto space-y-4", businessId ? "" : "p-3 sm:p-6 lg:p-8 max-w-[1400px]")}>
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 mr-auto">
          <span className="w-10 h-10 rounded-xl glass-orb flex items-center justify-center"><FolderKanban className="w-5 h-5" /></span>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">Situações</h2>
            <p className="text-xs text-slate-500">Cada assunto em aberto num só sítio: o que se passa, o que falta e o histórico</p>
          </div>
        </div>
        {!businessId && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 px-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white">
            <option value="ALL">Todos os negócios</option>
            <option value="GENERAL">Geral</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <button type="button" onClick={() => setCreating(true)} className="h-9 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-4 h-4" /> Nova situação
        </button>
      </div>

      {creating && <NewSituationForm businessId={businessId} onCancel={() => setCreating(false)} onCreated={(s) => { setCreating(false); open(s.id); }} />}

      {active.length === 0 && paused.length === 0 ? (
        <div className="py-14 text-center rounded-2xl border border-dashed border-slate-300 bg-white/60">
          <FolderKanban className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">Sem situações ativas{businessId ? " neste negócio" : ""}.</p>
          <p className="text-xs text-slate-500 mt-1">Ex: &quot;Situação do Bruno&quot;, &quot;Licenciamento Benfica&quot;, &quot;Site da Qamar&quot;.</p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1">Ativas · as mais paradas primeiro</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {active.map((s) => <SituationCard key={s.id} s={s} onOpen={() => open(s.id)} />)}
              </div>
            </section>
          )}
          {paused.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1">Em pausa</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {paused.map((s) => <SituationCard key={s.id} s={s} onOpen={() => open(s.id)} />)}
              </div>
            </section>
          )}
        </>
      )}

      {closed.length > 0 && (
        <section className="space-y-2">
          <button type="button" onClick={() => setShowClosed((v) => !v)} className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer px-1">
            <ChevronDown className={cn("w-4 h-4 transition-transform", showClosed && "rotate-180")} />
            {showClosed ? "Esconder fechadas" : "Ver fechadas"}
          </button>
          {showClosed && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {closed.map((s) => <SituationCard key={s.id} s={s} onOpen={() => open(s.id)} />)}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

// ─────────────────────────────────────────────────────────────
// Painel compacto (dashboard / página do negócio)
// ─────────────────────────────────────────────────────────────
export function SituationsPanel({ businessId, onOpenInBusiness }: { businessId?: string; onOpenInBusiness?: (id: string) => void }) {
  const { situations, previewTab } = useCRM();
  const active = situations
    .filter((s) => s.status === "OPEN" && (!businessId || s.business_id === businessId))
    .sort((a, b) => new Date(a.last_activity).getTime() - new Date(b.last_activity).getTime());

  const openOne = (id: string) => {
    if (onOpenInBusiness) return onOpenInBusiness(id);
    requestOpenSituation(id);
    previewTab("situacoes");
    window.history.pushState(null, "", `/situacoes?id=${encodeURIComponent(id)}`);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 flex items-center justify-between gap-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl glass-orb flex items-center justify-center"><FolderKanban className="w-4.5 h-4.5" /></span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Situações ativas</h3>
            <p className="text-[11px] text-slate-500">As mais paradas primeiro</p>
          </div>
        </div>
        {!onOpenInBusiness && (
          <Link href="/situacoes" onClick={() => previewTab("situacoes")} className="text-xs font-semibold text-teal-700 hover:underline">Ver todas</Link>
        )}
      </div>
      <div className="p-3 space-y-2">
        {active.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-2">Sem situações ativas.</p>
        ) : (
          active.slice(0, 6).map((s) => <SituationCard key={s.id} s={s} compact onOpen={() => openOne(s.id)} />)
        )}
        {active.length > 6 && <p className="text-[11px] text-slate-500 text-center">+ {active.length - 6} situações</p>}
      </div>
    </div>
  );
}
