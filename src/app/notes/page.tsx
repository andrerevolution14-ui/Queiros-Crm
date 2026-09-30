"use client";

import { useEffect } from "react";
import { Header } from "@/components/layout/header";
import { NoteEditor } from "@/components/notes/note-editor";
import { useCRM } from "@/components/layout/crm-shell";

export default function NotesPage() {
  const { businesses, notes, saveNote, deleteNote, openMobileMenu, onOpenCommandBar, setActiveTab } = useCRM();

  useEffect(() => {
    setActiveTab("notes");
  }, [setActiveTab]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] text-[#0f172a] min-h-screen">
      <Header
        title="Base de Conhecimento & Notas"
        subtitle="Repositório de ideias, guiões WhatsApp, materiais e estratégias de negócios"
        onOpenMobileMenu={openMobileMenu}
        onOpenSearch={onOpenCommandBar}
      />

      <main className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
        <NoteEditor
          notes={notes}
          businesses={businesses}
          onSaveNote={saveNote}
          onDeleteNote={deleteNote}
        />
      </main>
    </div>
  );
}
