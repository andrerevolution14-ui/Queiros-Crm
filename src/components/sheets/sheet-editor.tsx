"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Check, CheckCircle2, Columns3, Download, Loader2, Rows3, Trash2, CloudOff,
} from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import type { Sheet } from "@/lib/types";
import {
  computeSheet, colName, formatValue, isError, key, toCSV, toNumber,
  insertRow, deleteRow, insertCol, deleteCol,
  type CellValue, type ColumnType, type SheetData,
} from "@/lib/sheet-engine";
import { cn } from "@/lib/utils";

const TYPE_LABELS: Record<ColumnType, string> = {
  text: "Texto",
  number: "Número",
  currency: "Valor (€)",
  percent: "Percentagem",
  date: "Data",
  checkbox: "Feito ✓",
};

const defaultWidth = (t: ColumnType) => (t === "checkbox" ? 76 : t === "text" ? 180 : 130);
const isNumericType = (t: ColumnType) => t === "number" || t === "currency" || t === "percent";

type SaveState = "saved" | "saving" | "dirty" | "error";

export function SheetEditor({ sheet, onBack }: { sheet: Sheet; onBack: () => void }) {
  const { businesses, updateSheet, deleteSheet } = useCRM();

  // Estado local do editor (não é substituído pelas atualizações de fundo do CRM)
  const [data, setData] = useState<SheetData>(sheet.data);
  const [title, setTitle] = useState(sheet.title);
  const [bizId, setBizId] = useState(sheet.business_id ?? "");
  const [sel, setSel] = useState({ r: 0, c: 0 });
  const [draft, setDraft] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("saved");

  const gridRef = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const latest = useRef({ data, title, bizId });
  useEffect(() => {
    latest.current = { data, title, bizId };
  }, [data, title, bizId]);

  const values = useMemo(() => computeSheet(data), [data]);
  // linhas sem nenhum valor escrito à mão (só fórmulas) → mostrar vazio em vez de 0,00 €
  const emptyRows = useMemo(() => {
    const filled = new Set<number>();
    for (const [k, raw] of Object.entries(data.cells)) {
      if (raw && !raw.startsWith("=")) filled.add(Number(k.split(",")[0]));
    }
    return filled;
  }, [data.cells]);
  const headerRows = data.header ? 1 : 0;
  const selRaw = data.cells[key(sel.r, sel.c)] ?? "";
  const selType = data.cols[sel.c]?.type ?? "text";

  // ── Guardar automaticamente ──────────────────────────────
  const flush = useCallback(async () => {
    if (!dirty.current) return;
    dirty.current = false;
    setSave("saving");
    const { data: d, title: t, bizId: b } = latest.current;
    const ok = await updateSheet(sheet.id, { data: d, title: t, business_id: b || null });
    if (!dirty.current) setSave(ok ? "saved" : "error");
    if (!ok) dirty.current = true;
  }, [sheet.id, updateSheet]);

  const markDirty = () => {
    dirty.current = true;
    setSave("dirty");
  };

  useEffect(() => {
    if (save !== "dirty") return;
    const t = setTimeout(flush, 700);
    return () => clearTimeout(t);
  }, [data, title, bizId, save, flush]);

  useEffect(() => {
    const onLeave = () => { if (dirty.current) flush(); };
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
      onLeave(); // ao sair do editor, guarda o que faltar
    };
  }, [flush]);

  // ── Edição de células ────────────────────────────────────
  const setCells = (patch: Record<string, string>, grow?: { rows?: number; cols?: number }) => {
    setData((d) => {
      const cells = { ...d.cells };
      for (const [k, v] of Object.entries(patch)) {
        if (v === "") delete cells[k];
        else cells[k] = v;
      }
      const cols = [...d.cols];
      while (grow?.cols && cols.length < grow.cols) cols.push({ type: "text" });
      return { ...d, cells, cols, rows: Math.max(d.rows, grow?.rows ?? 0) };
    });
    markDirty();
  };

  // volta a pôr o foco na grelha — mas nunca rouba o foco a uma caixa de edição aberta
  const focusGrid = () =>
    requestAnimationFrame(() => {
      const active = document.activeElement as HTMLElement | null;
      if (active && active.tagName === "INPUT") return;
      gridRef.current?.focus({ preventScroll: true });
    });

  const committing = useRef(false);
  const commit = (move?: "down" | "right" | "up" | "left") => {
    if (committing.current) return;
    committing.current = true;
    if (draft !== null) {
      let v = draft;
      // normalizar números escritos em PT nas colunas numéricas (ex: "1.250,50" → 1250.5)
      if (selType === "date" && !v.startsWith("=")) {
        const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(v.trim());
        if (m) {
          const y = m[3].length === 2 ? `20${m[3]}` : m[3];
          v = `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
        }
      }
      if (isNumericType(selType) && !v.startsWith("=")) {
        let n = toNumber(v);
        // numa coluna de percentagem, "15" significa 15 % (como no Excel)
        if (n !== null && selType === "percent" && !v.includes("%") && Math.abs(n) >= 1) n = n / 100;
        if (n !== null) v = String(n);
      }
      if (v !== selRaw) setCells({ [key(sel.r, sel.c)]: v });
      setDraft(null);
    }
    if (move) moveSel(move);
    // foco imediato na grelha para as teclas seguintes não se perderem
    gridRef.current?.focus({ preventScroll: true });
    committing.current = false;
  };

  const moveSel = (dir: "down" | "right" | "up" | "left") => {
    const atBottom = dir === "down" && sel.r === data.rows - 1;
    // ao chegar ao fim, cresce automaticamente (como no Sheets)
    if (atBottom) setData((d) => ({ ...d, rows: d.rows + 1 }));
    const r = atBottom ? sel.r + 1 : Math.max(0, Math.min(data.rows - 1, sel.r + (dir === "down" ? 1 : dir === "up" ? -1 : 0)));
    const c = Math.max(0, Math.min(data.cols.length - 1, sel.c + (dir === "right" ? 1 : dir === "left" ? -1 : 0)));
    setSel({ r, c });
  };

  const toggleCheckbox = (r: number, c: number) => {
    const k = key(r, c);
    setCells({ [k]: data.cells[k] === "TRUE" ? "" : "TRUE" });
  };

  const isCheckboxCell = (r: number, c: number) => data.cols[c]?.type === "checkbox" && r >= headerRows;

  const onGridKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    if (draft !== null) {
      // a caixa de edição trata das suas teclas; estas são as que chegam antes de ela ficar ativa
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setDraft((d) => (d ?? "") + k); }
      else if (k === "Backspace") { e.preventDefault(); setDraft((d) => (d ?? "").slice(0, -1)); }
      else if (k === "Enter") { e.preventDefault(); commit("down"); }
      else if (k === "Tab") { e.preventDefault(); commit(e.shiftKey ? "left" : "right"); }
      else if (k === "Escape") { e.preventDefault(); setDraft(null); }
      return;
    }
    if (k === "ArrowDown") { e.preventDefault(); moveSel("down"); }
    else if (k === "ArrowUp") { e.preventDefault(); moveSel("up"); }
    else if (k === "ArrowRight" || (k === "Tab" && !e.shiftKey)) { e.preventDefault(); moveSel("right"); }
    else if (k === "ArrowLeft" || (k === "Tab" && e.shiftKey)) { e.preventDefault(); moveSel("left"); }
    else if (k === "Enter" || k === "F2") {
      e.preventDefault();
      if (isCheckboxCell(sel.r, sel.c)) toggleCheckbox(sel.r, sel.c);
      else setDraft(selRaw);
    } else if (k === " " && isCheckboxCell(sel.r, sel.c)) { e.preventDefault(); toggleCheckbox(sel.r, sel.c); }
    else if (k === "Delete" || k === "Backspace") { e.preventDefault(); setCells({ [key(sel.r, sel.c)]: "" }); }
    else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "c") {
      navigator.clipboard?.writeText(selRaw).catch(() => {});
    } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && !isCheckboxCell(sel.r, sel.c)) {
      e.preventDefault();
      setDraft(k);
    }
  };

  // Colar várias células (do Excel / Google Sheets: separadas por TAB e linhas)
  const onPaste = (e: React.ClipboardEvent) => {
    if (draft !== null) return;
    const text = e.clipboardData.getData("text/plain");
    if (!text) return;
    e.preventDefault();
    const lines = text.replace(/\r/g, "").replace(/\n$/, "").split("\n");
    const patch: Record<string, string> = {};
    let maxC = 0;
    lines.forEach((line, i) => {
      line.split("\t").forEach((v, j) => {
        const c = sel.c + j;
        maxC = Math.max(maxC, c + 1);
        const t = data.cols[c]?.type;
        if (t === "checkbox") patch[key(sel.r + i, c)] = /^(true|sim|x|✓|1|verdadeiro)$/i.test(v.trim()) ? "TRUE" : "";
        else patch[key(sel.r + i, c)] = v.trim();
      });
    });
    setCells(patch, { rows: sel.r + lines.length, cols: maxC });
  };

  // ── Estrutura ────────────────────────────────────────────
  const apply = (fn: (d: SheetData) => SheetData) => {
    setData((d) => fn(d));
    markDirty();
  };
  const setColType = (t: ColumnType) =>
    apply((d) => ({ ...d, cols: d.cols.map((col, i) => (i === sel.c ? { ...col, type: t, width: undefined } : col)) }));

  const exportCSV = () => {
    const blob = new Blob(["﻿" + toCSV(data, values)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "folha").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "folha"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Totais no rodapé ─────────────────────────────────────
  const footer = useMemo(() => {
    return data.cols.map((col, c) => {
      if (col.type === "checkbox") {
        let done = 0, total = 0;
        for (let r = headerRows; r < data.rows; r++) {
          const has = data.cols.some((_, cc) => cc !== c && (data.cells[key(r, cc)] ?? "") !== "");
          if (!has && data.cells[key(r, c)] !== "TRUE") continue;
          total++;
          if (data.cells[key(r, c)] === "TRUE") done++;
        }
        return total ? `${done}/${total} feitos` : "";
      }
      if (!isNumericType(col.type)) return "";
      let sum = 0, any = false;
      for (let r = headerRows; r < data.rows; r++) {
        const v = values.get(key(r, c));
        if (typeof v === "number") { sum += v; any = true; }
      }
      return any ? `Σ ${formatValue(sum, col.type)}` : "";
    });
  }, [data, values, headerRows]);

  const saveBadge =
    save === "saving" ? (
      <span className="flex items-center gap-1 text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> A guardar…</span>
    ) : save === "error" ? (
      <span className="flex items-center gap-1 text-rose-600"><CloudOff className="w-3.5 h-3.5" /> Falhou — vou tentar de novo</span>
    ) : save === "dirty" ? (
      <span className="text-slate-400">Alterações por guardar…</span>
    ) : (
      <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" /> Guardado</span>
    );

  const btn = "h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap";

  return (
    <main className="p-3 sm:p-6 lg:p-8 space-y-3 w-full max-w-[1600px] mx-auto">
      {/* Barra superior */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4 flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={onBack} className={btn} title="Voltar às folhas">
          <ArrowLeft className="w-4 h-4" /> Folhas
        </button>
        <input
          value={title}
          onChange={(e) => { setTitle(e.target.value); markDirty(); }}
          placeholder="Título da folha"
          className="font-display flex-1 min-w-[180px] h-10 px-3 rounded-xl text-lg font-semibold border border-slate-200 bg-white focus:outline-none"
        />
        <select
          value={bizId}
          onChange={(e) => { setBizId(e.target.value); markDirty(); }}
          className="h-9 px-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white"
          title="Negócio"
        >
          <option value="">Geral (sem negócio)</option>
          {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <div className="text-xs font-semibold min-w-[150px]">{saveBadge}</div>
      </div>

      {/* Ferramentas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-1">Coluna {colName(sel.c)}</span>
        <select
          value={selType}
          onChange={(e) => setColType(e.target.value as ColumnType)}
          className="h-9 px-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white"
          title="Tipo da coluna selecionada"
        >
          {(Object.keys(TYPE_LABELS) as ColumnType[]).map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
        <span className="w-px h-6 bg-slate-200 mx-1" />
        <button type="button" className={btn} onClick={() => apply((d) => insertRow(d, sel.r))} title="Inserir linha acima da selecionada">
          <Rows3 className="w-4 h-4" /> Inserir linha
        </button>
        <button type="button" className={btn} onClick={() => { apply((d) => deleteRow(d, sel.r)); setSel((s) => ({ ...s, r: Math.max(0, s.r - (s.r >= data.rows - 1 ? 1 : 0)) })); }} title="Remover a linha selecionada">
          <Trash2 className="w-4 h-4" /> Linha {sel.r + 1}
        </button>
        <button type="button" className={btn} onClick={() => apply((d) => insertCol(d, sel.c))} title="Inserir coluna à esquerda da selecionada">
          <Columns3 className="w-4 h-4" /> Inserir coluna
        </button>
        <button type="button" className={btn} onClick={() => { apply((d) => deleteCol(d, sel.c)); setSel((s) => ({ ...s, c: Math.max(0, Math.min(s.c, data.cols.length - 2)) })); }} title="Remover a coluna selecionada">
          <Trash2 className="w-4 h-4" /> Coluna {colName(sel.c)}
        </button>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 px-2 cursor-pointer">
          <input type="checkbox" checked={Boolean(data.header)} onChange={(e) => apply((d) => ({ ...d, header: e.target.checked }))} className="w-4 h-4 accent-blue-600" />
          1.ª linha é cabeçalho
        </label>
        <span className="flex-1" />
        <button type="button" className={btn} onClick={exportCSV} title="Exportar para abrir no Excel">
          <Download className="w-4 h-4" /> Exportar CSV
        </button>
        <button
          type="button"
          className={cn(btn, "text-rose-600")}
          onClick={() => { if (confirm(`Eliminar a folha "${title}"? Esta ação não pode ser desfeita.`)) { dirty.current = false; deleteSheet(sheet.id); onBack(); } }}
        >
          <Trash2 className="w-4 h-4" /> Eliminar folha
        </button>
      </div>

      {/* Barra de fórmula */}
      <div className="bg-white rounded-xl border border-slate-200 flex items-center overflow-hidden">
        <span className="w-16 shrink-0 text-center text-xs font-bold text-slate-600 border-r border-slate-200 py-2.5 tabular-nums">
          {colName(sel.c)}{sel.r + 1}
        </span>
        <span className="px-2 text-slate-400 italic text-sm font-serif">fx</span>
        <input
          value={isCheckboxCell(sel.r, sel.c) ? (selRaw === "TRUE" ? "✓ Feito" : "Por fazer") : draft ?? selRaw}
          readOnly={isCheckboxCell(sel.r, sel.c)}
          onFocus={() => { if (draft === null && !isCheckboxCell(sel.r, sel.c)) setDraft(selRaw); }}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); commit("down"); }
            if (e.key === "Escape") { setDraft(null); focusGrid(); }
          }}
          onBlur={() => draft !== null && commit()}
          placeholder="Escreve um valor ou uma fórmula, ex: =SOMA(D2:D10)"
          className="flex-1 h-10 px-2 text-sm bg-transparent! border-0! outline-none font-mono"
        />
      </div>

      {/* Grelha */}
      <div
        ref={gridRef}
        tabIndex={0}
        onKeyDown={onGridKey}
        onPaste={onPaste}
        className="bg-white rounded-2xl border border-slate-200 overflow-auto max-h-[calc(100vh-330px)] min-h-[320px] outline-none focus:ring-2 focus:ring-blue-500/30"
        aria-label="Folha de cálculo"
      >
        <table className="border-separate border-spacing-0 text-[13px]" style={{ tableLayout: "fixed" }}>
          <colgroup>
            <col style={{ width: 48 }} />
            {data.cols.map((col, c) => <col key={c} style={{ width: col.width ?? defaultWidth(col.type) }} />)}
          </colgroup>
          <thead>
            <tr>
              <th className="sticky top-0 left-0 z-30 bg-slate-100 border-b border-r border-slate-200 h-8" />
              {data.cols.map((col, c) => (
                <th
                  key={c}
                  onMouseDown={() => setSel((s) => ({ ...s, c }))}
                  className={cn(
                    "sticky top-0 z-20 border-b border-r border-slate-200 h-8 text-[11px] font-semibold text-slate-500 select-none cursor-pointer",
                    c === sel.c ? "bg-blue-100 text-blue-800" : "bg-slate-100"
                  )}
                  title={TYPE_LABELS[col.type]}
                >
                  {colName(c)}
                  {col.type !== "text" && <span className="ml-1 text-[9.5px] font-medium opacity-70">{col.type === "currency" ? "€" : col.type === "percent" ? "%" : col.type === "checkbox" ? "✓" : col.type === "date" ? "data" : "#"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: data.rows }, (_, r) => {
              const isHeader = r < headerRows;
              return (
                <tr key={r}>
                  <td
                    onMouseDown={() => setSel((s) => ({ ...s, r }))}
                    className={cn(
                      "sticky left-0 z-10 border-b border-r border-slate-200 text-center text-[11px] font-semibold select-none cursor-pointer",
                      r === sel.r ? "bg-blue-100 text-blue-800" : "bg-slate-50 text-slate-500"
                    )}
                  >
                    {r + 1}
                  </td>
                  {data.cols.map((col, c) => {
                    const k = key(r, c);
                    const selected = sel.r === r && sel.c === c;
                    const editing = selected && draft !== null;
                    const v: CellValue | undefined = values.get(k);
                    const raw = data.cells[k] ?? "";
                    const checkbox = col.type === "checkbox" && !isHeader;
                    const numeric = !isHeader && (typeof v === "number" || isNumericType(col.type));
                    return (
                      <td
                        key={c}
                        onMouseDown={(e) => {
                          if (editing) return;
                          if (draft !== null) commit();
                          setSel({ r, c });
                          if (checkbox && (e.target as HTMLElement).closest("[data-check]")) toggleCheckbox(r, c);
                          // o próprio clique já põe o foco na grelha (tabIndex)
                        }}
                        onDoubleClick={() => !checkbox && setDraft(raw)}
                        className={cn(
                          "relative border-b border-r border-slate-200 h-9 px-2 truncate",
                          isHeader && "bg-slate-50 font-semibold text-slate-900",
                          numeric && "text-right tabular-nums",
                          v !== undefined && isError(v) && "text-rose-600 font-semibold",
                          selected && "outline-2 outline-blue-600 -outline-offset-2 z-[5] bg-blue-50/40 dark:bg-blue-500/15!"
                        )}
                        title={raw.startsWith("=") ? raw : undefined}
                      >
                        {editing ? (
                          <input
                            autoFocus
                            onFocus={(e) => {
                              const len = e.currentTarget.value.length;
                              e.currentTarget.setSelectionRange(len, len);
                            }}
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { e.preventDefault(); commit("down"); }
                              else if (e.key === "Tab") { e.preventDefault(); commit(e.shiftKey ? "left" : "right"); }
                              else if (e.key === "Escape") { e.preventDefault(); setDraft(null); focusGrid(); }
                            }}
                            onBlur={() => commit()}
                            className={cn("absolute inset-0 w-full h-full px-2 bg-white! border-0! outline-2 outline-blue-600 -outline-offset-2 text-[13px] font-mono", numeric && "text-right")}
                          />
                        ) : checkbox ? (
                          <span data-check className="flex items-center justify-center h-full cursor-pointer">
                            <span className={cn("w-5 h-5 rounded-md flex items-center justify-center", raw === "TRUE" ? "glass-check-on text-white" : "glass-check text-transparent")}>
                              <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            </span>
                          </span>
                        ) : raw.startsWith("=") && v === 0 && !emptyRows.has(r) ? (
                          ""
                        ) : (
                          formatValue(v, isHeader ? "text" : col.type)
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="sticky bottom-0 left-0 z-20 bg-slate-100 border-t border-r border-slate-200 h-8" />
              {footer.map((f, c) => (
                <td
                  key={c}
                  className={cn(
                    "sticky bottom-0 z-10 bg-slate-100 border-t border-r border-slate-200 h-8 px-2 text-[12px] font-bold text-slate-800 truncate",
                    isNumericType(data.cols[c].type) && "text-right tabular-nums"
                  )}
                >
                  {f}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="text-[11.5px] text-slate-500 px-1">
        Dica: escreve diretamente ou faz duplo clique para editar · Enter/Tab para avançar · cola várias células do Excel ·
        fórmulas: <span className="font-mono">=SOMA(D2:D10)</span>, <span className="font-mono">=B2*C2</span>, <span className="font-mono">=MÉDIA(…)</span>, <span className="font-mono">=SE(A2&gt;10;&quot;sim&quot;;&quot;não&quot;)</span>, MIN, MAX, CONTAR, ARRED
      </p>
    </main>
  );
}
