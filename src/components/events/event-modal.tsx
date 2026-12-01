"use client";

import { useState, useEffect, useRef } from "react";
import { Business, EventType } from "@/lib/types";
import { EVENT_TYPE_LABELS, RECURRENCE_LABELS } from "@/lib/constants";
import { getAutoEndTime, getRecurrenceHumanLabel } from "@/lib/event-utils";
import { X, AlertCircle, Clock, Repeat, Calendar as CalendarIcon, Info, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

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
    recurrence?: string;
    recurrence_count?: number;
    recurrence_until?: string | null;
    update_series?: boolean;
    business_id?: string | null;
  }) => Promise<void>;
  onDelete?: (id: string, options?: { deleteSeries?: boolean }) => Promise<void>;
  businesses: Business[];
  initialEvent?: any | null;
  defaultDate?: string;
  /** Hora inicial sugerida (ex: clicar às 14:30 na vista de dia) */
  defaultTime?: string;
}

export function EventModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  businesses,
  initialEvent,
  defaultDate,
  defaultTime,
}: EventModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [type, setType] = useState<EventType>("MEETING");
  const [businessId, setBusinessId] = useState("NONE");

  // Recorrência
  const [recurrence, setRecurrence] = useState("NONE");
  const [recurrenceDuration, setRecurrenceDuration] = useState("12"); // "4" | "8" | "12" | "26" | "52" | "CUSTOM"
  const [recurrenceUntil, setRecurrenceUntil] = useState("");
  const [updateSeries, setUpdateSeries] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevInitialEventIdRef = useRef<string | undefined>(undefined);

  const isExistingRecurring = Boolean(initialEvent?.recurrence_id);

  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      setShowDeleteConfirm(false);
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
        setRecurrence(initialEvent.recurrence || "NONE");
        setRecurrenceDuration("12");
        setRecurrenceUntil("");
        setUpdateSeries(false);
      } else {
        setTitle("");
        setDate(defaultDate || format(new Date(), "yyyy-MM-dd"));
        setStartTime(defaultTime || "10:00");
        setEndTime(defaultTime ? getAutoEndTime(defaultTime) : "11:00");
        setType("MEETING");
        setBusinessId("NONE");
        setRecurrence("NONE");
        setRecurrenceDuration("12");
        setRecurrenceUntil("");
        setUpdateSeries(false);
      }
      setShowDeleteConfirm(false);
      setErrorMessage(null);
    }

    prevOpenRef.current = true;
    prevInitialEventIdRef.current = initialEvent?.id;
  }, [isOpen, initialEvent, defaultDate, defaultTime]);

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

      const recurrenceCount =
        recurrence !== "NONE" && recurrenceDuration !== "CUSTOM"
          ? parseInt(recurrenceDuration, 10)
          : undefined;

      const recurrenceUntilVal =
        recurrence !== "NONE" && recurrenceDuration === "CUSTOM" && recurrenceUntil
          ? new Date(recurrenceUntil).toISOString()
          : null;

      await onSave({
        id: initialEvent?.id,
        title: title.trim(),
        date: new Date(date).toISOString(),
        start_time: startTime || undefined,
        end_time: endTime || undefined,
        type,
        recurrence: initialEvent?.id ? undefined : recurrence,
        recurrence_count: recurrenceCount,
        recurrence_until: recurrenceUntilVal,
        update_series: isExistingRecurring ? updateSeries : undefined,
        business_id: businessId === "NONE" ? null : businessId,
      });
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message || "Erro ao guardar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDelete = async (deleteSeries = false) => {
    if (!initialEvent?.id || !onDelete) return;
    try {
      setIsDeleting(true);
      await onDelete(initialEvent.id, { deleteSeries });
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message || "Erro ao eliminar.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteClick = () => {
    if (isExistingRecurring) {
      setShowDeleteConfirm(true);
    } else {
      if (confirm("Tens a certeza de que queres eliminar este compromisso?")) {
        executeDelete(false);
      }
    }
  };

  const inputCls =
    "w-full h-10 px-3.5 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-[#1f4e8c] focus:bg-white transition-colors bg-[#f8fafc] border border-[#cbd5e1] text-slate-900 placeholder:text-slate-400";

  // Dia da semana por extenso para contextualizar a recorrência semanal
  let weekdayLabel = "";
  let dayOfMonthLabel = "";
  try {
    if (date) {
      const parsedDate = new Date(date);
      weekdayLabel = format(parsedDate, "EEEE", { locale: pt });
      dayOfMonthLabel = format(parsedDate, "d");
    }
  } catch {}

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl p-5 sm:p-6 bg-white border border-[#e2e8f0] shadow-2xl relative text-slate-900 max-h-[92vh] overflow-y-auto my-auto">
        {/* Straight accent header line */}
        <div className="h-1.5 w-full bg-[#1f4e8c] absolute top-0 left-0" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#e2e8f0] pt-1">
          <div>
            <h2 className="text-[17px] font-extrabold text-[#0f172a] flex items-center gap-2">
              <span>{initialEvent ? "Editar Compromisso" : "Agendar Compromisso"}</span>
              {isExistingRecurring && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                  <Repeat className="w-3 h-3 text-teal-600" />
                  Série Recorrente
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {initialEvent
                ? "Atualiza os detalhes do evento ou série"
                : "Reunião, visita a obra ou compromisso recorrente"}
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
          <div className="mt-4 p-3 rounded-lg text-xs font-semibold flex items-center gap-2 bg-[#f1f5fa] border border-[#c6d4e6] text-[#1f4e8c]">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#1f4e8c]" />
            {errorMessage}
          </div>
        )}

        {/* Sub-painel de Confirmação de Eliminação para Eventos Recorrentes */}
        {showDeleteConfirm ? (
          <div className="mt-5 p-4 rounded-xl border border-red-200 bg-red-50/70 space-y-3 animate-in fade-in">
            <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
              <Trash2 className="w-4 h-4 text-red-600 shrink-0" />
              <span>Como pretendes eliminar este compromisso recorrente?</span>
            </div>
            <p className="text-xs text-red-700">
              Podes remover apenas o compromisso desta data específica ou eliminar toda a série de repetição.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => executeDelete(false)}
                disabled={isDeleting}
                className="flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-100 cursor-pointer transition-colors shadow-2xs"
              >
                {isDeleting ? "A eliminar..." : "Apenas este compromisso"}
              </button>
              <button
                type="button"
                onClick={() => executeDelete(true)}
                disabled={isDeleting}
                className="flex-1 py-2 px-3 text-xs font-black rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer transition-colors shadow-2xs"
              >
                {isDeleting ? "A eliminar..." : "Toda a série recorrente"}
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="py-2 px-3 text-xs font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer transition-colors"
              >
                Voltar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                Título <span className="text-[#1f4e8c]">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Reunião de Obra Semanal"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Date + Type */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
                  Data <span className="text-[#1f4e8c]">*</span>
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

            {/* ── SEÇÃO DE RECORRÊNCIA (Novo Evento ou Edição de Série) ── */}
            {!initialEvent ? (
              <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-black text-teal-900 uppercase tracking-wider">
                    <Repeat className="w-3.5 h-3.5 text-teal-600" />
                    <span>Recorrência / Repetição</span>
                  </label>
                  {recurrence !== "NONE" && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-teal-600 text-white uppercase tracking-wider shadow-2xs">
                      Repetição Ativa
                    </span>
                  )}
                </div>

                <div>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value)}
                    className={inputCls}
                  >
                    <option value="NONE">Não repete (compromisso único)</option>
                    <option value="WEEKLY">Todas as semanas (naquele dia)</option>
                    <option value="BIWEEKLY">A cada 2 semanas (Quinzenal)</option>
                    <option value="MONTHLY">Todos os meses (no mesmo dia)</option>
                    <option value="DAILY">Todos os dias</option>
                  </select>
                </div>

                {recurrence !== "NONE" && (
                  <div className="space-y-3 pt-1 border-t border-teal-200/60 animate-in fade-in duration-150">
                    {/* Explicador Contextual */}
                    <div className="text-xs text-teal-900 font-medium flex items-center gap-2 bg-white p-2.5 rounded-lg border border-teal-200/70 shadow-2xs">
                      <Info className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>
                        {recurrence === "WEEKLY" && (
                          <>
                            Será agendado <strong>todas as semanas</strong> às{" "}
                            <span className="font-bold capitalize text-teal-700">{weekdayLabel || "semanas"}</span> no mesmo horário.
                          </>
                        )}
                        {recurrence === "BIWEEKLY" && (
                          <>
                            Será agendado <strong>a cada 2 semanas</strong> às{" "}
                            <span className="font-bold capitalize text-teal-700">{weekdayLabel || "semanas"}</span> no mesmo horário.
                          </>
                        )}
                        {recurrence === "MONTHLY" && (
                          <>
                            Será agendado <strong>todos os meses</strong> no{" "}
                            <span className="font-bold text-teal-700">dia {dayOfMonthLabel || ""}</span>.
                          </>
                        )}
                        {recurrence === "DAILY" && (
                          <>
                            Será agendado <strong>todos os dias</strong> consecutivamente.
                          </>
                        )}
                      </span>
                    </div>

                    {/* Duração / Limite */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Repetir durante:
                        </label>
                        <select
                          value={recurrenceDuration}
                          onChange={(e) => setRecurrenceDuration(e.target.value)}
                          className={inputCls}
                        >
                          <option value="4">1 mês (4 repetições)</option>
                          <option value="8">2 meses (8 repetições)</option>
                          <option value="12">3 meses (12 repetições) — Padrão</option>
                          <option value="26">6 meses (26 repetições)</option>
                          <option value="52">1 ano (52 repetições)</option>
                          <option value="CUSTOM">Até data limite...</option>
                        </select>
                      </div>

                      {recurrenceDuration === "CUSTOM" && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Até ao dia:
                          </label>
                          <input
                            type="date"
                            required={recurrenceDuration === "CUSTOM"}
                            value={recurrenceUntil}
                            onChange={(e) => setRecurrenceUntil(e.target.value)}
                            className={inputCls}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : isExistingRecurring ? (
              <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-teal-900 font-bold text-xs uppercase tracking-wider">
                  <Repeat className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>Série Recorrente</span>
                </div>
                <p className="text-xs text-slate-600">
                  Este evento faz parte de uma série periódica agendada. Escolhe como queres guardar as alterações:
                </p>
                <div className="space-y-1.5 pt-1 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                    <input
                      type="radio"
                      name="updateSeriesOption"
                      checked={!updateSeries}
                      onChange={() => setUpdateSeries(false)}
                      className="accent-[#1f4e8c]"
                    />
                    <span>Atualizar <strong>apenas este compromisso</strong></span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-medium">
                    <input
                      type="radio"
                      name="updateSeriesOption"
                      checked={updateSeries}
                      onChange={() => setUpdateSeries(true)}
                      className="accent-[#1f4e8c]"
                    />
                    <span>Atualizar <strong>todos os compromissos desta série</strong></span>
                  </label>
                </div>
              </div>
            ) : null}

            {/* Buttons */}
            <div className="pt-4 flex items-center justify-between gap-2.5 border-t border-[#e2e8f0]">
              {initialEvent && onDelete ? (
                <button
                  type="button"
                  onClick={handleDeleteClick}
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
                  className="h-10 px-5 rounded-lg text-xs font-extrabold bg-[#1f4e8c] hover:bg-[#193f72] text-white shadow-xs disabled:opacity-50 active:opacity-85 transition-all border border-[#1f4e8c] cursor-pointer touch-manipulation"
                >
                  {isSubmitting
                    ? "A guardar..."
                    : initialEvent
                    ? updateSeries
                      ? "Atualizar Série"
                      : "Atualizar"
                    : recurrence !== "NONE"
                    ? "Agendar Recorrência"
                    : "Agendar"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
