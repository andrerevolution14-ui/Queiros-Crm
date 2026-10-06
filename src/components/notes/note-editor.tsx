"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Note, Business } from "@/lib/types";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import {
  Search, Plus, Trash2, FileText, Save,
  Bold, Italic, Underline, Highlighter, Heading,
  List, ListOrdered, Clock, Layers, Globe,
  PanelLeftClose, PanelLeftOpen, ArrowLeft, Folder, Edit3,
  Palette, Eraser, Check, ChevronDown, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { stripHtml, markdownOrTextToHtml, HIGHLIGHT_COLORS } from "@/lib/note-utils";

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

  // Mobile mode: "NOTE" (default), "LIST" (notes list), "FOLDERS" (categories)
  const [mobileTab, setMobileTab] = useState<"NOTE" | "LIST" | "FOLDERS">("NOTE");

  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    notes[0]?.id ?? null
  );
  const [editingTitle, setEditingTitle] = useState(notes[0]?.title ?? "");
  const [editingBizId, setEditingBizId] = useState<string | null>(
    notes[0]?.business_id ?? null
  );
  const [isCreatingNew, setIsCreatingNew] = useState(notes.length === 0);

  // Auto-save & Status
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "unsaved" | "saving" | "saved" | "error">("idle");
  const [isEditorEmpty, setIsEditorEmpty] = useState(true);

  // Highlighter Color State
  const [selectedHighlightColor, setSelectedHighlightColor] = useState<string>(
    HIGHLIGHT_COLORS[0].color
  );
  const [isHighlightMenuOpen, setIsHighlightMenuOpen] = useState(false);

  // Refs for bulletproof preservation of user edits against polling
  const editorRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const highlightPickerRef = useRef<HTMLDivElement>(null);

  const currentLoadedIdRef = useRef<string | null>(notes[0]?.id ?? null);
  const activeNoteIdRef = useRef<string | null>(notes[0]?.id ?? null);
  const isCreatingNewRef = useRef(notes.length === 0);
  const isDirtyRef = useRef(false);
  const isSavingRef = useRef(false);
  const titleRef = useRef(notes[0]?.title ?? "");
  const bizIdRef = useRef<string | null>(notes[0]?.business_id ?? null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const savedSelectionRef = useRef<Range | null>(null);

  // Helper para identificar se uma nota pertence à Inbox Geral
  const isGlobalInbox = (n: Note) =>
    !n.business_id || n.business_id === "null" || n.business_id === "";

  // Carrega uma nota no editor
  const loadNoteIntoEditor = useCallback((note: Note | null) => {
    if (!note) {
      currentLoadedIdRef.current = null;
      activeNoteIdRef.current = null;
      setActiveNoteId(null);

      setEditingTitle("");
      titleRef.current = "";

      const defaultBiz =
        selectedCategory !== "ALL" && selectedCategory !== "GLOBAL" ? selectedCategory : null;
      setEditingBizId(defaultBiz);
      bizIdRef.current = defaultBiz;

      if (editorRef.current) {
        editorRef.current.innerHTML = "";
      }
      setIsEditorEmpty(true);
      setIsCreatingNew(true);
      isCreatingNewRef.current = true;
      isDirtyRef.current = false;
      setSaveStatus("idle");
      return;
    }

    currentLoadedIdRef.current = note.id;
    activeNoteIdRef.current = note.id;
    setActiveNoteId(note.id);
    setIsCreatingNew(false);
    isCreatingNewRef.current = false;
    isDirtyRef.current = false;
    setSaveStatus("idle");

    setEditingTitle(note.title || "");
    titleRef.current = note.title || "";
    setEditingBizId(note.business_id ?? null);
    bizIdRef.current = note.business_id ?? null;

    const html = markdownOrTextToHtml(note.content || "");
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
    const plain = stripHtml(html);
    setIsEditorEmpty(!plain || plain.trim() === "");
  }, [selectedCategory]);

  // Inicialização inicial
  useEffect(() => {
    const initial = notes.find((n) => n.id === activeNoteId) || notes[0] || null;
    loadNoteIntoEditor(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guarda alterações contra o polling do servidor
  // NUNCA sobrepõe o conteúdo se o utilizador estiver a escrever ou a nota atual ainda estiver na lista!
  useEffect(() => {
    if (isDirtyRef.current) {
      // O utilizador está a escrever ativamente. NUNCA sobrepor o editor!
      return;
    }

    if (currentLoadedIdRef.current) {
      const exists = notes.some((n) => n.id === currentLoadedIdRef.current);
      if (exists) {
        // A nota carregada ainda existe. NÃO sobrepor o que o utilizador está a escrever!
        return;
      }
    }

    // Se nenhuma nota estava carregada e não estamos a criar uma nova, carregar a primeira
    if (!currentLoadedIdRef.current && !isCreatingNewRef.current && notes.length > 0) {
      loadNoteIntoEditor(notes[0]);
    }
  }, [notes, loadNoteIntoEditor]);

  // Fecha o menu de realce quando clica fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        highlightPickerRef.current &&
        !highlightPickerRef.current.contains(e.target as Node)
      ) {
        setIsHighlightMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Função central de gravação (Manual ou Auto-save)
  const performSave = async () => {
    if (isSavingRef.current) return;

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    const titleToSave = (titleRef.current || "").trim();
    const rawHtml = editorRef.current?.innerHTML || "";
    const plainText = stripHtml(rawHtml);

    // Se estiver tudo vazio, não guarda
    if (!titleToSave && !plainText) {
      return;
    }

    try {
      isSavingRef.current = true;
      setIsSaving(true);
      setSaveStatus("saving");

      const finalTitle = titleToSave || "Sem título";
      const res = await onSaveNote({
        id: isCreatingNewRef.current ? undefined : activeNoteIdRef.current || undefined,
        title: finalTitle,
        content: rawHtml,
        business_id: bizIdRef.current,
      });

      if (res && res.id) {
        currentLoadedIdRef.current = res.id;
        activeNoteIdRef.current = res.id;
        setActiveNoteId(res.id);
        setIsCreatingNew(false);
        isCreatingNewRef.current = false;
      }

      isDirtyRef.current = false;
      setSaveStatus("saved");
      setTimeout(() => {
        setSaveStatus((prev) => (prev === "saved" ? "idle" : prev));
      }, 2500);
    } catch (err) {
      console.error("Erro ao guardar nota:", err);
      setSaveStatus("error");
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  // Agendador de auto-save com debounce de 1.5s
  const scheduleAutoSave = () => {
    isDirtyRef.current = true;
    setSaveStatus("unsaved");
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(() => {
      performSave();
    }, 1500);
  };

  // Manipulador de input do editor
  const handleEditorInput = () => {
    const rawHtml = editorRef.current?.innerHTML || "";
    const plain = stripHtml(rawHtml);
    setIsEditorEmpty(!plain || plain.trim() === "");
    scheduleAutoSave();
  };

  // Guardar seleção para não perder quando clica na paleta
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (savedSelectionRef.current && editorRef.current) {
      editorRef.current.focus();
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      }
    }
  };

  // Formatação com execCommand
  const formatDoc = (cmd: string, val: string = "") => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(cmd, false, val);
    handleEditorInput();
  };

  // Aplica realce com cor escolhida
  const applyHighlight = (color: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    if (!color || color === "transparent") {
      try {
        document.execCommand("hiliteColor", false, "transparent");
      } catch {}
      try {
        document.execCommand("backColor", false, "transparent");
      } catch {}
      handleEditorInput();
      return;
    }

    let applied = false;
    try {
      applied = document.execCommand("hiliteColor", false, color);
    } catch {}
    if (!applied) {
      try {
        applied = document.execCommand("backColor", false, color);
      } catch {}
    }

    // Fallback com Range se execCommand falhar
    if (!applied) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        const range = sel.getRangeAt(0);
        const mark = document.createElement("mark");
        mark.style.backgroundColor = color;
        mark.style.color = "inherit";
        mark.style.padding = "1px 4px";
        mark.style.borderRadius = "3px";
        mark.appendChild(range.extractContents());
        range.insertNode(mark);
      }
    }

    handleEditorInput();
  };

  const handleApplyColor = (color: string) => {
    setSelectedHighlightColor(color);
    setIsHighlightMenuOpen(false);
    restoreSelection();
    applyHighlight(color);
  };

  // Atalhos de teclado
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        formatDoc("bold");
      } else if (e.key.toLowerCase() === "u") {
        e.preventDefault();
        formatDoc("underline");
      } else if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        formatDoc("italic");
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        performSave();
      }
    }
  };

  // Filtragem de notas
  const filteredNotes = notes.filter((n) => {
    if (selectedCategory === "GLOBAL") return isGlobalInbox(n);
    if (selectedCategory !== "ALL") return n.business_id === selectedCategory;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = n.title.toLowerCase().includes(q);
      const matchContent = stripHtml(n.content).toLowerCase().includes(q);
      const matchIndex = n.searchable_index?.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchIndex) return false;
    }

    return true;
  });

  const activeNote = notes.find((n) => n.id === activeNoteId);

  // Selecionar nota na lista
  const handleSelectNote = async (note: Note) => {
    if (note.id === currentLoadedIdRef.current && !isCreatingNewRef.current) {
      setMobileTab("NOTE");
      return;
    }

    // Se a nota anterior tem alterações pendentes, grava antes de trocar
    if (isDirtyRef.current) {
      await performSave();
    }

    loadNoteIntoEditor(note);
    setMobileTab("NOTE");
  };

  // Iniciar nova nota
  const handleStartNewNote = async () => {
    if (isDirtyRef.current) {
      await performSave();
    }

    loadNoteIntoEditor(null);
    setMobileTab("NOTE");

    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 50);
  };

  // Eliminar nota com confirmação
  const handleDeleteNoteWithConfirmation = async (id: string) => {
    if (!window.confirm("Tens a certeza que desejas eliminar esta nota?")) {
      return;
    }
    const remainingNotes = notes.filter((n) => n.id !== id);
    if (activeNoteId === id) {
      const nextNote = remainingNotes[0] || null;
      loadNoteIntoEditor(nextNote);
    }
    await onDeleteNote(id);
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

      {/* ─── MOBILE NAVIGATION SWITCHER ─── */}
      <div className="flex md:hidden items-center justify-between p-2 border-b border-slate-200 bg-slate-50 gap-1 pt-3.5">
        <button
          type="button"
          onClick={() => setMobileTab("NOTE")}
          className={cn(
            "flex-1 py-1.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer",
            mobileTab === "NOTE"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Edit3 className="w-3.5 h-3.5 text-teal-400" />
          <span className="truncate">{editingTitle.trim() ? editingTitle.slice(0, 15) : "Nota"}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab("LIST")}
          className={cn(
            "flex-1 py-1.5 px-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer",
            mobileTab === "LIST"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Notas ({filteredNotes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab("FOLDERS")}
          className={cn(
            "py-1.5 px-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer",
            mobileTab === "FOLDERS"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Folder className="w-3.5 h-3.5 text-amber-500" />
          <span>Pastas</span>
        </button>
      </div>

      {/* ─── 1. Painel de Pastas & Categorias ─── */}
      <div
        className={cn(
          "flex-col transition-all duration-200 ease-in-out shrink-0 border-r border-slate-200 bg-slate-50/70 pt-2",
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

            <div className="p-2 space-y-1 flex-1 overflow-y-auto">
              {/* Todas */}
              <button
                type="button"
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
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
                    selectedCategory === "ALL"
                      ? "bg-slate-800 text-slate-200"
                      : "bg-white text-slate-600 border border-slate-200"
                  )}
                >
                  {getCategoryCount("ALL")}
                </span>
              </button>

              {/* Globais / Inbox */}
              <button
                type="button"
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
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold",
                    selectedCategory === "GLOBAL"
                      ? "bg-slate-800 text-slate-200"
                      : "bg-white text-slate-600 border border-slate-200"
                  )}
                >
                  {getCategoryCount("GLOBAL")}
                </span>
              </button>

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
                    type="button"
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
              type="button"
              onClick={handleStartNewNote}
              className="h-8.5 px-3 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition-colors cursor-pointer touch-manipulation"
              title="Nova Nota"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
              <span>Nova</span>
            </button>
          </div>
        </div>

        {/* Lista de Cartões de Notas */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="font-bold text-slate-800">Nenhuma nota encontrada.</p>
              <button
                type="button"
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
              const plainExcerpt = stripHtml(note.content);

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
                    <h4
                      className={cn(
                        "text-xs sm:text-sm font-bold truncate flex-1",
                        isSelected ? "text-slate-900" : "text-slate-800"
                      )}
                    >
                      {note.title || "Sem título"}
                    </h4>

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
                    {plainExcerpt || "Nota em branco..."}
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
          "hidden md:flex",
          mobileTab === "NOTE" && "flex"
        )}
      >
        {/* Editor Toolbar com Ferramentas Visuais */}
        <div className="p-2.5 sm:p-3 flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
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

            {/* NEGRITO (Visual) */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("bold");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Negrito (Ctrl+B)"
            >
              <Bold className="w-4 h-4" />
            </button>

            {/* ITÁLICO */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("italic");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Itálico (Ctrl+I)"
            >
              <Italic className="w-4 h-4" />
            </button>

            {/* SUBLINHADO (Visual) */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("underline");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Sublinhado (Ctrl+U)"
            >
              <Underline className="w-4 h-4" />
            </button>

            {/* DIVISOR */}
            <div className="h-4 w-px bg-slate-300 mx-0.5" />

            {/* REALCE COM COR ESCOLHIDA (Highlighter + Paleta / Picker) */}
            <div className="relative inline-flex items-center" ref={highlightPickerRef}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  saveSelection();
                  const sel = window.getSelection();
                  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
                    applyHighlight(selectedHighlightColor);
                  } else {
                    setIsHighlightMenuOpen((prev) => !prev);
                  }
                }}
                className="p-1.5 rounded-l-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors flex items-center gap-1.5 cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs"
                title={`Realçar seleção (Cor atual: ${selectedHighlightColor})`}
              >
                <Highlighter className="w-4 h-4 text-amber-500" />
                <span
                  className="w-3 h-3 rounded-full border border-slate-300/80 shadow-2xs inline-block"
                  style={{ backgroundColor: selectedHighlightColor }}
                />
              </button>

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  saveSelection();
                  setIsHighlightMenuOpen((prev) => !prev);
                }}
                className="p-1 rounded-r-lg hover:bg-white text-slate-500 hover:text-slate-950 transition-colors border-l border-slate-200 cursor-pointer"
                title="Escolher cor de realce"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {/* Popover da Paleta de Realce */}
              {isHighlightMenuOpen && (
                <div
                  onMouseDown={(e) => e.preventDefault()}
                  className="absolute top-full left-0 mt-1.5 p-3 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 w-56 space-y-2.5 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-0.5">
                    Cores de Realce
                  </div>

                  {/* Grelha de Cores Curadas */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {HIGHLIGHT_COLORS.map((hc) => (
                      <button
                        key={hc.color}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleApplyColor(hc.color);
                        }}
                        className={cn(
                          "h-7 rounded-lg border border-slate-200/80 flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer shadow-2xs",
                          selectedHighlightColor === hc.color && "ring-2 ring-slate-900 ring-offset-1"
                        )}
                        style={{ backgroundColor: hc.color }}
                        title={hc.name}
                      >
                        {selectedHighlightColor === hc.color && (
                          <Check className="w-3 h-3 text-slate-800 stroke-[3]" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Seletor Customizado & Remover Realce */}
                  <div className="pt-2 border-t border-slate-100 space-y-1">
                    <label className="flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors">
                      <span className="flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-teal-600" />
                        <span>Cor personalizada</span>
                      </span>
                      <input
                        type="color"
                        value={selectedHighlightColor}
                        onChange={(e) => handleApplyColor(e.target.value)}
                        className="w-5 h-5 rounded-md border border-slate-300 cursor-pointer p-0 bg-transparent"
                      />
                    </label>

                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleApplyColor("transparent");
                      }}
                      className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-xl hover:bg-rose-50 text-xs font-bold text-rose-600 cursor-pointer transition-colors"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Sem realce / Limpar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* DIVISOR */}
            <div className="h-4 w-px bg-slate-300 mx-0.5" />

            {/* TÍTULO / HEADING */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("formatBlock", "<h3>");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Título / Subtítulo (H3)"
            >
              <Heading className="w-4 h-4" />
            </button>

            {/* LISTA COM MARCAS */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("insertUnorderedList");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Lista de pontos"
            >
              <List className="w-4 h-4" />
            </button>

            {/* LISTA NUMERADA */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("insertOrderedList");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 hover:text-slate-950 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Lista numerada"
            >
              <ListOrdered className="w-4 h-4" />
            </button>

            {/* LIMPAR FORMATAÇÃO */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                formatDoc("removeFormat");
              }}
              className="p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-rose-600 transition-colors cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-2xs active:bg-slate-200"
              title="Limpar formatação"
            >
              <Eraser className="w-4 h-4" />
            </button>
          </div>

          {/* Lado Direito da Barra de Ferramentas */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Indicador visual de gravação */}
            <div className="hidden sm:flex items-center mr-1">
              {saveStatus === "saving" && (
                <span className="flex items-center gap-1.5 text-xs text-teal-600 font-bold animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>A guardar...</span>
                </span>
              )}
              {saveStatus === "saved" && (
                <span className="flex items-center gap-1 text-xs text-emerald-600 font-bold">
                  <Check className="w-3.5 h-3.5" />
                  <span>Guardado</span>
                </span>
              )}
              {saveStatus === "unsaved" && (
                <span className="flex items-center gap-1.5 text-xs text-amber-600 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                  <span>Por guardar</span>
                </span>
              )}
            </div>

            {/* Business Assignment Dropdown */}
            <select
              value={editingBizId || ""}
              onChange={(e) => {
                const val = e.target.value || null;
                setEditingBizId(val);
                bizIdRef.current = val;
                scheduleAutoSave();
              }}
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
              type="button"
              onClick={performSave}
              disabled={isSaving}
              className={cn(
                "h-8.5 px-3.5 sm:px-4 rounded-xl text-xs font-black flex items-center gap-1.5 text-white shadow-xs transition-all cursor-pointer touch-manipulation",
                saveStatus === "saved"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-slate-900 hover:bg-slate-800",
                isSaving && "opacity-50"
              )}
            >
              <Save className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
              <span>{isSaving ? "A guardar..." : saveStatus === "saved" ? "Guardado ✓" : "Guardar"}</span>
            </button>
          </div>
        </div>

        {/* Note Content Inputs */}
        <div className="p-4 sm:p-7 flex-1 flex flex-col space-y-3 sm:space-y-4 overflow-y-auto bg-white">
          <input
            ref={titleInputRef}
            type="text"
            placeholder="Título da Nota..."
            value={editingTitle}
            onChange={(e) => {
              const val = e.target.value;
              setEditingTitle(val);
              titleRef.current = val;
              scheduleAutoSave();
            }}
            className="w-full text-lg sm:text-2xl font-black bg-transparent border-none focus:outline-none tracking-tight text-slate-900 placeholder:text-slate-400"
          />

          {activeNote && !isCreatingNew && (
            <div className="flex items-center gap-3 text-[11px] font-medium pb-2 border-b border-slate-100 text-slate-400">
              <span>
                Última edição: {format(new Date(activeNote.updated_at), "dd/MM/yyyy HH:mm")}
              </span>
            </div>
          )}

          {/* Área de Edição Rica (Visual Bold, Underline, Highlight, etc.) */}
          <div className="relative flex-1 flex flex-col min-h-[350px]">
            {isEditorEmpty && (
              <div
                onClick={() => editorRef.current?.focus()}
                className="absolute top-0 left-0 text-xs sm:text-sm text-slate-400 pointer-events-none select-none py-0.5 leading-relaxed"
              >
                Escreve aqui a tua nota, guião WhatsApp, fornecedores ou estratégias...
              </div>
            )}

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorInput}
              onBlur={() => {
                // Guarda ao sair do campo se houver alterações
                if (isDirtyRef.current) {
                  performSave();
                }
              }}
              onKeyDown={handleEditorKeyDown}
              className="w-full flex-1 outline-none text-xs sm:text-sm focus:outline-none leading-relaxed text-slate-800 font-sans min-h-[350px] [&_strong]:font-black [&_b]:font-bold [&_u]:underline [&_u]:decoration-teal-600/70 [&_u]:underline-offset-2 [&_mark]:px-1.5 [&_mark]:py-0.5 [&_mark]:rounded-xs [&_h1]:text-2xl [&_h1]:font-black [&_h1]:my-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:my-1.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1 [&_p]:my-1"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
