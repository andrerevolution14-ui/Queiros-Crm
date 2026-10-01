"use client";

import { useState, useEffect, useRef } from "react";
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

  const prevOpenRef = useRef(false);
  const prevInitialTaskIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      return;
    }

    const isNewlyOpening = !prevOpenRef.current;
    const isTaskChanged = initialTask?.id !== prevInitialTaskIdRef.current;

    if (isNewlyOpening || isTaskChanged) {
      if (initialTask) {
        setTitle(initialTask.title || "");
        setDescription(initialTask.description || "");
        setBusinessId(initialTask.business_id || defaultBusinessId || businesses[0]?.id || "");
        setPriority(initialTask.priority || "MEDIUM");
        setStatus(initialTask.status === "DONE" ? "DONE" : "TODO");
        try {
          setDueDate(initialTask.due_date ? format(new Date(initialTask.due_date), "yyyy-MM-dd") : "");
        } catch {
          setDueDate("");
        }
      } else {
        setTitle("");
        setDescription("");
        setPriority("MEDIUM");
        setStatus("TODO");
        setDueDate("");
        setBusinessId(defaultBusinessId || businesses[0]?.id || "");
      }
      setError(null);
    }

    prevOpenRef.current = true;
    prevInitialTaskIdRef.current = initialTask?.id;
  }, [isOpen, initialTask, defaultBusinessId, businesses]);

  useEffect(() => {
    if (isOpen && !businessId && businesses.length > 0) {
      setBusinessId(defaultBusinessId || businesses[0]?.id || "");
    }
  }, [isOpen, businessId, defaultBusinessId, businesses]);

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
    background: "#f8fafc",
    border: "1px solid #cbd5e1",
    color: "#0f172a",
    borderRadius: "8px",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-xl p-5 sm:p-6 bg-white border border-[#e2e8f0] shadow-2xl relative text-slate-900 max-h-[92vh] overflow-y-auto my-auto"
      >
        {/* Straight accent header line combining sharp and rounded design */}
        <div className="h-1.5 w-full bg-[#0d9488] absolute top-0 left-0" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#e2e8f0] pt-1">
          <div>
            <h2 className="text-[17px] font-extrabold text-[#0f172a]">
              {initialTask ? "Editar Tarefa" : "Nova Tarefa"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Associa a um negócio para controlo diário
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 bg-[#f0fdfa] border border-[#99f6e4] text-[#0d9488]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#0d9488]" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
              Título <span className="text-[#0d9488]">*</span>
            </label>
            <input
              type="text" required placeholder="Ex: Análise de contrato-promessa..."
              value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3.5 text-sm font-medium focus:outline-none focus:border-[#0d9488] focus:bg-white transition-colors placeholder:text-slate-400"
              style={inputStyle}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Descrição</label>
            <textarea
              rows={2} placeholder="Detalhes, prazos, contactos..."
              value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-sm font-medium focus:outline-none focus:border-[#0d9488] focus:bg-white resize-none transition-colors placeholder:text-slate-400"
              style={{ ...inputStyle, lineHeight: "1.5" }}
            />
          </div>

          {/* Business + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Negócio <span className="text-[#0d9488]">*</span>
              </label>
              <select required value={businessId} onChange={(e) => setBusinessId(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#0d9488] focus:bg-white"
                style={inputStyle}
              >
                {businesses.map((b) => <option key={b.id} value={b.id} className="bg-white text-slate-900">{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Prioridade</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#0d9488] focus:bg-white"
                style={inputStyle}
              >
                {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
                  <option key={p} value={p} className="bg-white text-slate-900">{PRIORITY_LABELS[p]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Due + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Data Limite</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#0d9488] focus:bg-white"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Estado</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer focus:border-[#0d9488] focus:bg-white"
                style={inputStyle}
              >
                <option value="TODO" className="bg-white text-slate-900">Não Feita</option>
                <option value="DONE" className="bg-white text-slate-900">Feita</option>
              </select>
            </div>
          </div>

          {/* Footer buttons */}
          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-[#e2e8f0]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-[#cbd5e1] transition-colors cursor-pointer touch-manipulation"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-5 rounded-lg text-xs font-extrabold bg-[#0d9488] hover:bg-[#0f766e] text-white shadow-xs disabled:opacity-50 active:opacity-85 transition-all border border-[#0d9488] cursor-pointer touch-manipulation"
            >
              {isSubmitting ? "A guardar..." : initialTask ? "Atualizar" : "Criar Tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
