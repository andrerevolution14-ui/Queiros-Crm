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
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
            Negócios Ativos
          </span>
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {businesses.length}
          </span>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
            100% Cobertura
          </span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
          Wholetailing, Construção, Promoção...
        </p>
      </div>

      {/* 2. Taxa de Execução */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
            Execução de Metas
          </span>
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {completionRate}%
          </span>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">
            {doneTasks.length}/{tasks.length} feitas
          </span>
        </div>
        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 rounded-full transition-all duration-700"
            style={{ width: `${completionRate}%` }}
          />
        </div>
      </div>

      {/* 3. Ações Críticas & Risco */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
            Ações Críticas
          </span>
          <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Zap className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {urgentTasks.length}
          </span>
          <span
            className={
              urgentTasks.length > 0
                ? "text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800"
                : "text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800"
            }
          >
            {urgentTasks.length > 0 ? "Requer Atenção" : "Sob Controlo"}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
          {urgentTasks.length > 0 ? `${urgentTasks[0].title.slice(0, 24)}...` : "Sem gargalos críticos hoje"}
        </p>
      </div>

      {/* 4. Próximo Marco / Evento */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">
            Próximo Marco
          </span>
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Calendar className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
            {nextEvent ? nextEvent.title : "Livre"}
          </span>
        </div>
        <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-1 truncate">
          {nextEvent
            ? `${format(new Date(nextEvent.date), "dd MMM", { locale: pt })} • ${nextEvent.start_time || "Dia todo"}`
            : "Sem reuniões marcadas para hoje"}
        </p>
      </div>
    </div>
  );
}
