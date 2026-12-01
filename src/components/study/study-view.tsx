"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, ChevronDown, ExternalLink, GraduationCap, Pause, Play, Plus, Trash2 } from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import type { StudyItem } from "@/lib/types";
import { cn } from "@/lib/utils";

function sortStudies(items: StudyItem[]) {
  const rank = (s: string) => (s === "STUDYING" ? 0 : s === "TODO" ? 1 : 2);
  return [...items].sort(
    (a, b) => rank(a.status) - rank(b.status) || new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

function safeUrl(url?: string | null) {
  if (!url) return null;
  const u = url.trim();
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[\w-]+(\.[\w-]+)+/.test(u)) return `https://${u}`;
  return null;
}

// ─────────────────────────────────────────────────────────────
// Adicionar rapidamente
// ─────────────────────────────────────────────────────────────
function QuickAddStudy({ compact = false, topics = [] as string[] }) {
  const { saveStudy } = useCRM();
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [url, setUrl] = useState("");

  const submit = () => {
    if (!title.trim()) return;
    saveStudy({ title, topic: topic || null, url: url || null });
    setTitle("");
    setUrl("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn("flex gap-2", compact ? "flex-row" : "flex-col sm:flex-row")}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={compact ? "O que tens de estudar?" : "O que tens de estudar? (ex: Fiscalidade de mais-valias)"}
        className="flex-1 min-w-0 h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none"
      />
      {!compact && (
        <>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            list="study-topics"
            placeholder="Tema (opcional)"
            className="sm:w-44 h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none"
          />
          <datalist id="study-topics">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Link (opcional)"
            className="sm:w-56 h-10 px-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none"
          />
        </>
      )}
      <button
        type="submit"
        disabled={!title.trim()}
        className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
      >
        <Plus className="w-4 h-4" />
        {!compact && <span>Adicionar</span>}
      </button>
    </form>
  );
}

// ─────────────────────────────────────────────────────────────
// Linha de um estudo
// ─────────────────────────────────────────────────────────────
function StudyRow({ item, compact = false }: { item: StudyItem; compact?: boolean }) {
  const { saveStudy, deleteStudy } = useCRM();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(item.notes ?? "");
  const done = item.status === "DONE";
  const studying = item.status === "STUDYING";
  const link = safeUrl(item.url);

  return (
    <div className={cn("rounded-xl border border-slate-200 bg-white", done && "opacity-60")}>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <button
          type="button"
          onClick={() => saveStudy({ id: item.id, status: done ? "TODO" : "DONE" })}
          className={cn(
            "w-6 h-6 shrink-0 rounded-full flex items-center justify-center cursor-pointer",
            done ? "glass-check-on text-white" : "glass-check text-transparent hover:text-slate-400"
          )}
          title={done ? "Voltar a pôr para estudar" : "Marcar como estudado"}
        >
          <Check className="w-3.5 h-3.5" strokeWidth={3} />
        </button>

        <button
          type="button"
          onClick={() => !compact && setOpen((o) => !o)}
          className={cn("flex-1 min-w-0 text-left", !compact && "cursor-pointer")}
        >
          <div className={cn("text-[13px] font-semibold text-slate-900 truncate", done && "line-through")}>{item.title}</div>
          {(item.topic || studying) && (
            <div className="flex items-center gap-1.5 mt-0.5">
              {studying && (
                <span className="text-[10px] font-bold uppercase tracking-wide text-teal-700">A estudar agora</span>
              )}
              {item.topic && <span className="text-[11px] text-slate-500 truncate">{item.topic}</span>}
            </div>
          )}
        </button>

        {link && (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100"
            title="Abrir link"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}

        {!done && (
          <button
            type="button"
            onClick={() => saveStudy({ id: item.id, status: studying ? "TODO" : "STUDYING" })}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            title={studying ? "Pausar" : "Começar a estudar"}
          >
            {studying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}

        {!compact && (
          <>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              title="Notas"
            >
              <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
            </button>
            <button
              type="button"
              onClick={() => confirm(`Eliminar "${item.title}"?`) && deleteStudy(item.id)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
              title="Eliminar"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {open && !compact && (
        <div className="px-3 pb-3">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== (item.notes ?? "") && saveStudy({ id: item.id, notes })}
            rows={4}
            placeholder="Notas, resumo, o que já aprendeste… (guarda ao sair do campo)"
            className="w-full p-3 rounded-xl text-sm border border-slate-200 bg-white focus:outline-none resize-y"
          />
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Página completa /estudar
// ─────────────────────────────────────────────────────────────
export function StudyView() {
  const { studies } = useCRM();
  const [showDone, setShowDone] = useState(false);
  const [topicFilter, setTopicFilter] = useState<string>("ALL");

  const topics = useMemo(
    () => Array.from(new Set(studies.map((s) => s.topic).filter((t): t is string => Boolean(t)))).sort(),
    [studies]
  );
  const filtered = sortStudies(studies).filter((s) => topicFilter === "ALL" || s.topic === topicFilter);
  const active = filtered.filter((s) => s.status === "STUDYING");
  const todo = filtered.filter((s) => s.status === "TODO");
  const done = filtered.filter((s) => s.status === "DONE");

  return (
    <main className="p-3 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl glass-orb flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">A Estudar</h2>
            <p className="text-xs text-slate-500">Temas para aprofundar quando tiveres tempo. Não são tarefas — não têm prazo.</p>
          </div>
        </div>
        <QuickAddStudy topics={topics} />
      </div>

      {topics.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {["ALL", ...topics].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicFilter(t)}
              className={cn(
                "h-8 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer",
                topicFilter === t ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
              )}
            >
              {t === "ALL" ? "Todos os temas" : t}
            </button>
          ))}
        </div>
      )}

      {active.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">A estudar agora</h3>
          {active.map((s) => <StudyRow key={s.id} item={s} />)}
        </section>
      )}

      <section className="space-y-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Para estudar</h3>
        {todo.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-white/60">
            <BookOpen className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">Nada pendente para estudar.</p>
            <p className="text-xs text-slate-400">Adiciona em cima o próximo tema.</p>
          </div>
        ) : (
          todo.map((s) => <StudyRow key={s.id} item={s} />)
        )}
      </section>

      {done.length > 0 && (
        <section className="space-y-2">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronDown className={cn("w-4 h-4 transition-transform", showDone && "rotate-180")} />
            {showDone ? "Esconder o que já estudei" : "Ver o que já estudei"}
          </button>
          {showDone && done.map((s) => <StudyRow key={s.id} item={s} />)}
        </section>
      )}
    </main>
  );
}

// ─────────────────────────────────────────────────────────────
// Painel compacto para o Dashboard
// ─────────────────────────────────────────────────────────────
export function StudyPanel() {
  const { studies } = useCRM();
  const open = sortStudies(studies).filter((s) => s.status !== "DONE");

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="p-4 flex items-center justify-between gap-2 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl glass-orb flex items-center justify-center">
            <GraduationCap className="w-4.5 h-4.5" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">A Estudar</h3>
            <p className="text-[11px] text-slate-500">Para quando tiveres tempo</p>
          </div>
        </div>
        <Link href="/estudar" className="text-xs font-semibold text-teal-700 hover:underline">
          Ver tudo
        </Link>
      </div>
      <div className="p-3 space-y-2">
        <QuickAddStudy compact />
        {open.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-3">Sem temas pendentes.</p>
        ) : (
          open.slice(0, 5).map((s) => <StudyRow key={s.id} item={s} compact />)
        )}
        {open.length > 5 && (
          <Link href="/estudar" className="block text-center text-xs font-semibold text-slate-500 hover:text-slate-900 pt-1">
            + mais temas
          </Link>
        )}
      </div>
    </div>
  );
}
