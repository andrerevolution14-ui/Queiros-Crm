"use client";

import { useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { NoteEditor } from "@/components/notes/note-editor";
import { useCRM } from "@/components/layout/crm-shell";
import { Note } from "@/lib/types";
import { api } from "@/lib/api-client";

export default function NotesPage() {
  const { businesses, openMobileMenu, onOpenCommandBar } = useCRM();
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadNotes = useCallback(async () => {
    try {
      const fetched = await api.getNotes().catch(() => []);
      setNotes(fetched);
    } catch (e) {
      console.error("Erro ao carregar notas:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    loadNotes();
    const handleDataChange = () => loadNotes();
    window.addEventListener("crm:data-changed", handleDataChange);
    return () => window.removeEventListener("crm:data-changed", handleDataChange);
  }, [loadNotes]);

  const handleSaveNote = async (data: {
    id?: string;
    title: string;
    content: string;
    business_id?: string | null;
  }) => {
    if (data.id) {
      await api.updateNote(data.id, data);
    } else {
      await api.createNote({
        title: data.title,
        content: data.content,
        business_id: data.business_id,
      });
    }
    await loadNotes();
  };

  const handleDeleteNote = async (id: string) => {
    await api.deleteNote(id);
    await loadNotes();
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Base de Conhecimento & Notas"
        subtitle="Repositório de ideias, guiões WhatsApp, materiais e estratégias de negócios"
        onOpenMobileMenu={openMobileMenu}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500 rounded-xl bg-white border border-[#e2e8f0]">
            A carregar base de conhecimento...
          </div>
        ) : (
          <NoteEditor
            notes={notes}
            businesses={businesses}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </main>
    </div>
  );
}
