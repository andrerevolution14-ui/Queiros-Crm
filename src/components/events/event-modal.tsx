"use client";

import { useState, useEffect, useRef } from "react";
import { Business, EventType } from "@/lib/types";
import { EVENT_TYPE_LABELS } from "@/lib/constants";
import { getAutoEndTime } from "@/lib/event-utils";
import { X, AlertCircle, Clock } from "lucide-react";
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

  const prevOpenRef = useRef(false);
  const prevInitialEventIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      return;
    }

    const isNewlyOpening = !prevOpenRef.current;
    const isEventChanged = initialEvent?.id !== prevInitialEventIdRef.current;

    if (isNewlyOpening || isEventChanged) {
      if (initialEvent) {
        setTitle(initialEvent.title || "");
        const d = initialEvent.date
          ? format(new Date(initialEvent.date), "yyyy-MM-dd")
          : format(new Date(), "yyyy-MM-dd");
        setDate(d);
        const sTime = initialEvent.start_time || "10:00";
        setStartTime(sTime);
        setEndTime(initialEvent.end_time || getAutoEndTime(sTime));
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

    prevOpenRef.current = true;
    prevInitialEventIdRef.current = initialEvent?.id;
  }, [isOpen, initialEvent, defaultDate]);

  const handleStartTimeChange = (newVal: string) => {
    setStartTime(newVal);
    const nextEnd = getAutoEndTime(newVal, endTime);
    setEndTime(nextEnd);
  };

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

    if (startTime && endTime) {
      const [sh, sm] = startTime.split(":").map(Number);
      const [eh, em] = endTime.split(":").map(Number);
      if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
        if (eh * 60 + em <= sh * 60 + sm) {
          setErrorMessage("A hora \"até\" (fim) deve ser posterior à hora de início (mínimo 1 hora recomendado).");
          return;
        }
      }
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
    "w-full h-10 px-3.5 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-[#0d9488] focus:bg-white transition-colors bg-[#f8fafc] border border-[#cbd5e1] text-slate-900 placeholder:text-slate-400";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-xl p-5 sm:p-6 bg-white border border-[#e2e8f0] shadow-2xl relative text-slate-900 max-h-[92vh] overflow-y-auto my-auto">
        {/* Straight accent header line combining sharp and rounded design */}
        <div className="h-1.5 w-full bg-[#0d9488] absolute top-0 left-0" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#e2e8f0] pt-1">
          <div>
            <h2 className="text-[17px] font-extrabold text-[#0f172a]">
              {initialEvent ? "Editar Compromisso" : "Agendar Compromisso"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {initialEvent ? "Atualiza os detalhes do evento ou elimina-o" : "Reunião, visita a obra ou call executiva"}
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

        {errorMessage && (
          <div className="mt-4 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 bg-[#f0fdfa] border border-[#99f6e4] text-[#0d9488]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#0d9488]" />
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
              Título <span className="text-[#0d9488]">*</span>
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
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Data <span className="text-[#0d9488]">*</span>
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
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">Tipo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className={inputCls}
              >
                {Object.entries(EVENT_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k} className="bg-white text-slate-900">
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start + End time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Hora Início
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Hora Fim (Até)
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
            <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
              Negócio (Opcional)
            </label>
            <select
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className={inputCls}
            >
              <option value="NONE" className="bg-white text-slate-900">Geral / Sem negócio</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id} className="bg-white text-slate-900">
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Buttons */}
          <div className="pt-4 flex items-center justify-between gap-2.5 border-t border-[#e2e8f0]">
            {initialEvent && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="h-10 px-3.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer touch-manipulation active:opacity-80"
              >
                {isDeleting ? "A eliminar..." : "Eliminar"}
              </button>
            ) : <span />}

            <div className="flex items-center gap-2">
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
                {isSubmitting ? "A guardar..." : initialEvent ? "Atualizar" : "Agendar"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
