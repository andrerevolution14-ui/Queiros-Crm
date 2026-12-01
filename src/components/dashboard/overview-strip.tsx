"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { isSameDay, isSameMonth } from "date-fns";
import { AlertTriangle, CalendarClock, GraduationCap, ListChecks, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import { cn } from "@/lib/utils";

interface Kpi {
  href: string;
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  tone?: "default" | "alert";
}

const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

/** Faixa de indicadores: o essencial do dia numa só vista de olhos. */
export function OverviewStrip() {
  const { tasks, events, deals, studies, privacyMode } = useCRM();
  // datas só no cliente (evita diferenças entre servidor e browser)
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setNow(new Date()), 0);
    return () => clearTimeout(t);
  }, []);

  const kpis = useMemo<Kpi[]>(() => {
    const ref = now ?? new Date(0);
    const open = tasks.filter((t) => t.status !== "DONE");
    const priority = open.filter((t) => t.priority === "URGENT" || t.priority === "HIGH");

    const endOfToday = new Date(ref);
    endOfToday.setHours(23, 59, 59, 999);
    const startOfToday = new Date(ref);
    startOfToday.setHours(0, 0, 0, 0);
    const withDue = open.filter((t) => t.due_date);
    const overdue = withDue.filter((t) => new Date(t.due_date!).getTime() < startOfToday.getTime());
    const dueToday = withDue.filter((t) => {
      const d = new Date(t.due_date!).getTime();
      return d >= startOfToday.getTime() && d <= endOfToday.getTime();
    });

    const todayEvents = events
      .filter((e) => {
        try { return isSameDay(new Date(e.date), ref); } catch { return false; }
      })
      .sort((a, b) => (a.start_time || "99").localeCompare(b.start_time || "99"));
    const nowHm = `${String(ref.getHours()).padStart(2, "0")}:${String(ref.getMinutes()).padStart(2, "0")}`;
    const next = todayEvents.find((e) => !e.start_time || (e.end_time || e.start_time) >= nowHm);

    const monthProfit = deals
      .filter((d) => d.status === "COMPLETED")
      .filter((d) => {
        try { return isSameMonth(new Date(d.date), ref); } catch { return false; }
      })
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

    const openStudies = studies.filter((s) => s.status !== "DONE");
    const studying = studies.find((s) => s.status === "STUDYING");

    return [
      {
        href: "/tasks",
        label: "Ações em aberto",
        value: String(open.length),
        sub: priority.length ? `${priority.length} de prioridade alta` : "Sem prioridades críticas",
        icon: ListChecks,
      },
      {
        href: "/tasks",
        label: "Prazos",
        value: String(overdue.length + dueToday.length),
        sub: overdue.length ? `${overdue.length} em atraso · ${dueToday.length} hoje` : dueToday.length ? `${dueToday.length} para hoje` : "Nada a vencer hoje",
        icon: AlertTriangle,
        tone: overdue.length ? "alert" : "default",
      },
      {
        href: "/calendar",
        label: "Agenda de hoje",
        value: String(todayEvents.length),
        sub: next
          ? `Próximo: ${next.start_time ? `${next.start_time} · ` : ""}${next.title}`
          : todayEvents.length
          ? "Todos os compromissos já passaram"
          : "Sem compromissos",
        icon: CalendarClock,
      },
      {
        href: "/finances",
        label: "Lucro realizado · mês",
        value: privacyMode ? "•••••" : eur.format(monthProfit),
        sub: "Negócios fechados este mês",
        icon: TrendingUp,
      },
      {
        href: "/estudar",
        label: "A estudar",
        value: String(openStudies.length),
        sub: studying ? studying.title : openStudies.length ? "Escolhe o próximo tema" : "Sem temas pendentes",
        icon: GraduationCap,
      },
    ];
  }, [tasks, events, deals, studies, privacyMode, now]);

  return (
    <section aria-label="Resumo" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
      {kpis.map((k) => {
        const Icon = k.icon;
        return (
          <Link
            key={k.label}
            href={k.href}
            className="group bg-white rounded-2xl border border-slate-200 px-4 py-3.5 flex flex-col gap-1 min-w-0 hover:border-slate-300"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] uppercase tracking-wider text-slate-500 truncate">{k.label}</span>
              <Icon className={cn("w-4 h-4 shrink-0", k.tone === "alert" ? "text-rose-600" : "text-slate-400 group-hover:text-slate-700")} />
            </div>
            <span
              suppressHydrationWarning
              className={cn(
                "text-[26px] leading-none font-semibold tabular-nums tracking-tight",
                k.tone === "alert" ? "text-rose-700" : "text-slate-900"
              )}
            >
              {now ? k.value : "—"}
            </span>
            <span suppressHydrationWarning className="text-[11.5px] text-slate-500 truncate">
              {now ? k.sub : " "}
            </span>
          </Link>
        );
      })}
    </section>
  );
}
