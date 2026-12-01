"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Hourglass, PackageCheck, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import type { WaitingItem } from "@/lib/types";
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

// ─────────────────────────────────────────────────────────────
// Uma linha (com edição ao abrir)
// ─────────────────────────────────────────────────────────────
function WaitingRow({ item, showBusiness }: { item: WaitingItem; showBusiness: boolean }) {
  const { businesses, saveWaiting, deleteWaiting } = useCRM();
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [who, setWho] = useState(item.waiting_for ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  const [biz, setBiz] = useState(item.business_id ?? "");
  const resolved = Boolean(item.resolved_at);
  const business = businesses.find((b) => b.id === item.business_id);
  const days = daysWaiting(item.since, now);
  const late = !resolved && days !== null && days >= 7;

  const save = () => {
    saveWaiting({ id: item.id, title: title.trim() || item.title, waiting_for: who, notes, business_id: biz || null });
    setOpen(false);
  };

  return (
    <div
      className={cn("rounded-xl border border-slate-200 bg-white", resolved && "opacity-60")}
      style={{ borderLeft: `3px solid ${business?.color_code || "#64748b"}` }}
    >
      <div className="px-3 py-2.5 flex items-start gap-2.5">
        <Hourglass className={cn("w-4 h-4 mt-0.5 shrink-0", resolved ? "text-slate-400" : late ? "text-rose-600" : "text-violet-600")} />
        <button
          type="button"
          onClick={() => {
            setTitle(item.title);
            setWho(item.waiting_for ?? "");
            setNotes(item.notes ?? "");
            setBiz(item.business_id ?? "");
            setOpen((o) => !o);
          }}
          className="flex-1 min-w-0 text-left cursor-pointer"
          title="Ver / editar"
        >
          <div className={cn("text-[13px] font-semibold text-slate-900 leading-snug line-clamp-2", resolved && "line-through")}>{item.title}</div>
          <div suppressHydrationWarning className="text-[11px] text-slate-500 mt-0.5 truncate">
            {item.waiting_for ? <span className="font-semibold text-slate-700">{item.waiting_for}</span> : "Sem contacto definido"}
            {" · "}
            <span className={cn(late && "text-rose-600 font-semibold")}>{resolved ? "recebido" : ageLabel(days)}</span>
            {showBusiness && business ? ` · ${business.name}` : ""}
          </div>
        </button>
        {resolved ? (
          <button
            type="button"
            onClick={() => saveWaiting({ id: item.id, resolved_at: null })}
            className="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 flex items-center gap-1 shrink-0 cursor-pointer"
            title="Voltar a pôr à espera"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reabrir
          </button>
        ) : (
          <button
            type="button"
            onClick={() => saveWaiting({ id: item.id, resolved_at: new Date().toISOString() })}
            className="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-emerald-700 flex items-center gap-1 shrink-0 cursor-pointer"
            title="Já chegou"
          >
            <PackageCheck className="w-3.5 h-3.5" /> Chegou
          </button>
        )}
      </div>

      {open && (
        <div className="px-3 pb-3 space-y-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="O quê?" className="w-full h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none" />
          <div className="flex gap-2">
            <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="De quem?" className="flex-1 min-w-0 h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none" />
            <select value={biz} onChange={(e) => setBiz(e.target.value)} className="w-36 h-9 px-2 rounded-lg text-xs border border-slate-200 bg-white focus:outline-none">
              <option value="">Geral</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notas (contacto, valor, o que foi pedido…)" className="w-full p-2.5 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none resize-y" />
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => confirm(`Eliminar "${item.title}"?`) && deleteWaiting(item.id)}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Eliminar
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancelar</button>
              <button type="button" onClick={save} className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Adicionar rapidamente
// ─────────────────────────────────────────────────────────────
function QuickAddWaiting({ fixedBusinessId }: { fixedBusinessId?: string }) {
  const { businesses, saveWaiting } = useCRM();
  const [title, setTitle] = useState("");
  const [who, setWho] = useState("");
  const [biz, setBiz] = useState(fixedBusinessId ?? "");
  const [open, setOpen] = useState(false);

  const submit = () => {
    if (!title.trim()) return;
    saveWaiting({ title: title.trim(), waiting_for: who.trim() || null, business_id: (fixedBusinessId ?? biz) || null });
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
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="O quê? (ex: Orçamento de caixilharia)" className="w-full h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none" />
      <div className="flex gap-2">
        <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="De quem? (ex: Personosa)" className="flex-1 min-w-0 h-9 px-3 rounded-lg text-sm border border-slate-200 bg-white focus:outline-none" />
        {!fixedBusinessId && (
          <select value={biz} onChange={(e) => setBiz(e.target.value)} className="w-36 h-9 px-2 rounded-lg text-xs border border-slate-200 bg-white focus:outline-none">
            <option value="">Geral</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancelar</button>
        <button type="submit" disabled={!title.trim()} className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer">Adicionar</button>
      </div>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Painel (dashboard e página de cada negócio)
// ─────────────────────────────────────────────────────────────
export function WaitingPanel({ businessId }: { businessId?: string }) {
  const { waitingItems } = useCRM();
  const [showResolved, setShowResolved] = useState(false);

  const { open, resolved } = useMemo(() => {
    const mine = waitingItems.filter((w) => !businessId || w.business_id === businessId);
    const byOldest = (a: WaitingItem, b: WaitingItem) => new Date(a.since).getTime() - new Date(b.since).getTime();
    return {
      open: mine.filter((w) => !w.resolved_at).sort(byOldest),
      resolved: mine
        .filter((w) => w.resolved_at)
        .sort((a, b) => new Date(b.resolved_at!).getTime() - new Date(a.resolved_at!).getTime()),
    };
  }, [waitingItems, businessId]);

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
        {open.length > 0 && (
          <span className="min-w-6 h-6 px-2 rounded-full bg-violet-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
            {open.length}
          </span>
        )}
      </div>
      <div className="p-3 space-y-2">
        {open.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-2">Nada pendente de terceiros{businessId ? " neste negócio" : ""}.</p>
        ) : (
          open.map((w) => <WaitingRow key={w.id} item={w} showBusiness={!businessId} />)
        )}
        <QuickAddWaiting fixedBusinessId={businessId} />
        {resolved.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setShowResolved((v) => !v)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 pt-1 cursor-pointer"
            >
              <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showResolved && "rotate-180")} />
              {showResolved ? "Esconder o que já chegou" : "Ver o que já chegou"}
            </button>
            {showResolved && resolved.map((w) => <WaitingRow key={w.id} item={w} showBusiness={!businessId} />)}
          </>
        )}
      </div>
    </div>
  );
}
