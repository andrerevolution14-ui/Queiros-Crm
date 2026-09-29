"use client";

import { useState, useEffect } from "react";
import { Task, Business, Priority, TaskStatus } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/constants";
import { X, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string; title: string; description?: string;
    priority: Priority; status: TaskStatus; due_date?: string | null; business_id: string;
  }) => Promise<void>;
  businesses: Business[];
  initialTask?: Task | null;
  defaultBusinessId?: string;
}

export function TaskModal({ isOpen, onClose, onSave, businesses, initialTask, defaultBusinessId }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description || "");
      setBusinessId(initialTask.business_id);
      setPriority(initialTask.priority);
      setStatus(initialTask.status === "DONE" ? "DONE" : "TODO");
      try { setDueDate(initialTask.due_date ? format(new Date(initialTask.due_date), "yyyy-MM-dd") : ""); }
      catch { setDueDate(""); }
    } else {
      setTitle(""); setDescription(""); setPriority("MEDIUM"); setStatus("TODO"); setDueDate("");
      setBusinessId(defaultBusinessId || businesses[0]?.id || "");
    }
    setError(null);
  }, [isOpen, initialTask, defaultBusinessId, businesses]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !businessId) { setError("Título e negócio são obrigatórios."); return; }
    setIsSubmitting(true);
    try {
      await onSave({ id: initialTask?.id, title: title.trim(), description: description.trim() || undefined, priority, status, due_date: dueDate || null, business_id: businessId });
      onClose();
    } catch { setError("Erro ao guardar. Tente novamente."); }
    finally { setIsSubmitting(false); }
  };

  const inputStyle = {
    background: "#141419",
    border: "1px solid #272732",
    color: "#ffffff",
    borderRadius: "12px",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in"
    >
      <div
        className="w-full max-w-lg rounded-2xl p-6 bg-[#0d0d12] border border-[#1f1f26] shadow-2xl relative text-white"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#1f1f26]">
          <div>
            <h2 className="text-[17px] font-bold text-white">
              {initialTask ? "Editar Tarefa" : "Nova Tarefa"}
            </h2>
            <p className="text-xs text-[#a1a1aa] mt-0.5">
              Associa a um negócio para controlo diário
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#a1a1aa] hover:bg-[#141419] hover:text-[#f59e0b] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 bg-[#2a1705] border border-[#ea580c]/50 text-[#ea580c]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#ea580c]" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
              Título <span className="text-[#f59e0b]">*</span>
            </label>
            <input
              type="text" required placeholder="Ex: Análise de contrato-promessa..."
              value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3.5 text-sm font-medium focus:outline-none focus:border-[#f59e0b] transition-colors placeholder:text-[#71717a]"
              style={inputStyle}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">Descrição</label>
            <textarea
              rows={2} placeholder="Detalhes, prazos, contactos..."
              value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-sm font-medium focus:outline-none focus:border-[#f59e0b] resize-none transition-colors placeholder:text-[#71717a]"
              style={{ ...inputStyle, lineHeight: "1.5" }}
            />
          </div>

          {/* Business + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
                Negócio <span className="text-[#f59e0b]">*</span>
              </label>
              <select required value={businessId} onChange={(e) => setBusinessId(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#f59e0b]"
                style={inputStyle}
              >
                {businesses.map((b) => <option key={b.id} value={b.id} className="bg-[#141419] text-white">{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">Prioridade</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#f59e0b]"
                style={inputStyle}
              >
                {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                  <option key={p} value={p} className="bg-[#141419] text-white">{PRIORITY_LABELS[p]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Due + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">Data Limite</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#f59e0b]"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">Estado</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#f59e0b]"
                style={inputStyle}
              >
                <option value="TODO" className="bg-[#141419] text-white">Não Feita</option>
                <option value="DONE" className="bg-[#141419] text-white">Feita</option>
              </select>
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-[#1f1f26]">
            <button type="button" onClick={onClose}
              className="h-10 px-4 rounded-xl text-xs font-semibold text-[#a1a1aa] hover:bg-[#141419] hover:text-white border border-[#272732] transition-colors"
            >
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting}
              className="h-10 px-5 rounded-xl text-xs font-black bg-[#f59e0b] hover:bg-[#ea580c] text-black shadow-sm disabled:opacity-50 active:scale-98 transition-all border border-[#f59e0b]"
            >
              {isSubmitting ? "A guardar..." : initialTask ? "Atualizar" : "Criar Tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
