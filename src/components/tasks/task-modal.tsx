"use client";

import { useState, useEffect, useRef } from "react";
import { Task, Business, Priority, TaskStatus } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/constants";
import { X, AlertCircle, ListTree, Hourglass } from "lucide-react";
import { format } from "date-fns";
import { useCRM } from "@/components/layout/crm-shell";
import { TaskStepsPanel } from "./task-steps";

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string; title: string; description?: string;
    priority: Priority; status: TaskStatus; due_date?: string | null; business_id?: string | null;
    waiting_for?: string | null; waiting_since?: string | null;
  }) => Promise<Task | void>;
  businesses: Business[];
  initialTask?: Task | null;
  defaultBusinessId?: string;
  defaultDueDate?: string;
}

export function TaskModal({ isOpen, onClose, onSave, businesses, initialTask, defaultBusinessId, defaultDueDate }: TaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stepsDraft, setStepsDraft] = useState("");
  const [isWaitingOn, setIsWaitingOn] = useState(false);
  const [waitingFor, setWaitingFor] = useState("");
  const { allTasks, addSubtask } = useCRM();
  // versão "viva" da tarefa (para ver os passos atualizados)
  const liveTask = initialTask ? allTasks.find((t) => t.id === initialTask.id) ?? initialTask : null;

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
        setBusinessId(initialTask.business_id || defaultBusinessId || "");
        setPriority(initialTask.priority || "MEDIUM");
        setStatus(initialTask.status === "DONE" ? "DONE" : "TODO");
        setIsWaitingOn(Boolean(initialTask.waiting_since));
        setWaitingFor(initialTask.waiting_for || "");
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
        setDueDate(defaultDueDate || "");
        setBusinessId(defaultBusinessId || "");
        setIsWaitingOn(false);
        setWaitingFor("");
      }
      setStepsDraft("");
      setError(null);
    }

    prevOpenRef.current = true;
    prevInitialTaskIdRef.current = initialTask?.id;
  }, [isOpen, initialTask, defaultBusinessId, defaultDueDate, businesses]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError("O título da tarefa é obrigatório."); return; }
    setIsSubmitting(true);
    try {
      const saved = await onSave({
        id: initialTask?.id,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        status,
        due_date: dueDate || null,
        business_id: businessId || null,
        waiting_for: isWaitingOn ? waitingFor.trim() || null : null,
        waiting_since: isWaitingOn
          ? (initialTask?.waiting_since ? new Date(initialTask.waiting_since).toISOString() : new Date().toISOString())
          : null,
      });
      // Passos escritos na criação: um por linha
      const lines = stepsDraft.split("\n").map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim()).filter(Boolean);
      if (!initialTask && saved && lines.length > 0) {
        for (const line of lines) await addSubtask(saved, line);
      }
      onClose();
    } catch { setError("Erro ao guardar. Tente novamente."); }
    finally { setIsSubmitting(false); }
  };

  const inputStyle = {
    borderRadius: "12px",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 glass-overlay animate-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`glass-modal w-full ${initialTask ? "max-w-2xl" : "max-w-lg"} rounded-2xl p-5 sm:p-7 relative text-slate-900 max-h-[92vh] overflow-y-auto my-auto`}
      >

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/60 pt-1">
          <div>
            <h2 className="text-[17px] font-extrabold text-[#0f172a]">
              {initialTask ? "Editar Tarefa" : "Nova Tarefa"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {initialTask ? "Detalhes, passos e progresso" : "Associa a um negócio e divide em passos"}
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
          <div className="mt-4 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 bg-rose-50/80 border border-rose-200 text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
              Título <span className="text-teal-600">*</span>
            </label>
            <input
              type="text" required placeholder="Ex: Análise de contrato-promessa..."
              value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3.5 text-sm font-medium focus:outline-none glass-input transition-colors placeholder:text-slate-400"
              style={inputStyle}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Descrição</label>
            <textarea
              rows={2} placeholder="Detalhes, prazos, contactos..."
              value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 text-sm font-medium focus:outline-none glass-input resize-none transition-colors placeholder:text-slate-400"
              style={{ ...inputStyle, lineHeight: "1.5" }}
            />
          </div>

          {/* Business + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Negócio / Frente
              </label>
              <select value={businessId} onChange={(e) => setBusinessId(e.target.value)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer glass-input"
                style={inputStyle}
              >
                <option value="" className="bg-white text-slate-900 font-bold">Geral (sem negócio específico)</option>
                {businesses.map((b) => <option key={b.id} value={b.id} className="bg-white text-slate-900">{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Prioridade</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer glass-input"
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
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer glass-input"
                style={inputStyle}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Estado</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full h-10 px-3 text-xs sm:text-sm font-semibold focus:outline-none cursor-pointer glass-input"
                style={inputStyle}
              >
                <option value="TODO" className="bg-white text-slate-900">Não Feita</option>
                <option value="DONE" className="bg-white text-slate-900">Feita</option>
              </select>
            </div>
          </div>

          {/* À espera de */}
          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isWaitingOn}
                onChange={(e) => setIsWaitingOn(e.target.checked)}
                className="w-4 h-4 accent-violet-600 cursor-pointer"
              />
              <Hourglass className="w-4 h-4 text-violet-600" />
              <span className="text-sm font-semibold text-slate-800">Estou à espera de alguém / de algo</span>
            </label>
            {isWaitingOn && (
              <input
                type="text"
                value={waitingFor}
                onChange={(e) => setWaitingFor(e.target.value)}
                placeholder="De quem? (ex: Personosa — orçamento)"
                className="w-full h-10 px-3.5 text-sm font-medium focus:outline-none glass-input transition-colors placeholder:text-slate-400"
                style={inputStyle}
              />
            )}
          </div>

          {/* Passos */}
          {liveTask ? (
            <TaskStepsPanel task={liveTask} />
          ) : (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                <ListTree className="w-3.5 h-3.5 text-teal-600" /> Passos <span className="normal-case font-semibold text-slate-400 tracking-normal">(opcional · um por linha)</span>
              </label>
              <textarea
                rows={3}
                placeholder={"Comprar o domínio\nComprar o logo\nFazer os VSLs"}
                value={stepsDraft}
                onChange={(e) => setStepsDraft(e.target.value)}
                className="w-full p-3 text-sm font-medium focus:outline-none glass-input resize-none transition-colors placeholder:text-slate-400"
                style={{ ...inputStyle, lineHeight: "1.5" }}
              />
            </div>
          )}

          {/* Footer buttons */}
          <div className="pt-4 flex items-center justify-end gap-2.5 border-t border-white/60">
            <button
              type="button"
              onClick={onClose}
              className="glass-btn h-10 px-4 rounded-xl text-xs font-bold text-slate-700 cursor-pointer touch-manipulation"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="glass-btn-primary h-10 px-6 rounded-xl text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer touch-manipulation"
            >
              {isSubmitting ? "A guardar..." : initialTask ? "Atualizar" : "Criar Tarefa"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
