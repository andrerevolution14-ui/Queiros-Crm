"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, CheckSquare, FileText, Calendar, Building2, Plus, ArrowRight, X, Sparkles, Globe, ExternalLink } from "lucide-react";
import { api } from "@/lib/api-client";
import { Task, Note, Event, Business, Website } from "@/lib/types";
import { cn } from "@/lib/utils";
import { stripHtml } from "@/lib/note-utils";

interface CommandBarProps {
  isOpen: boolean;
  onClose: () => void;
  businesses: Business[];
  onOpenNewTaskModal?: () => void;
  onOpenNewEventModal?: () => void;
}

export function CommandBar({ isOpen, onClose, businesses, onOpenNewTaskModal, onOpenNewEventModal }: CommandBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      inputRef.current?.focus();
      // Load searchable data
      setIsLoading(true);
      Promise.all([api.getTasks(), api.getNotes(), api.getEvents(), api.getWebsites()])
        .then(([t, n, e, w]) => {
          setTasks(t);
          setNotes(n);
          setEvents(e);
          setWebsites(w);
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    }
  }, [isOpen]);

  // Keyboard shortcut listener for Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const filteredBusinesses = businesses.filter(
    (b) => !q || b.name.toLowerCase().includes(q) || b.description?.toLowerCase().includes(q)
  );

  const filteredWebsites = websites.filter(
    (w) => !q || w.name.toLowerCase().includes(q) || w.url.toLowerCase().includes(q)
  );

  const filteredTasks = tasks.filter(
    (t) => !q || t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
  );

  const filteredNotes = notes.filter(
    (n) => !q || n.title.toLowerCase().includes(q) || stripHtml(n.content).toLowerCase().includes(q)
  );

  const filteredEvents = events.filter(
    (e) => !q || e.title.toLowerCase().includes(q)
  );

  const totalResults =
    (q ? filteredBusinesses.length : 0) +
    filteredWebsites.length +
    filteredTasks.length +
    filteredNotes.length +
    filteredEvents.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-3 sm:p-4 animate-in cursor-pointer touch-manipulation overflow-y-auto"
      style={{ background: "rgba(15, 23, 42, 0.45)", backdropFilter: "blur(8px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[#e2e8f0] overflow-hidden flex flex-col max-h-[85vh] text-slate-900 relative cursor-default my-auto sm:my-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Straight accent header line */}
        <div className="h-1.5 w-full bg-[#0d9488] absolute top-0 left-0" />

        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#e2e8f0] flex items-center gap-3 bg-[#f8fafc] pt-5">
          <Search className="w-5 h-5 text-[#0d9488] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Pesquisar em tudo... negócios, tarefas, notas, cláusulas, fornecedores LGS..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-[15px] font-medium bg-transparent border-none focus:outline-none text-slate-900 placeholder:text-slate-400"
          />
          {query ? (
            <button onClick={() => setQuery("")} className="p-1 rounded-lg hover:bg-slate-200 text-slate-500">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="text-[11px] font-bold text-[#0d9488] bg-[#f0fdfa] px-2 py-0.5 rounded-md border border-[#99f6e4]">
              ESC
            </span>
          )}
        </div>

        {/* Quick Actions if query is empty */}
        {!query && (
          <div className="p-4 bg-[#f8fafc] border-b border-[#e2e8f0]">
            <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block mb-2">
              Ações Rápidas
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {onOpenNewTaskModal && (
                <button
                  onClick={() => { onClose(); onOpenNewTaskModal(); }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#cbd5e1] hover:border-[#0d9488] text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0d9488]" />
                  <span>Nova Tarefa</span>
                </button>
              )}
              {onOpenNewEventModal && (
                <button
                  onClick={() => { onClose(); onOpenNewEventModal(); }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#cbd5e1] hover:border-[#0d9488] text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 transition-colors shadow-2xs"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#0d9488]" />
                  <span>Agendar Evento</span>
                </button>
              )}
              <button
                onClick={() => { onClose(); router.push("/notes"); }}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#cbd5e1] hover:border-[#0d9488] text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <FileText className="w-3.5 h-3.5 text-[#0d9488]" />
                <span>Base de Conhecimento</span>
              </button>
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="overflow-y-auto p-3 space-y-4 flex-1">
          {isLoading && (
            <div className="py-8 text-center text-xs text-slate-500">
              A carregar base de dados...
            </div>
          )}

          {/* Negócios */}
          {filteredBusinesses.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Negócios ({filteredBusinesses.length})</span>
              </div>
              <div className="space-y-1">
                {filteredBusinesses.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { onClose(); router.push(`/businesses/${b.id}`); }}
                    className="w-full p-2.5 rounded-lg hover:bg-[#f8fafc] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color_code }} />
                      <div>
                        <span className="text-sm font-bold text-slate-900 group-hover:text-[#0d9488] transition-colors">
                          {b.name}
                        </span>
                        {b.description && (
                          <p className="text-xs text-slate-500 line-clamp-1">{b.description}</p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0d9488] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Websites & Plataformas */}
          {filteredWebsites.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Websites & Plataformas ({filteredWebsites.length})</span>
              </div>
              <div className="space-y-1">
                {filteredWebsites.slice(0, 4).map((w) => {
                  const fullUrl = w.url.startsWith("http") ? w.url : `https://${w.url}`;
                  const biz = businesses.find((b) => b.id === w.business_id);
                  return (
                    <button
                      key={w.id}
                      onClick={() => {
                        onClose();
                        window.open(fullUrl, "_blank", "noopener,noreferrer");
                      }}
                      className="w-full p-2.5 rounded-lg hover:bg-[#f8fafc] text-left flex items-center justify-between group transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Globe className="w-4 h-4 text-teal-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-semibold text-slate-900 block truncate">
                            {w.name}
                          </span>
                          <p className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                            <span>{w.url}</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {biz && (
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded border"
                            style={{
                              backgroundColor: `${biz.color_code}15`,
                              color: biz.color_code,
                              borderColor: `${biz.color_code}35`,
                            }}
                          >
                            {biz.name.split(" ")[0]}
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                          Abrir ↗
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tarefas */}
          {filteredTasks.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Tarefas ({filteredTasks.length})</span>
              </div>
              <div className="space-y-1">
                {filteredTasks.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { onClose(); router.push("/tasks"); }}
                    className="w-full p-2.5 rounded-lg hover:bg-[#f8fafc] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckSquare className="w-4 h-4 text-[#0d9488] shrink-0" />
                      <div className="min-w-0">
                        <span className={cn("text-xs sm:text-sm font-semibold text-slate-900 block truncate", t.status === "DONE" && "line-through text-slate-400")}>
                          {t.title}
                        </span>
                        {t.description && (
                          <p className="text-[11px] text-slate-500 truncate">{t.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#f8fafc] text-slate-700 border border-[#cbd5e1] shrink-0">
                      {t.status === "DONE" ? "Feita" : "Pendente"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Notas & Recursos */}
          {filteredNotes.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Notas & Recursos ({filteredNotes.length})</span>
              </div>
              <div className="space-y-1">
                {filteredNotes.slice(0, 5).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => { onClose(); router.push("/notes"); }}
                    className="w-full p-2.5 rounded-lg hover:bg-[#f8fafc] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#0d9488] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 block truncate">
                          {n.title || "Sem título"}
                        </span>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {stripHtml(n.content)}
                        </p>
                      </div>
                    </div>
                    {n.business ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#f0fdfa] text-[#0d9488] border border-[#99f6e4] shrink-0">
                        {n.business.name.split(" ")[0]}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#f8fafc] text-slate-600 border border-[#cbd5e1] shrink-0">
                        Inbox Global
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Eventos */}
          {filteredEvents.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Agenda & Eventos ({filteredEvents.length})</span>
              </div>
              <div className="space-y-1">
                {filteredEvents.slice(0, 3).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => { onClose(); router.push("/calendar"); }}
                    className="w-full p-2.5 rounded-lg hover:bg-[#f8fafc] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#0d9488] shrink-0" />
                      <div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-900">
                          {e.title}
                        </span>
                        <p className="text-[11px] text-slate-500">
                          {new Date(e.date).toLocaleDateString("pt-PT")} • {e.start_time || "Dia todo"}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query && totalResults === 0 && !isLoading && (
            <div className="py-12 text-center text-xs text-slate-500">
              <Sparkles className="w-6 h-6 mx-auto mb-2 text-[#0d9488] opacity-40" />
              Nenhum resultado encontrado para "{query}".
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] flex items-center justify-between text-[11px] text-slate-500">
          <span>Navega com clique ou Enter</span>
          <span className="font-bold text-[#0d9488]">Centenario CRM</span>
        </div>
      </div>
    </div>
  );
}
