"use client";

import { useState } from "react";
import { Note, Business } from "@/lib/types";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  Search, Plus, Trash2, FileText, Save,
  Bold, Italic, List, CheckSquare, Heading,
  Clock, Layers, Globe, PanelLeftClose, PanelLeftOpen,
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
  }) => Promise<void>;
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
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    notes[0]?.id ?? null
  );

  const [editingTitle, setEditingTitle] = useState("");
  const [editingContent, setEditingContent] = useState("");
  const [editingBizId, setEditingBizId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Filtrar notas
  const filteredNotes = notes.filter((n) => {
    if (selectedCategory === "GLOBAL" && n.business_id !== null) return false;
    if (
      selectedCategory !== "ALL" &&
      selectedCategory !== "GLOBAL" &&
      n.business_id !== selectedCategory
    ) {
      return false;
    }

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
    } finally {
      setIsSaving(false);
    }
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
    if (catId === "GLOBAL") return notes.filter((n) => n.business_id === null).length;
    return notes.filter((n) => n.business_id === catId).length;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row h-[780px] text-slate-900 relative">
      {/* Executive Multi-color Accent Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-blue-600 via-amber-500 via-purple-600 to-indigo-600 absolute top-0 left-0 z-10" />

      {/* 1. Painel Lateral de Categorias & Negócios */}
      <div
        className={cn(
          "flex flex-col transition-all duration-200 ease-in-out shrink-0 border-r border-slate-200 bg-slate-50/70 pt-2",
          isCategoryDrawerOpen ? "w-full md:w-60" : "w-14"
        )}
      >
        <div className="p-3.5 flex items-center justify-between border-b border-slate-200">
          {isCategoryDrawerOpen ? (
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
              <Layers className="w-4 h-4 text-teal-600" />
              <span>Frentes & Pastas</span>
            </div>
          ) : (
            <Layers className="w-4 h-4 text-teal-600 mx-auto" />
          )}

          <button
            onClick={() => setIsCategoryDrawerOpen(!isCategoryDrawerOpen)}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer touch-manipulation"
            title={isCategoryDrawerOpen ? "Recolher painel" : "Expandir painel"}
          >
            {isCategoryDrawerOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Lista de Categorias Navegável */}
        <div className="p-2 space-y-1 flex-1 overflow-y-auto">
          {/* Todas */}
          <button
            onClick={() => setSelectedCategory("ALL")}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
              selectedCategory === "ALL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            )}
            title="Todas as Notas"
          >
            <div className="flex items-center gap-2.5 truncate">
              <FileText className="w-4 h-4 shrink-0 text-teal-400" />
              {isCategoryDrawerOpen && <span className="truncate">Todas as Notas</span>}
            </div>
            {isCategoryDrawerOpen && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
                selectedCategory === "ALL" ? "bg-slate-800 text-slate-200" : "bg-white text-slate-600 border border-slate-200"
              )}>
                {getCategoryCount("ALL")}
              </span>
            )}
          </button>

          {/* Globais / Inbox */}
          <button
            onClick={() => setSelectedCategory("GLOBAL")}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
              selectedCategory === "GLOBAL"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            )}
            title="Inbox Global & Brain Dump"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Globe className="w-4 h-4 shrink-0 text-cyan-400" />
              {isCategoryDrawerOpen && <span className="truncate">Inbox & Geral</span>}
            </div>
            {isCategoryDrawerOpen && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
                selectedCategory === "GLOBAL" ? "bg-slate-800 text-slate-200" : "bg-white text-slate-600 border border-slate-200"
              )}>
                {getCategoryCount("GLOBAL")}
              </span>
            )}
          </button>

          {/* Business categories */}
          {businesses.length > 0 && isCategoryDrawerOpen && (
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
                onClick={() => setSelectedCategory(b.id)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer touch-manipulation",
                  isSelected
                    ? "bg-white text-slate-900 border border-slate-300 shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                )}
                title={b.name}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                    style={{ backgroundColor: b.color_code }}
                  />
                  {isCategoryDrawerOpen && (
                    <span className="truncate">{b.name.split("—")[0].trim()}</span>
                  )}
                </div>
                {isCategoryDrawerOpen && (
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold shrink-0"
                    style={{
                      backgroundColor: `${b.color_code}15`,
                      color: b.color_code,
                    }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Coluna Central: Lista de Notas */}
      <div className="w-full md:w-80 flex flex-col h-full border-r border-slate-200 bg-white pt-2">
        <div className="p-3.5 space-y-2 border-b border-slate-200 bg-slate-50/50">
          <div className="flex items-center gap-2">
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
              <p className="text-[11px] mt-1 text-slate-400">Clica em "Nova" para redigir uma ideia.</p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = !isCreatingNew && activeNoteId === note.id;
              const formattedDate = format(new Date(note.updated_at), "dd MMM, HH:mm", {
                locale: pt,
              });
              const biz = businesses.find((b) => b.id === note.business_id);
              const bizColor = biz?.color_code || "#94a3b8";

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
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-normal">
                    {(note.content || "").replace(/[#*`-]/g, "") || "Nota em branco..."}
                  </p>

                  <div className="flex items-center justify-between text-[11px] font-medium mt-2 text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formattedDate}
                    </span>

                    {biz && (
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.2 rounded-md"
                        style={{
                          backgroundColor: `${biz.color_code}15`,
                          color: biz.color_code,
                        }}
                      >
                        {biz.name.split("—")[0].trim()}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. Coluna Direita: Editor */}
      <div className="flex-1 flex flex-col h-full bg-white pt-2">
        {/* Editor Toolbar */}
        <div className="p-3 flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/50 flex-wrap">
          <div className="flex items-center gap-1">
            <button
              onClick={() => insertMarkdown("### ")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors"
              title="Título"
            >
              <Heading className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("**", "**")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors"
              title="Negrito"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("*", "*")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors"
              title="Itálico"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("\n- ")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors"
              title="Lista de Pontos"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("\n- [ ] ")}
              className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition-colors"
              title="Checklist de Tarefas"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Business Assignment Dropdown */}
            <select
              value={editingBizId || ""}
              onChange={(e) => setEditingBizId(e.target.value || null)}
              className="h-8.5 px-2.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 focus:outline-none focus:border-slate-800 cursor-pointer"
            >
              <option value="">Geral / Sem Negócio</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name.split("—")[0].trim()}
                </option>
              ))}
            </select>

            {activeNote && !isCreatingNew && (
              <button
                onClick={() => onDeleteNote(activeNote.id)}
                className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer touch-manipulation"
                title="Eliminar Nota"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="h-8.5 px-4 rounded-xl text-xs font-black flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer touch-manipulation"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
              <span>{isSaving ? "A guardar..." : "Guardar"}</span>
            </button>
          </div>
        </div>

        {/* Note Content Inputs */}
        <div className="p-5 sm:p-7 flex-1 flex flex-col space-y-4 overflow-y-auto bg-white">
          <input
            type="text"
            placeholder="Título da Nota ou Guião..."
            value={editingTitle}
            onChange={(e) => setEditingTitle(e.target.value)}
            className="w-full text-xl sm:text-2xl font-black bg-transparent border-none focus:outline-none tracking-tight text-slate-900 placeholder:text-slate-400"
          />

          {activeNote && !isCreatingNew && (
            <div className="flex items-center gap-4 text-xs font-medium pb-3 border-b border-slate-100 text-slate-400">
              <span>
                Criada: {format(new Date(activeNote.created_at), "dd/MM/yyyy HH:mm")}
              </span>
              <span>•</span>
              <span>
                Última edição: {format(new Date(activeNote.updated_at), "dd/MM/yyyy HH:mm")}
              </span>
            </div>
          )}

          <textarea
            id="note-content-area"
            placeholder="Escreve aqui notas executivas, guiões WhatsApp, orçamentos, fornecedores LGS ou estratégias fiscais..."
            value={editingContent}
            onChange={(e) => setEditingContent(e.target.value)}
            className="w-full flex-1 bg-transparent border-none text-sm focus:outline-none resize-none leading-relaxed text-slate-800 placeholder:text-slate-400 font-sans"
          />
        </div>
      </div>
    </div>
  );
}
