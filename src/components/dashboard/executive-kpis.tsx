"use client";

import { Business, Task, Event } from "@/lib/types";
import { Building2, CheckCircle2, Zap, Calendar, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

interface ExecutiveKPIsProps {
  businesses: Business[];
  tasks: Task[];
  events: Event[];
}

export function ExecutiveKPIs({ businesses, tasks, events }: ExecutiveKPIsProps) {
  const pendingTasks = tasks.filter((t) => t.status !== "DONE");
  const doneTasks = tasks.filter((t) => t.status === "DONE");
  const urgentTasks = pendingTasks.filter((t) => t.priority === "URGENT" || t.priority === "HIGH");
  const completionRate = tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0;
  const nextEvent = events[0];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Negócios em Foco */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#eae5dc] shadow-sm hover:border-[#ded8cd] transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
            Negócios Ativos
          </span>
          <div className="w-8 h-8 rounded-xl bg-[#fef3c7] flex items-center justify-center text-[#d97706]">
            <Building2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#1c1917]">
            {businesses.length}
          </span>
          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
            100% Cobertura
          </span>
        </div>
        <p className="text-[11px] text-[#78716c] mt-1 truncate">
          Wholetailing, Construção, Promoção...
        </p>
      </div>

      {/* 2. Taxa de Execução */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#eae5dc] shadow-sm hover:border-[#ded8cd] transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
            Execução de Metas
          </span>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#1c1917]">
            {completionRate}%
          </span>
          <span className="text-xs font-semibold text-[#78716c]">
            {doneTasks.length}/{tasks.length} feitas
          </span>
        </div>
        <div className="h-1.5 w-full bg-[#f0ece4] rounded-full overflow-hidden mt-2">
          <div
            className="h-full bg-gradient-to-r from-[#d97706] to-[#10b981] rounded-full transition-all duration-700"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      {/* 3. Ações Críticas & Risco */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#eae5dc] shadow-sm hover:border-[#ded8cd] transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
            Ações Críticas
          </span>
          <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <Zap className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-[#1c1917]">
            {urgentTasks.length}
          </span>
          <span
            className={
              urgentTasks.length > 0
                ? "text-xs font-semibold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200"
                : "text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200"
            }
          >
            {urgentTasks.length > 0 ? "Requer Atenção" : "Sob Controlo"}
          </span>
        </div>
        <p className="text-[11px] text-[#78716c] mt-1">
          {urgentTasks.length > 0 ? `${urgentTasks[0].title.slice(0, 24)}...` : "Sem gargalos críticos hoje"}
        </p>
      </div>

      {/* 4. Próximo Marco / Evento */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#eae5dc] shadow-sm hover:border-[#ded8cd] transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-[#8c827a] uppercase tracking-wider">
            Próximo Marco
          </span>
          <div className="w-8 h-8 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
            <Calendar className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-sm sm:text-base font-black text-[#1c1917] truncate">
            {nextEvent ? nextEvent.title : "Livre"}
          </span>
        </div>
        <p className="text-[11px] font-semibold text-[#d97706] mt-1 truncate">
          {nextEvent
            ? `${format(new Date(nextEvent.date), "dd MMM", { locale: pt })} • ${nextEvent.start_time || "Dia todo"}`
            : "Sem reuniões marcadas para hoje"}
        </p>
      </div>
    </div>
  );
}
