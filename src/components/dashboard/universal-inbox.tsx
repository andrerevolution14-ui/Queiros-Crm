"use client";

import { useState } from "react";
import { Note, Business } from "@/lib/types";
import { api } from "@/lib/api-client";
import { Lightbulb, Send, Check, ArrowRight, Trash2, CheckSquare, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface UniversalInboxProps {
  inboxNotes: Note[];
  businesses: Business[];
  onRefresh: () => void;
}

export function UniversalInbox({ inboxNotes, businesses, onRefresh }: UniversalInboxProps) {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);
  const [triageBizId, setTriageBizId] = useState<Record<string, string>>({});

  const handleCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const lines = content.trim().split("\n");
      const title = lines[0].slice(0, 60);
      const body = content.trim();

      await api.createNote({
        title,
        content: body,
        business_id: null, // Global Inbox
      });

      setContent("");
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
      onRefresh();
    } catch (err) {
      console.error("Erro ao capturar nota na Inbox:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssignBusiness = async (note: Note, bizId: string) => {
    if (!bizId) return;
    try {
      await api.updateNote(note.id, {
        business_id: bizId === "NONE" ? null : bizId,
      });
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
      onRefresh();
    } catch (err) {
      console.error("Erro ao triar nota:", err);
    }
  };

  const handleConvertToTask = async (note: Note) => {
    try {
      await api.createTask({
        title: note.title,
        description: note.content,
        priority: "MEDIUM",
        status: "TODO",
        business_id: businesses[0]?.id || "",
      });
      await api.deleteNote(note.id);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
      onRefresh();
    } catch (err) {
      console.error("Erro ao converter em tarefa:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteNote(id);
      window.dispatchEvent(new CustomEvent("crm:data-changed"));
      onRefresh();
    } catch (err) {
      console.error("Erro ao eliminar da Inbox:", err);
    }
  };

  const rawNotes = inboxNotes.filter((n) => !n.business_id);

  return (
    <div className="bg-white rounded-2xl border border-[#eae5dc] shadow-sm overflow-hidden transition-all">
      {/* Header */}
      <div className="p-4 sm:px-5 sm:py-4 flex items-center justify-between bg-[#fdfcf9] border-b border-[#eae5dc]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center text-[#d97706] shadow-2xs">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#1c1917]">
                Captura Universal & Brain Dump
              </h3>
              {rawNotes.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e] border border-[#fde68a]">
                  {rawNotes.length} por triar
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#78716c] hidden sm:block">
              Guarda ideias brutas, notas fiscais (Wyoming/Estónia) ou materiais LGS antes de triar
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1.5 rounded-lg text-[#78716c] hover:bg-[#f5f2eb] transition-colors"
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Quick Input Bar */}
          <form onSubmit={handleCapture} className="flex gap-2">
            <input
              type="text"
              placeholder="Ideia rápida, fornecedor LGS, otimização fiscal... Escreve e prime Enter ↵"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="flex-1 h-10 px-4 rounded-xl bg-[#fbfaf8] border border-[#ded8cd] text-xs sm:text-sm font-medium text-[#1c1917] placeholder:text-[#a8a29e] focus:outline-none focus:border-[#d97706] focus:bg-white transition-all shadow-2xs"
            />
            <button
              type="submit"
              disabled={!content.trim() || isSubmitting}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#d97706] to-[#f59e0b] hover:from-[#b45309] hover:to-[#d97706] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Capturar</span>
            </button>
          </form>

          {/* Raw notes triage list */}
          {rawNotes.length > 0 && (
            <div className="space-y-2 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c827a] block">
                Itens na Caixa de Entrada para Triar:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {rawNotes.slice(0, 6).map((note) => (
                  <div
                    key={note.id}
                    className="p-3 rounded-xl bg-[#faf8f5] border border-[#eae5dc] flex flex-col justify-between gap-2.5 hover:border-[#ded8cd] transition-all"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-[#1c1917] block truncate">
                        {note.title}
                      </span>
                      <p className="text-[11px] text-[#78716c] line-clamp-2 mt-0.5">
                        {note.content}
                      </p>
                    </div>

                    {/* Triage action bar */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#f0ece4] text-[11px]">
                      {/* Assign to Business */}
                      <select
                        onChange={(e) => handleAssignBusiness(note, e.target.value)}
                        defaultValue=""
                        className="h-7 px-2 rounded-lg bg-white border border-[#ded8cd] text-[11px] font-semibold text-[#57534e] focus:outline-none focus:border-[#d97706] cursor-pointer"
                      >
                        <option value="" disabled>
                          Triar para negócio...
                        </option>
                        {businesses.map((b) => (
                          <option key={b.id} value={b.id}>
                            → {b.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleConvertToTask(note)}
                          className="h-7 px-2 rounded-lg bg-white border border-[#ded8cd] hover:border-[#d97706] text-[#57534e] hover:text-[#d97706] font-semibold text-[10.5px] flex items-center gap-1 transition-colors"
                          title="Converter em Tarefa"
                        >
                          <CheckSquare className="w-3 h-3 text-[#d97706]" />
                          <span>Tarefa</span>
                        </button>
                        <button
                          onClick={() => handleDelete(note.id)}
                          className="p-1 rounded-lg text-[#a8a29e] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
