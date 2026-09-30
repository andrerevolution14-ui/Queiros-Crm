"use client";

import { useState, useEffect } from "react";
import { Note, Business } from "@/lib/types";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  Search, Plus, Trash2, FileText, Save,
  Bold, Italic, List, CheckSquare, Heading,
  Clock, Layers, Globe, PanelLeftClose, PanelLeftOpen,
  ArrowLeft, Folder, Edit3,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NoteEditorProps {
  notes: Note[];
  businesses?: Business[];
  onSaveNote: (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => Promise<Note | void>;
  onDeleteNote: (id: string) => Promise<void>;
  initialSelectedBusinessId?: string | null;
}

export function NoteEditor({
  notes,
  businesses = [],
  onSaveNote,
  onDeleteNote,
  initialSelectedBusinessId = null,
}: NoteEditorProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialSelectedBusinessId || "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isCategoryDrawerOpen, setIsCategoryDrawerOpen] = useState(true);

  // Mobile mode: "NOTE" (default, starts directly with note), "LIST" (notes list), "FOLDERS" (categories)
  const [mobileTab, setMobileTab] = useState<"NOTE" | "LIST" | "FOLDERS">("NOTE");

  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    notes[0]?.id ?? null
  );

  const [editingTitle, setEditingTitle] = useState(notes[0]?.title ?? "");
  const [editingContent, setEditingContent] = useState(notes[0]?.content ?? "");
  const [editingBizId, setEditingBizId] = useState<string | null>(
    notes[0]?.business_id ?? null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(notes.length === 0);

  // Helper para identificar se uma nota pertence à Inbox Geral
  const isGlobalInbox = (n: Note) =>
    !n.business_id || n.business_id === "null" || n.business_id === "";

  // Update if active note changes from outside
  useEffect(() => {
    if (activeNoteId && !isCreatingNew) {
      const found = notes.find((n) => n.id === activeNoteId);
      if (found) {
        setEditingTitle(found.title);
        setEditingContent(found.content);
        setEditingBizId(found.business_id ?? null);
      }
    } else if (notes.length > 0 && !activeNoteId && !isCreatingNew) {
      setActiveNoteId(notes[0].id);
      setEditingTitle(notes[0].title);
      setEditingContent(notes[0].content);
      setEditingBizId(notes[0].business_id ?? null);
    }
  }, [activeNoteId, notes, isCreatingNew]);

  // Filtrar notas: "ALL" inclui rigorosamente todas as notas (incluindo Inbox & Geral)
  const filteredNotes = notes.filter((n) => {
    if (selectedCategory === "GLOBAL") return isGlobalInbox(n);
    if (selectedCategory !== "ALL") return n.business_id === selectedCategory;

    // Se selectedCategory === "ALL", todas entram (negócios + inbox geral)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = n.title.toLowerCase().includes(q);
      const matchContent = n.content.toLowerCase().includes(q);
      const matchIndex = n.searchable_index?.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchIndex) return false;
    }

    return true;
  });

  const activeNote = notes.find((n) => n.id === activeNoteId);

  const handleSelectNote = (note: Note) => {
    setIsCreatingNew(false);
    setActiveNoteId(note.id);
    setEditingTitle(note.title);
    setEditingContent(note.content);
    setEditingBizId(note.business_id ?? null);
    setMobileTab("NOTE"); // On mobile, immediately open the note
  };

  const handleStartNewNote = () => {
    setIsCreatingNew(true);
    setActiveNoteId(null);
    setEditingTitle("");
    setEditingContent("");
    setEditingBizId(
      selectedCategory !== "ALL" && selectedCategory !== "GLOBAL"
        ? selectedCategory
        : null
    );
    setMobileTab("NOTE"); // On mobile, immediately jump into writing
  };

  const handleSave = async () => {
    if (!editingTitle.trim() && !editingContent.trim()) return;

    try {
      setIsSaving(true);
      await onSaveNote({
        id: isCreatingNew ? undefined : activeNoteId || undefined,
        title: editingTitle.trim() || "Sem título",
        content: editingContent,
        business_id: editingBizId,
      });
      setIsCreatingNew(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNoteWithConfirmation = async (id: string) => {
    if (!window.confirm("Tens a certeza que desejas eliminar esta nota?")) {
      return;
    }
    const remainingNotes = notes.filter((n) => n.id !== id);
    if (activeNoteId === id) {
      const nextNote = remainingNotes[0] || null;
      if (nextNote) {
        setActiveNoteId(nextNote.id);
        setEditingTitle(nextNote.title);
        setEditingContent(nextNote.content);
        setEditingBizId(nextNote.business_id ?? null);
        setIsCreatingNew(false);
      } else {
        setActiveNoteId(null);
        setEditingTitle("");
        setEditingContent("");
        setEditingBizId(null);
        setIsCreatingNew(true);
      }
    }
    await onDeleteNote(id);
  };

  const insertMarkdown = (prefix: string, suffix: string = "") => {
    const textarea = document.getElementById("note-content-area") as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = editingContent;
    const selectedText = current.substring(start, end);
    const replacement = `${prefix}${selectedText || "texto"}${suffix}`;

    const newContent = current.substring(0, start) + replacement + current.substring(end);
    setEditingContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + (selectedText.length || 5)
      );
    }, 50);
  };

  const getCategoryCount = (catId: string) => {
    if (catId === "ALL") return notes.length;
    if (catId === "GLOBAL") return notes.filter(isGlobalInbox).length;
    return notes.filter((n) => n.business_id === catId).length;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[640px] md:h-[780px] text-slate-900 relative w-full max-w-full">
      {/* Executive Accent Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-indigo-600 absolute top-0 left-0 z-10" />

      {/* ─── MOBILE NAVIGATION SWITCHER (Só visível em telas pequenas) ─── */}
      <div className="flex md:hidden items-center justify-between p-2 border-b border-slate-200 bg-slate-50 gap-1 pt-3.5">
        <button
          onClick={() => setMobileTab("NOTE")}
          className={cn(
            "flex-1 py-1.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5",
            mobileTab === "NOTE"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Edit3 className="w-3.5 h-3.5 text-teal-400" />
          <span className="truncate">{editingTitle.trim() ? editingTitle.slice(0, 15) : "Nota"}</span>
        </button>

        <button
          onClick={() => setMobileTab("LIST")}
          className={cn(
            "flex-1 py-1.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5",
            mobileTab === "LIST"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Notas ({filteredNotes.length})</span>
        </button>

        <button
          onClick={() => setMobileTab("FOLDERS")}
          className={cn(
            "py-1.5 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1",
            mobileTab === "FOLDERS"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Folder className="w-3.5 h-3.5 text-amber-500" />
          <span>Pastas</span>
        </button>
      </div>

      {/* ─── 1. Painel de Categorias & Negócios (Pastas) ─── */}
      <div
        className={cn(
          "flex-col transition-all duration-200 ease-in-out shrink-0 border-r border-slate-200 bg-slate-50/70 pt-2",
          // Em desktop respeita o drawer; em mobile só aparece se mobileTab === "FOLDERS"
          "hidden md:flex",
          mobileTab === "FOLDERS" && "flex w-full md:w-60",
          mobileTab !== "FOLDERS" && (isCategoryDrawerOpen ? "md:w-60" : "md:w-14 items-center")
        )}
      >
        {!isCategoryDrawerOpen ? (
          <div className="flex flex-col items-center py-3 px-1 h-full w-full">
            <button
              type="button"
              onClick={() => setIsCategoryDrawerOpen(true)}
              className="p-2.5 rounded-xl bg-white hover:bg-slate-100 text-teal-600 hover:text-teal-700 border border-slate-200 shadow-xs transition-all cursor-pointer touch-manipulation hover:scale-105 active:scale-95"
              title="Abrir Pastas & Categorias"
            >
              <PanelLeftOpen className="w-5 h-5 text-teal-600" />
            </button>

            <button
              type="button"
              onClick={() => setIsCategoryDrawerOpen(true)}
              className="mt-6 cursor-pointer [writing-mode:vertical-rl] rotate-180 text-xs font-black uppercase tracking-wider text-slate-500 hover:text-teal-700 transition-colors py-2 flex items-center gap-2"
              title="Abrir Pastas & Categorias"
            >
              <Layers className="w-3.5 h-3.5 text-teal-600 rotate-90" />
              <span>Pastas</span>
            </button>
          </div>
        ) : (
          <>
            <div className="p-3.5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                <Layers className="w-4 h-4 text-teal-600" />
                <span>Frentes & Pastas</span>
              </div>

              <button
                type="button"
                onClick={() => setIsCategoryDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors hidden md:block cursor-pointer touch-manipulation"
                title="Recolher painel"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

        {/* Lista de Categorias Navegável */}
        <div className="p-2 space-y-1 flex-1 overflow-y-auto">
          {/* Todas */}
          <button
            onClick={() => {
              setSelectedCategory("ALL");
              setMobileTab("LIST");
            }}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
              selectedCategory === "ALL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <div className="flex items-center gap-2.5 truncate">
              <FileText className="w-4 h-4 shrink-0 text-teal-400" />
              <span>Todas as Notas</span>
            </div>
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
              selectedCategory === "ALL" ? "bg-slate-800 text-slate-200" : "bg-white text-slate-600 border border-slate-200"
            )}>
              {getCategoryCount("ALL")}
            </span>
          </button>

          {/* Globais / Inbox */}
          <button
            onClick={() => {
              setSelectedCategory("GLOBAL");
              setMobileTab("LIST");
            }}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
              selectedCategory === "GLOBAL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <div className="flex items-center gap-2.5 truncate">
              <Globe className="w-4 h-4 shrink-0 text-cyan-400" />
              <span>Inbox & Geral</span>
            </div>
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
              selectedCategory === "GLOBAL" ? "bg-slate-800 text-slate-200" : "bg-white text-slate-600 border border-slate-200"
            )}>
              {getCategoryCount("GLOBAL")}
            </span>
          </button>

          {/* Business categories */}
          {businesses.length > 0 && (
            <div className="pt-3 pb-1 px-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
              Por Negócio
            </div>
          )}

          {businesses.map((b) => {
            const isSelected = selectedCategory === b.id;
            const count = getCategoryCount(b.id);
            return (
              <button
                key={b.id}
                onClick={() => {
                  setSelectedCategory(b.id);
                  setMobileTab("LIST");
                }}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
                  isSelected
                    ? "bg-white text-slate-900 border border-slate-300 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                    style={{ backgroundColor: b.color_code }}
                  />
                  <span className="truncate">{b.name.split("—")[0].trim()}</span>
                </div>
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold shrink-0"
                  style={{
                    backgroundColor: `${b.color_code}15`,
                    color: b.color_code,
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        </>
        )}
      </div>

      {/* ─── 2. Coluna Central: Lista de Notas ─── */}
      <div
        className={cn(
          "w-full md:w-80 flex-col h-full border-r border-slate-200 bg-white pt-2",
          // Em mobile só aparece se mobileTab === "LIST"
          "hidden md:flex",
          mobileTab === "LIST" && "flex"
        )}
      >
        <div className="p-3.5 space-y-2 border-b border-slate-200 bg-slate-50/50">
          <div className="flex items-center gap-2">
            {!isCategoryDrawerOpen && (
              <button
                type="button"
                onClick={() => setIsCategoryDrawerOpen(true)}
                className="hidden md:flex items-center gap-1.5 px-2.5 h-8.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-2xs"
                title="Abrir Pastas & Categorias"
              >
                <PanelLeftOpen className="w-4 h-4 text-teal-600" />
                <span>Pastas</span>
              </button>
            )}

            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquisar notas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8.5 pl-9 pr-3 rounded-xl text-xs font-medium focus:outline-none bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-800 transition-colors"
              />
            </div>

            <button
              onClick={handleStartNewNote}
              className="h-8.5 px-3 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-colors cursor-pointer touch-manipulation"
              title="Nova Nota"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
              <span>Nova</span>
            </button>
          </div>
        </div>

        {/* Lista de Notas */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-bold text-slate-800">Nenhuma nota encontrada.</p>
              <button
                onClick={handleStartNewNote}
                className="mt-2 text-xs font-bold text-teal-700 hover:underline cursor-pointer"
              >
                + Criar primeira nota
              </button>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = !isCreatingNew && activeNoteId === note.id;
              const formattedDate = format(new Date(note.updated_at), "dd MMM, HH:mm", {
                locale: pt,
              });
              const isGlobal = isGlobalInbox(note);
              const biz = businesses.find((b) => b.id === note.business_id);
              const bizColor = isGlobal ? "#0891b2" : biz?.color_code || "#94a3b8";

              return (
                <div
                  key={note.id}
                  onClick={() => handleSelectNote(note)}
                  style={{
                    borderLeftColor: isSelected ? bizColor : "transparent",
                    borderLeftWidth: "4px",
                  }}
                  className={cn(
                    "p-3.5 cursor-pointer transition-all text-left group relative",
                    isSelected
                      ? "bg-slate-50/90 shadow-2xs"
                      : "hover:bg-slate-50/50"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className={cn(
                      "text-xs sm:text-sm font-bold truncate flex-1",
                      isSelected ? "text-slate-900" : "text-slate-800"
                    )}>
                      {note.title || "Sem título"}
                    </h4>

                    {/* Botões de Ação Direta no Cartão (Editar / Eliminar) */}
                    <div className="flex items-center gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectNote(note);
                          setMobileTab("NOTE");
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition-colors cursor-pointer touch-manipulation"
                        title="Editar nota"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNoteWithConfirmation(note.id);
                        }}
                        className="p-1 rounded-md text-rose-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer touch-manipulation"
                        title="Eliminar nota"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-normal">
                    {(note.content || "").replace(/[#*`-]/g, "") || "Nota em branco..."}
                  </p>

                  <div className="flex items-center justify-between text-[11px] font-medium mt-2 text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formattedDate}
                    </span>

                    {isGlobal ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center gap-1">
                        <Globe className="w-2.5 h-2.5" />
                        Inbox & Geral
                      </span>
                    ) : biz ? (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                        style={{
                          backgroundColor: `${biz.color_code}15`,
                          color: biz.color_code,
                        }}
                      >
                        {biz.name.split("—")[0].trim()}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ─── 3. Coluna Direita: Editor de Nota (COMEÇA AQUI EM MOBILE) ─── */}
      <div
        className={cn(
          "flex-1 flex-col h-full bg-white pt-2",
          // Em mobile só aparece se mobileTab === "NOTE"
          "hidden md:flex",
          mobileTab === "NOTE" && "flex"
        )}
      >
        {/* Editor Toolbar */}
        <div className="p-3 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/50 flex-wrap">
          <div className="flex items-center gap-1">
            {/* Mobile Back button to Notes List */}
            <button
              type="button"
              onClick={() => setMobileTab("LIST")}
              className="md:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-black shadow-xs active:scale-95 transition-all cursor-pointer mr-1"
              title="Voltar à Lista de Notas"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span>Notas</span>
            </button>

            {!isCategoryDrawerOpen && (
              <button
                type="button"
                onClick={() => setIsCategoryDrawerOpen(true)}
                className="hidden md:flex p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-teal-700 transition-colors cursor-pointer mr-1"
                title="Expandir Pastas"
              >
                <PanelLeftOpen className="w-4 h-4 text-teal-600" />
              </button>
            )}

            <button
              onClick={() => insertMarkdown("### ")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Título"
            >
              <Heading className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("**", "**")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Negrito"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("\n- [ ] ")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              title="Checklist"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Business Assignment Dropdown */}
            <select
              value={editingBizId || ""}
              onChange={(e) => setEditingBizId(e.target.value || null)}
              className="h-8.5 px-2.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 focus:outline-none focus:border-slate-800 cursor-pointer max-w-[130px] sm:max-w-none truncate"
            >
              <option value="">Geral / Inbox</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name.split("—")[0].trim()}
                </option>
              ))}
            </select>

            {activeNote && !isCreatingNew && (
              <button
                type="button"
                onClick={() => handleDeleteNoteWithConfirmation(activeNote.id)}
                className="h-8.5 px-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                title="Eliminar Nota"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Eliminar</span>
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving}
              className={cn(
                "h-8.5 px-3.5 sm:px-4 rounded-xl text-xs font-black flex items-center gap-1.5 text-white shadow-xs transition-all cursor-pointer touch-manipulation",
                saveSuccess
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-slate-900 hover:bg-slate-800",
                isSaving && "opacity-50"
              )}
            >
              <Save className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
              <span>{isSaving ? "A guardar..." : saveSuccess ? "Guardado ✓" : "Guardar"}</span>
            </button>
          </div>
        </div>

        {/* Note Content Inputs */}
        <div className="p-4 sm:p-7 flex-1 flex flex-col space-y-3 sm:space-y-4 overflow-y-auto bg-white">
          <input
            type="text"
            placeholder="Título da Nota..."
            value={editingTitle}
            onChange={(e) => setEditingTitle(e.target.value)}
            className="w-full text-lg sm:text-2xl font-black bg-transparent border-none focus:outline-none tracking-tight text-slate-900 placeholder:text-slate-400"
          />

          {activeNote && !isCreatingNew && (
            <div className="flex items-center gap-3 text-[11px] font-medium pb-2 border-b border-slate-100 text-slate-400">
              <span>
                Última edição: {format(new Date(activeNote.updated_at), "dd/MM/yyyy HH:mm")}
              </span>
            </div>
          )}

          <textarea
            id="note-content-area"
            placeholder="Escreve aqui a tua nota, guião WhatsApp, fornecedores ou estratégias..."
            value={editingContent}
            onChange={(e) => setEditingContent(e.target.value)}
            className="w-full flex-1 bg-transparent border-none text-xs sm:text-sm focus:outline-none resize-none leading-relaxed text-slate-800 placeholder:text-slate-400 font-sans min-h-[300px]"
          />
        </div>
      </div>
    </div>
  );
}
