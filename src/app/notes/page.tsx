"use client";

import { Header } from "@/components/layout/header";
import { NoteEditor } from "@/components/notes/note-editor";
import { useCRM } from "@/components/layout/crm-shell";
import { api } from "@/lib/api-client";

export default function NotesPage() {
  const { businesses, notes, refreshData, openMobileMenu, onOpenCommandBar } = useCRM();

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
    await refreshData();
  };

  const handleDeleteNote = async (id: string) => {
    await api.deleteNote(id);
    await refreshData();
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
        <NoteEditor
          notes={notes}
          businesses={businesses}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
        />
      </main>
    </div>
  );
}
