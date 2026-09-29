"use client";

import { useState, useEffect } from "react";
import { Business, EventType } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { X, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    date: string;
    start_time?: string;
    end_time?: string;
    type: string;
    business_id?: string | null;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  businesses: Business[];
  initialEvent?: any | null;
  defaultDate?: string;
}

export function EventModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  businesses,
  initialEvent,
  defaultDate,
}: EventModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [type, setType] = useState<EventType>("MEETING");
  const [businessId, setBusinessId] = useState("NONE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialEvent) {
        setTitle(initialEvent.title || "");
        const d = initialEvent.date ? format(new Date(initialEvent.date), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
        setDate(d);
        setStartTime(initialEvent.start_time || "10:00");
        setEndTime(initialEvent.end_time || "11:00");
        setType((initialEvent.type as EventType) || "MEETING");
        setBusinessId(initialEvent.business_id || "NONE");
      } else {
        setTitle("");
        setDate(defaultDate || format(new Date(), "yyyy-MM-dd"));
        setStartTime("10:00");
        setEndTime("11:00");
        setType("MEETING");
        setBusinessId("NONE");
      }
      setErrorMessage(null);
    }
  }, [isOpen, initialEvent, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage("Introduza o título do compromisso.");
      return;
    }
    if (!date) {
      setErrorMessage("Selecione uma data.");
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await onSave({
        id: initialEvent?.id,
        title: title.trim(),
        date: new Date(date).toISOString(),
        start_time: startTime || undefined,
        end_time: endTime || undefined,
        type,
        business_id: businessId === "NONE" ? null : businessId,
      });
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message || "Erro ao guardar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!initialEvent?.id || !onDelete) return;
    if (!confirm("Tens a certeza de que queres eliminar este compromisso?")) return;
    try {
      setIsDeleting(true);
      await onDelete(initialEvent.id);
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message || "Erro ao eliminar.");
    } finally {
      setIsDeleting(false);
    }
  };

  const inputCls =
    "w-full h-10 px-3.5 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-[#f59e0b] transition-colors bg-[#18181c] border border-[#27272a] text-[#f4f4f6]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in">
      <div className="w-full max-w-md rounded-2xl p-6 bg-[#121215] border border-[#27272a] shadow-2xl relative text-[#f4f4f6]">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#222226]">
          <div>
            <h2 className="text-[17px] font-bold text-[#f4f4f6]">
              {initialEvent ? "Editar Compromisso" : "Agendar Compromisso"}
            </h2>
            <p className="text-xs text-[#a1a1aa] mt-0.5">
              {initialEvent ? "Atualiza os detalhes do evento ou elimina-o" : "Reunião, visita a obra ou call executiva"}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f6]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 bg-rose-950/80 border border-rose-800 text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
              Título <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Visita a Obra Cascais"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Date + Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
                Data <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">Tipo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className={inputCls}
              >
                {Object.entries(EVENT_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k} className="bg-[#18181c] text-[#f4f4f6]">
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start + End time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
                Hora Início
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
                Hora Fim
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Business */}
          <div>
            <label className="block text-xs font-bold text-[#a1a1aa] mb-1.5 uppercase tracking-wider">
              Negócio (Opcional)
            </label>
            <select
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className={inputCls}
            >
              <option value="NONE" className="bg-[#18181c] text-[#f4f4f6]">Geral / Sem negócio</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#18181c] text-[#f4f4f6]">
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Buttons */}
          <div className="pt-4 flex items-center justify-between gap-2.5 border-t border-[#222226]">
            {initialEvent && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="h-10 px-3.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/40 border border-rose-800 transition-colors"
              >
                {isDeleting ? "A eliminar..." : "Eliminar"}
              </button>
            ) : <span />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-xl text-xs font-semibold text-[#a1a1aa] hover:bg-[#1a1a20] hover:text-[#f4f4f6] border border-[#27272a] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-10 px-5 rounded-xl text-xs font-bold bg-[#f59e0b] hover:bg-[#fbbf24] text-[#09090b] shadow-xs disabled:opacity-50 active:scale-98 transition-all"
              >
                {isSubmitting ? "A guardar..." : initialEvent ? "Atualizar" : "Agendar"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
