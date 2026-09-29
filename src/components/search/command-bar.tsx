"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, CheckSquare, FileText, Calendar, Building2, Plus, ArrowRight, X, Sparkles } from "lucide-react";
import { api } from "@/lib/api-client";
import { Task, Note, Event, Business } from "@/lib/types";
import { cn } from "@/lib/utils";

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
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      inputRef.current?.focus();
      // Load searchable data
      setIsLoading(true);
      Promise.all([api.getTasks(), api.getNotes(), api.getEvents()])
        .then(([t, n, e]) => {
          setTasks(t);
          setNotes(n);
          setEvents(e);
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

  const filteredTasks = tasks.filter(
    (t) => !q || t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
  );

  const filteredNotes = notes.filter(
    (n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  );

  const filteredEvents = events.filter(
    (e) => !q || e.title.toLowerCase().includes(q)
  );

  const totalResults =
    (q ? filteredBusinesses.length : 0) +
    filteredTasks.length +
    filteredNotes.length +
    filteredEvents.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 animate-in"
      style={{ background: "rgba(0, 0, 0, 0.7)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#121215] rounded-2xl shadow-2xl border border-[#27272a] overflow-hidden flex flex-col max-h-[80vh] text-[#f4f4f6]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-[#222226] flex items-center gap-3 bg-[#141418]">
          <Search className="w-5 h-5 text-[#f59e0b] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Pesquisar em tudo... negócios, tarefas, notas, cláusulas, fornecedores LGS..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 text-[15px] font-medium bg-transparent border-none focus:outline-none text-[#f4f4f6] placeholder:text-[#71717a]"
          />
          {query ? (
            <button onClick={() => setQuery("")} className="p-1 rounded-lg hover:bg-[#1f1f25] text-[#a1a1aa]">
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-[#a1a1aa] bg-[#1a1a20] px-2 py-0.5 rounded-md border border-[#27272a]">
              ESC
            </span>
          )}
        </div>

        {/* Quick Actions if query is empty */}
        {!query && (
          <div className="p-4 bg-[#0e0e12] border-b border-[#222226]">
            <span className="text-[10px] font-bold text-[#71717a] tracking-wider uppercase block mb-2">
              Ações Rápidas
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {onOpenNewTaskModal && (
                <button
                  onClick={() => { onClose(); onOpenNewTaskModal(); }}
                  className="px-3 py-1.5 rounded-xl bg-[#18181c] border border-[#27272a] hover:border-[#f59e0b]/50 text-xs font-semibold text-[#f4f4f6] flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 text-[#f59e0b]" />
                  <span>Nova Tarefa</span>
                </button>
              )}
              {onOpenNewEventModal && (
                <button
                  onClick={() => { onClose(); onOpenNewEventModal(); }}
                  className="px-3 py-1.5 rounded-xl bg-[#18181c] border border-[#27272a] hover:border-[#f59e0b]/50 text-xs font-semibold text-[#f4f4f6] flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#f59e0b]" />
                  <span>Agendar Evento</span>
                </button>
              )}
              <button
                onClick={() => { onClose(); router.push("/notes"); }}
                className="px-3 py-1.5 rounded-xl bg-[#18181c] border border-[#27272a] hover:border-[#f59e0b]/50 text-xs font-semibold text-[#f4f4f6] flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <FileText className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Base de Conhecimento</span>
              </button>
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="overflow-y-auto p-3 space-y-4 flex-1">
          {isLoading && (
            <div className="py-8 text-center text-xs text-[#71717a]">
              A carregar base de dados...
            </div>
          )}

          {/* Negócios */}
          {filteredBusinesses.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717a] flex items-center justify-between">
                <span>Negócios ({filteredBusinesses.length})</span>
              </div>
              <div className="space-y-1">
                {filteredBusinesses.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { onClose(); router.push(`/businesses/${b.id}`); }}
                    className="w-full p-2.5 rounded-xl hover:bg-[#18181c] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color_code }} />
                      <div>
                        <span className="text-sm font-bold text-[#f4f4f6] group-hover:text-[#f59e0b] transition-colors">
                          {b.name}
                        </span>
                        {b.description && (
                          <p className="text-xs text-[#a1a1aa] line-clamp-1">{b.description}</p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#71717a] opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tarefas */}
          {filteredTasks.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
                <span>Tarefas ({filteredTasks.length})</span>
              </div>
              <div className="space-y-1">
                {filteredTasks.slice(0, 5).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { onClose(); router.push("/tasks"); }}
                    className="w-full p-2.5 rounded-xl hover:bg-[#18181c] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckSquare className="w-4 h-4 text-[#f59e0b] shrink-0" />
                      <div className="min-w-0">
                        <span className={cn("text-xs sm:text-sm font-semibold text-[#f4f4f6] block truncate", t.status === "DONE" && "line-through text-[#71717a]")}>
                          {t.title}
                        </span>
                        {t.description && (
                          <p className="text-[11px] text-[#a1a1aa] truncate">{t.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#27272a] text-[#a1a1aa] shrink-0">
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
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
                <span>Notas & Recursos ({filteredNotes.length})</span>
              </div>
              <div className="space-y-1">
                {filteredNotes.slice(0, 5).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => { onClose(); router.push("/notes"); }}
                    className="w-full p-2.5 rounded-xl hover:bg-[#18181c] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#f59e0b] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-[#f4f4f6] block truncate">
                          {n.title || "Sem título"}
                        </span>
                        <p className="text-[11px] text-[#a1a1aa] line-clamp-1">
                          {(n.content || "").replace(/[#*`-]/g, "")}
                        </p>
                      </div>
                    </div>
                    {n.business ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#261c06] text-[#f59e0b] border border-[#f59e0b]/40 shrink-0">
                        {n.business.name.split(" ")[0]}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#27272a] text-[#a1a1aa] shrink-0">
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
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717a]">
                <span>Agenda & Eventos ({filteredEvents.length})</span>
              </div>
              <div className="space-y-1">
                {filteredEvents.slice(0, 3).map((e) => (
                  <button
                    key={e.id}
                    onClick={() => { onClose(); router.push("/calendar"); }}
                    className="w-full p-2.5 rounded-xl hover:bg-[#18181c] text-left flex items-center justify-between group transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Calendar className="w-4 h-4 text-[#f59e0b] shrink-0" />
                      <div>
                        <span className="text-xs sm:text-sm font-semibold text-[#f4f4f6]">
                          {e.title}
                        </span>
                        <p className="text-[11px] text-[#a1a1aa]">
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
            <div className="py-12 text-center text-xs text-[#71717a]">
              <Sparkles className="w-6 h-6 mx-auto mb-2 text-[#f59e0b] opacity-40" />
              Nenhum resultado encontrado para "{query}".
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-[#141418] border-t border-[#222226] flex items-center justify-between text-[11px] text-[#71717a]">
          <span>Navega com clique ou Enter</span>
          <span className="font-semibold text-[#f59e0b]">Segundo Cérebro Queirós</span>
        </div>
      </div>
    </div>
  );
}
