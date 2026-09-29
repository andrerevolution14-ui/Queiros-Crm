"use client";

import { WeeklyProgress } from "@/lib/types";
import { CheckCircle2, Target, AlertTriangle, Trophy } from "lucide-react";

interface WeeklyProgressCardProps {
  progress: WeeklyProgress;
  totalBusinesses?: number;
  totalEventsToday?: number;
}

export function WeeklyProgressCard({
  progress,
  totalBusinesses = 5,
  totalEventsToday = 0,
}: WeeklyProgressCardProps) {
  const { total, completed, percentage, urgentsRemaining, xpPoints, level } = progress;
  const pending = total - completed;

  const kpis = [
    {
      label: "Negócios Ativos",
      value: totalBusinesses,
      suffix: "",
      sub: "todos operacionais",
      subColor: "#2d7a4a",
      icon: Target,
      iconColor: "#8b5e3c",
      accent: "#fdf7f0",
      border: "#edddc8",
    },
    {
      label: "Tarefas Concluídas",
      value: completed,
      suffix: `/${total}`,
      sub: `${percentage}% esta semana`,
      subColor: "#8b5e3c",
      icon: CheckCircle2,
      iconColor: "#2d7a4a",
      accent: "#f0faf4",
      border: "#b7e4c7",
    },
    {
      label: "Tarefas Pendentes",
      value: pending,
      suffix: "",
      sub: urgentsRemaining > 0 ? `${urgentsRemaining} urgentes` : "tudo em dia",
      subColor: urgentsRemaining > 0 ? "#b83030" : "#2d7a4a",
      icon: AlertTriangle,
      iconColor: pending > 0 ? "#b83030" : "#2d7a4a",
      accent: pending > 0 ? "#fef2f2" : "#f0faf4",
      border: pending > 0 ? "#fca5a5" : "#b7e4c7",
    },
    {
      label: "Nível & XP",
      value: level,
      suffix: "",
      sub: `+${xpPoints} XP esta semana`,
      subColor: "#8b5e3c",
      icon: Trophy,
      iconColor: "#a07048",
      accent: "#fdf7f0",
      border: "#edddc8",
      prefix: "Nv.",
    },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl p-4 transition-all hover:-translate-y-0.5"
              style={{
                background: "#ffffff",
                border: "1px solid #e8e0d4",
                boxShadow: "0 1px 4px rgba(60,40,20,0.06)",
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: "#9c8e82" }}
                >
                  {kpi.label}
                </span>
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: kpi.accent, border: `1px solid ${kpi.border}` }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: kpi.iconColor }} />
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                {kpi.prefix && (
                  <span className="text-sm font-bold" style={{ color: "#1c1612" }}>
                    {kpi.prefix}
                  </span>
                )}
                <span
                  className="text-2xl sm:text-3xl font-extrabold font-mono leading-none"
                  style={{ color: "#1c1612", letterSpacing: "-0.04em" }}
                >
                  {kpi.value}
                </span>
                {kpi.suffix && (
                  <span className="text-sm font-semibold" style={{ color: "#9c8e82" }}>
                    {kpi.suffix}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-semibold mt-1" style={{ color: kpi.subColor }}>
                {kpi.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Productivity Progress Bar */}
      <div
        className="rounded-2xl p-5 sm:p-6"
        style={{
          background: "#ffffff",
          border: "1px solid #e8e0d4",
          boxShadow: "0 1px 4px rgba(60,40,20,0.06)",
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3
              className="text-[13px] font-bold uppercase tracking-wider"
              style={{ color: "#1c1612", letterSpacing: "0.06em" }}
            >
              Rendimento Semanal
            </h3>
            <p className="text-[12px] mt-0.5" style={{ color: "#9c8e82" }}>
              Produtividade medida pelas tarefas concluídas em todos os negócios
            </p>
          </div>
          <div
            className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-bold font-mono"
            style={{
              background: "#fdf7f0",
              border: "1px solid #edddc8",
              color: "#8b5e3c",
            }}
          >
            {completed}/{total} · {percentage}%
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ background: "#f0ece6" }}
          >
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${Math.max(percentage, total === 0 ? 0 : 2)}%`,
                background:
                  percentage === 100
                    ? "linear-gradient(90deg, #2d7a4a, #4ade80)"
                    : "linear-gradient(90deg, #7a4a2e, #a07048, #c49a6c)",
              }}
            />
          </div>
          <div
            className="flex items-center justify-between text-[11px] font-semibold font-mono"
            style={{ color: "#c49a6c" }}
          >
            <span>0%</span>
            <span>50%</span>
            <span>{percentage === 100 ? "✓ Meta Atingida" : "100% Meta Semanal"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
