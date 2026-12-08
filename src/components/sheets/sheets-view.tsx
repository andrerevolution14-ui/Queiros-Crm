"use client";

import { useEffect, useMemo, useState } from "react";
import { FileSpreadsheet, ListChecks, Plus, Table2, Search } from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import { SHEET_TEMPLATES } from "@/lib/sheet-engine";
import { SheetEditor } from "./sheet-editor";
import { cn } from "@/lib/utils";

const TEMPLATE_ICONS: Record<string, typeof Table2> = { blank: Table2, valores: FileSpreadsheet, lista: ListChecks };

function fmtDate(d: string | Date) {
  try {
    return new Date(d).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/**
 * Lista de folhas + editor. Usado na página "Folhas" e dentro de cada negócio
 * (com `businessId`, mostra só as folhas desse negócio e cria-as já associadas).
 */
export function SheetsView({ businessId }: { businessId?: string }) {
  const { sheets, businesses, createSheet } = useCRM();
  const [openId, setOpenId] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<string>(businessId ?? "ALL");
  const [q, setQ] = useState("");

  // abrir diretamente uma folha via ?id= (página /folhas)
  useEffect(() => {
    if (businessId) return;
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      const t = setTimeout(() => setOpenId(id), 0);
      return () => clearTimeout(t);
    }
  }, [businessId]);

  const open = (id: string | null) => {
    setOpenId(id);
    if (!businessId) {
      const url = id ? `/folhas?id=${encodeURIComponent(id)}` : "/folhas";
      window.history.replaceState(null, "", url);
    }
  };

  const list = useMemo(
    () =>
      sheets
        .filter((s) => (businessId ? s.business_id === businessId : filter === "ALL" || (filter === "GENERAL" ? !s.business_id : s.business_id === filter)))
        .filter((s) => !q.trim() || s.title.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()),
    [sheets, businessId, filter, q]
  );

  const current = openId ? sheets.find((s) => s.id === openId) : null;
  if (current) return <SheetEditor key={current.id} sheet={current} onBack={() => open(null)} />;

  const create = async (templateId: string) => {
    const tpl = SHEET_TEMPLATES.find((t) => t.id === templateId) ?? SHEET_TEMPLATES[0];
    setCreating(true);
    const created = await createSheet({
      title: tpl.id === "blank" ? "Nova folha" : tpl.name,
      business_id: businessId ?? (filter !== "ALL" && filter !== "GENERAL" ? filter : null),
      data: tpl.build(),
    });
    setCreating(false);
    setChoosing(false);
    if (created) open(created.id);
  };

  return (
    <main className={cn("w-full mx-auto space-y-4", businessId ? "" : "p-3 sm:p-6 lg:p-8 max-w-[1400px]")}>
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 mr-auto">
          <span className="w-10 h-10 rounded-xl glass-orb flex items-center justify-center">
            <FileSpreadsheet className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">Folhas</h2>
            <p className="text-xs text-slate-500">Tabelas de valores, listas e orçamentos — como no Excel, dentro do CRM</p>
          </div>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Procurar folha…"
            className="h-9 pl-9 pr-3 w-52 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none"
          />
        </div>
        {!businessId && (
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 px-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white">
            <option value="ALL">Todos os negócios</option>
            <option value="GENERAL">Geral</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
        <button
          type="button"
          onClick={() => setChoosing((v) => !v)}
          className="h-9 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nova folha
        </button>
      </div>

      {choosing && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SHEET_TEMPLATES.map((t) => {
            const Icon = TEMPLATE_ICONS[t.id] ?? Table2;
            return (
              <button
                key={t.id}
                type="button"
                disabled={creating}
                onClick={() => create(t.id)}
                className="bg-white rounded-2xl border border-slate-200 p-4 text-left flex items-start gap-3 cursor-pointer disabled:opacity-50 hover:border-slate-300"
              >
                <span className="w-10 h-10 rounded-xl glass-orb flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{t.name}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{t.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {list.length === 0 ? (
        <div className="py-14 text-center rounded-2xl border border-dashed border-slate-300 bg-white/60">
          <FileSpreadsheet className="w-9 h-9 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">Ainda não há folhas{businessId ? " neste negócio" : ""}.</p>
          <p className="text-xs text-slate-500 mt-1">Cria uma tabela de valores, uma lista do que falta ou uma folha em branco.</p>
          <button type="button" onClick={() => setChoosing(true)} className="mt-3 h-9 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Nova folha
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {list.map((s) => {
            const biz = businesses.find((b) => b.id === s.business_id);
            const filled = Object.keys(s.data.cells).length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => open(s.id)}
                className="bg-white rounded-2xl border border-slate-200 p-4 text-left cursor-pointer hover:border-slate-300 flex flex-col gap-2"
                style={{ borderTop: `3px solid ${biz?.color_code || "#334155"}` }}
              >
                <div className="flex items-start gap-2.5">
                  <FileSpreadsheet className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2">{s.title}</span>
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap gap-x-2">
                  <span>{biz ? biz.name : "Geral"}</span>
                  <span>·</span>
                  <span>{s.data.rows} linhas × {s.data.cols.length} colunas</span>
                  <span>·</span>
                  <span>{filled} células preenchidas</span>
                </div>
                <div className="text-[11px] text-slate-400">Atualizada {fmtDate(s.updated_at)}</div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
