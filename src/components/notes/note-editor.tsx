"use client";

import { useState } from "react";
import { Note, Business } from "@/lib/types";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  Search,
  Plus,
  Trash2,
  FileText,
  Save,
  Bold,
  Italic,
  List,
  CheckSquare,
  Heading,
  Clock,
  Layers,
  ChevronRight,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NoteEditorProps {
  notes: Note[];
  businesses: Business[];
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
  businesses,
  onSaveNote,
  onDeleteNote,
  initialSelectedBusinessId = "ALL",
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
  const [editingBusinessId, setEditingBusinessId] = useState<string>("NONE");
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Filtrar notas com base na categoria puxada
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
      const matchBiz = n.business?.name.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchIndex && !matchBiz) return false;
    }

    return true;
  });

  const activeNote = notes.find((n) => n.id === activeNoteId);

  const handleSelectNote = (note: Note) => {
    setIsCreatingNew(false);
    setActiveNoteId(note.id);
    setEditingTitle(note.title);
    setEditingContent(note.content);
    setEditingBusinessId(note.business_id || "NONE");
  };

  const handleStartNewNote = () => {
    setIsCreatingNew(true);
    setActiveNoteId(null);
    setEditingTitle("");
    setEditingContent("");
    setEditingBusinessId(
      selectedCategory !== "ALL" && selectedCategory !== "GLOBAL"
        ? selectedCategory
        : "NONE"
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
        business_id: editingBusinessId === "NONE" ? null : editingBusinessId,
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
    <div className="bg-[#0d0d12] rounded-2xl border border-[#1f1f26] shadow-md overflow-hidden flex flex-col md:flex-row h-[760px] text-white">
      {/* 1. Painel Lateral de Categorias */}
      <div
        className={cn(
          "flex flex-col transition-all duration-200 ease-in-out shrink-0 border-r border-[#1f1f26] bg-[#09090b]",
          isCategoryDrawerOpen ? "w-full md:w-60" : "w-14"
        )}
      >
        <div className="p-3.5 flex items-center justify-between border-b border-[#1f1f26]">
          {isCategoryDrawerOpen ? (
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#f59e0b]">
              <Layers className="w-4 h-4 text-[#f59e0b]" />
              <span>Categorias</span>
            </div>
          ) : (
            <Layers className="w-4 h-4 text-[#f59e0b] mx-auto" />
          )}

          <button
            onClick={() => setIsCategoryDrawerOpen(!isCategoryDrawerOpen)}
            className="p-1 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
            title={isCategoryDrawerOpen ? "Recolher categorias" : "Expandir categorias"}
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
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors",
              selectedCategory === "ALL"
                ? "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/40 shadow-xs font-bold"
                : "text-[#a1a1aa] hover:text-white hover:bg-[#141419]"
            )}
            title="Todas as Notas"
          >
            <div className="flex items-center gap-2.5 truncate">
              <FileText className="w-4 h-4 shrink-0 text-[#f59e0b]" />
              {isCategoryDrawerOpen && <span className="truncate">Todas as Notas</span>}
            </div>
            {isCategoryDrawerOpen && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#141419] text-[#f59e0b] border border-[#272732]">
                {getCategoryCount("ALL")}
              </span>
            )}
          </button>

          {/* Globais / Inbox */}
          <button
            onClick={() => setSelectedCategory("GLOBAL")}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors",
              selectedCategory === "GLOBAL"
                ? "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/40 shadow-xs font-bold"
                : "text-[#a1a1aa] hover:text-white hover:bg-[#141419]"
            )}
            title="Inbox Global & Brain Dump"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Globe className="w-4 h-4 shrink-0 text-[#f59e0b]" />
              {isCategoryDrawerOpen && <span className="truncate">Inbox Global</span>}
            </div>
            {isCategoryDrawerOpen && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#141419] text-[#f59e0b] border border-[#272732]">
                {getCategoryCount("GLOBAL")}
              </span>
            )}
          </button>

          {isCategoryDrawerOpen && (
            <div className="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-[#71717a]">
              Por Negócio
            </div>
          )}

          {/* Os Negócios */}
          {businesses.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedCategory(b.id)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors",
                selectedCategory === b.id
                  ? "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/40 shadow-xs font-bold"
                  : "text-[#a1a1aa] hover:text-white hover:bg-[#141419]"
              )}
              title={b.name}
            >
              <div className="flex items-center gap-2.5 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: b.color_code }}
                />
                {isCategoryDrawerOpen && <span className="truncate">{b.name}</span>}
              </div>
              {isCategoryDrawerOpen && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#141419] text-[#f59e0b] border border-[#272732]">
                  {getCategoryCount(b.id)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Coluna Central: Lista de Notas */}
      <div className="w-full md:w-80 flex flex-col h-full border-r border-[#1f1f26] bg-[#0d0d12]">
        <div className="p-3.5 space-y-2 border-b border-[#1f1f26] bg-[#09090b]">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#71717a]" />
              <input
                type="text"
                placeholder="Pesquisar notas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8.5 pl-9 pr-3 rounded-xl text-xs font-medium focus:outline-none bg-[#141419] border border-[#272732] text-white placeholder:text-[#71717a] focus:border-[#f59e0b]"
              />
            </div>

            <button
              onClick={handleStartNewNote}
              className="h-8.5 px-3 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 bg-[#f59e0b] hover:bg-[#ea580c] text-black shadow-xs transition-colors"
              title="Nova Nota"
            >
              <Plus className="w-3.5 h-3.5 text-black stroke-[3]" />
              <span>Nova</span>
            </button>
          </div>
        </div>

        {/* Lista de Notas */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#1f1f26]">
          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#a1a1aa]">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#f59e0b]" />
              <p className="font-semibold text-white">Nenhuma nota nesta categoria.</p>
              <p className="text-[11px] mt-1 text-[#71717a]">Clica em "Nova" para redigir.</p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isSelected = !isCreatingNew && activeNoteId === note.id;
              const formattedDate = format(new Date(note.updated_at), "dd MMM, HH:mm", {
                locale: pt,
              });

              return (
                <div
                  key={note.id}
                  onClick={() => handleSelectNote(note)}
                  className={cn(
                    "p-3.5 cursor-pointer transition-colors text-left group relative",
                    isSelected
                      ? "bg-[#2a1705]/60 border-l-4 border-l-[#f59e0b]"
                      : "hover:bg-[#141419]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs sm:text-sm font-bold truncate flex-1 text-white">
                      {note.title || "Sem título"}
                    </h4>
                    {note.business ? (
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: note.business.color_code }}
                        title={note.business.name}
                      />
                    ) : (
                      <span className="text-[9.5px] uppercase font-bold px-1.5 py-0.5 rounded bg-[#141419] text-[#f59e0b] border border-[#272732]">
                        Global
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#a1a1aa] line-clamp-2 leading-relaxed font-normal">
                    {(note.content || "").replace(/[#*`-]/g, "") || "Nota em branco..."}
                  </p>

                  <div className="flex items-center justify-between text-[11px] font-medium mt-2 text-[#71717a]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#f59e0b]" />
                      {formattedDate}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. Coluna Direita: Editor */}
      <div className="flex-1 flex flex-col h-full bg-[#0d0d12]">
        {/* Editor Toolbar */}
        <div className="p-3 flex items-center justify-between gap-3 border-b border-[#1f1f26] bg-[#09090b]">
          <div className="flex items-center gap-1">
            <button
              onClick={() => insertMarkdown("### ")}
              className="p-1.5 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
              title="Título"
            >
              <Heading className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("**", "**")}
              className="p-1.5 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
              title="Negrito"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("*", "*")}
              className="p-1.5 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
              title="Itálico"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("\n- ")}
              className="p-1.5 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
              title="Lista de Pontos"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => insertMarkdown("\n- [ ] ")}
              className="p-1.5 rounded-lg hover:bg-[#141419] text-[#a1a1aa] hover:text-[#f59e0b] transition-colors"
              title="Checklist de Tarefas"
            >
              <CheckSquare className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={editingBusinessId}
              onChange={(e) => setEditingBusinessId(e.target.value)}
              className="h-8.5 px-3 rounded-xl text-xs font-semibold focus:outline-none cursor-pointer bg-[#141419] border border-[#272732] text-white focus:border-[#f59e0b]"
            >
              <option value="NONE" className="bg-[#141419] text-white">Nota Global / Inbox</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#141419] text-white">
                  {b.name}
                </option>
              ))}
            </select>

            {activeNote && !isCreatingNew && (
              <button
                onClick={() => onDeleteNote(activeNote.id)}
                className="p-1.5 rounded-lg text-[#ea580c] hover:bg-[#2a1705] transition-colors"
                title="Eliminar Nota"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="h-8.5 px-4 rounded-xl text-xs font-black flex items-center gap-1.5 bg-[#f59e0b] hover:bg-[#ea580c] text-black shadow-xs disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-black stroke-[3]" />
              <span>{isSaving ? "A guardar..." : "Guardar"}</span>
            </button>
          </div>
        </div>

        {/* Note Content Inputs */}
        <div className="p-6 sm:p-8 flex-1 flex flex-col space-y-4 overflow-y-auto bg-[#0d0d12]">
          <input
            type="text"
            placeholder="Título da Nota ou Guião..."
            value={editingTitle}
            onChange={(e) => setEditingTitle(e.target.value)}
            className="w-full text-xl sm:text-2xl font-bold bg-transparent border-none focus:outline-none tracking-tight text-white placeholder:text-[#71717a]"
          />

          {activeNote && !isCreatingNew && (
            <div className="flex items-center gap-4 text-xs font-medium pb-3 border-b border-[#1f1f26] text-[#a1a1aa]">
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
            className="w-full flex-1 bg-transparent border-none text-sm focus:outline-none resize-none leading-relaxed text-[#d4d4d8] placeholder:text-[#71717a]"
          />
        </div>
      </div>
    </div>
  );
}
