"use client";

import { useState, useMemo } from "react";
import { useCRM } from "@/components/layout/crm-shell";
import { FutureDeal } from "@/lib/types";
import { DEAL_TYPE_LABELS, DEAL_STATUS_LABELS } from "@/lib/constants";
import {
  Sparkles,
  TrendingUp,
  Plus,
  Calendar,
  Building2,
  DollarSign,
  Filter,
  X,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ArrowUpRight,
  BarChart3,
  CheckCircle,
  Clock,
  Briefcase,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

const MONTHS_NAMES = [
  { value: "ALL", label: "Todos os Meses" },
  { value: "0", label: "Janeiro" },
  { value: "1", label: "Fevereiro" },
  { value: "2", label: "Março" },
  { value: "3", label: "Abril" },
  { value: "4", label: "Maio" },
  { value: "5", label: "Junho" },
  { value: "6", label: "Julho" },
  { value: "7", label: "Agosto" },
  { value: "8", label: "Setembro" },
  { value: "9", label: "Outubro" },
  { value: "10", label: "Novembro" },
  { value: "11", label: "Dezembro" },
];

export function FutureFinancesView() {
  const {
    futureDeals,
    businesses,
    privacyMode,
    togglePrivacyMode,
    saveFutureDeal,
    deleteFutureDeal,
  } = useCRM();

  const currentYear = new Date().getFullYear();

  // Filtros
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
  const [selectedMonth, setSelectedMonth] = useState<string>("ALL");
  const [selectedBizId, setSelectedBizId] = useState<string>("ALL");
  const [selectedType, setSelectedType] = useState<string>("ALL");

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<FutureDeal | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDate, setFormDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [formBizId, setFormBizId] = useState("NONE");
  const [formType, setFormType] = useState("SALE");
  const [formStatus, setFormStatus] = useState("COMPLETED");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Helper para formatar moeda com privacidade
  const formatMoney = (val: number) => {
    if (privacyMode) return "•••••• €";
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Filtragem dos lucros vindouros
  const filteredDeals = useMemo(() => {
    return futureDeals.filter((deal) => {
      const d = new Date(deal.date);
      if (selectedYear !== "ALL" && d.getFullYear().toString() !== selectedYear) return false;
      if (selectedMonth !== "ALL" && d.getMonth().toString() !== selectedMonth) return false;
      if (selectedBizId !== "ALL") {
        if (selectedBizId === "NONE" && deal.business_id) return false;
        if (selectedBizId !== "NONE" && deal.business_id !== selectedBizId) return false;
      }
      if (selectedType !== "ALL" && deal.type !== selectedType) return false;
      return true;
    });
  }, [futureDeals, selectedYear, selectedMonth, selectedBizId, selectedType]);

  // Cálculos de KPIs
  const totalProfit = useMemo(() => {
    return filteredDeals
      .filter((d) => d.status === "COMPLETED")
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  }, [filteredDeals]);

  const thisMonthProfit = useMemo(() => {
    const now = new Date();
    return futureDeals
      .filter((d) => {
        const date = new Date(d.date);
        return (
          d.status === "COMPLETED" &&
          date.getFullYear() === now.getFullYear() &&
          date.getMonth() === now.getMonth()
        );
      })
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  }, [futureDeals]);

  const thisQuarterProfit = useMemo(() => {
    const now = new Date();
    const currentQ = Math.floor(now.getMonth() / 3);
    return futureDeals
      .filter((d) => {
        const date = new Date(d.date);
        const dealQ = Math.floor(date.getMonth() / 3);
        return (
          d.status === "COMPLETED" &&
          date.getFullYear() === now.getFullYear() &&
          dealQ === currentQ
        );
      })
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  }, [futureDeals]);

  const pendingProfit = useMemo(() => {
    return filteredDeals
      .filter((d) => d.status === "PENDING")
      .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  }, [filteredDeals]);

  const avgDealProfit = useMemo(() => {
    const completed = filteredDeals.filter((d) => d.status === "COMPLETED");
    if (completed.length === 0) return 0;
    return totalProfit / completed.length;
  }, [filteredDeals, totalProfit]);

  // Distribuição de lucro manifestado por negócio
  const profitByBusiness = useMemo(() => {
    const map: Record<string, { name: string; color: string; amount: number; count: number }> = {};

    filteredDeals
      .filter((d) => d.status === "COMPLETED")
      .forEach((d) => {
        const bId = d.business_id || "NONE";
        const biz = businesses.find((b) => b.id === bId);
        const name = biz ? biz.name.split("—")[0].trim() : "Geral / Outro";
        const color = biz ? biz.color_code : "#64748b";

        if (!map[bId]) {
          map[bId] = { name, color, amount: 0, count: 0 };
        }
        map[bId].amount += Number(d.amount) || 0;
        map[bId].count += 1;
      });

    return Object.values(map).sort((a, b) => b.amount - a.amount);
  }, [filteredDeals, businesses]);

  const openNewDealModal = () => {
    setEditingDeal(null);
    setFormTitle("");
    setFormDescription("");
    setFormAmount("");
    setFormDate(format(new Date(), "yyyy-MM-dd"));
    setFormBizId(selectedBizId !== "ALL" ? selectedBizId : "NONE");
    setFormType("SALE");
    setFormStatus("COMPLETED");
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditDealModal = (d: FutureDeal) => {
    setEditingDeal(d);
    setFormTitle(d.title);
    setFormDescription(d.description || "");
    setFormAmount(d.amount.toString());
    setFormDate(format(new Date(d.date), "yyyy-MM-dd"));
    setFormBizId(d.business_id || "NONE");
    setFormType(d.type);
    setFormStatus(d.status);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setErrorMsg("Introduz a identificação do lucro ou deal manifestado.");
      return;
    }
    const parsedAmount = parseFloat(formAmount);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      setErrorMsg("Introduz um montante válido em euros (€).");
      return;
    }
    if (!formDate) {
      setErrorMsg("Seleciona a data da conquista manifestada.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      await saveFutureDeal({
        id: editingDeal?.id,
        title: formTitle.trim(),
        description: formDescription.trim() || undefined,
        amount: parsedAmount,
        date: new Date(formDate).toISOString(),
        type: formType,
        status: formStatus,
        business_id: formBizId === "NONE" ? null : formBizId,
      });

      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Erro ao guardar lucro vindouro.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tens a certeza de que queres eliminar este lucro vindouro?")) return;
    try {
      await deleteFutureDeal(id);
    } catch (err: any) {
      alert("Erro ao eliminar: " + err.message);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full space-y-6">
        {/* Banner Motivacional de Manifestação */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-teal-500/10 border border-amber-300/40 dark:border-amber-500/20 p-4 sm:p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500 text-white shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>Espaço de Manifestação & Lucros Vindouros</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                  Totalmente Isolado
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Regista aqui as tuas metas e lucros como se já estivessem concretizados e na tua conta bancária.
                Esta aba é 100% independente e não afeta nem altera as tuas finanças reais, métricas do dashboard ou relatórios.
              </p>
            </div>
          </div>
        </div>

        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-2xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                  Lucros Vindouros
                </h1>
                {privacyMode && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 flex items-center gap-1">
                    <EyeOff className="w-3 h-3" />
                    Modo Privado Ativo
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Visualização clara do teu futuro financeiro, expansão de negócios e contratos a caminho
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePrivacyMode}
              className={cn(
                "h-10 px-3.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer",
                privacyMode
                  ? "bg-amber-500 text-white border-amber-600 hover:bg-amber-600"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
              )}
            >
              {privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-slate-500" />}
              <span>{privacyMode ? "Valores Ocultos" : "Ocultar Valores"}</span>
            </button>

            <button
              type="button"
              onClick={openNewDealModal}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 cursor-pointer touch-manipulation"
            >
              <Plus className="w-4 h-4 text-amber-200 stroke-[3]" />
              <span>Manifestar Lucro</span>
            </button>
          </div>
        </div>

        {/* Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Manifestado */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-amber-500 absolute top-0 left-0" />
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-wider">Total Manifestado</span>
              <DollarSign className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {formatMoney(totalProfit)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {filteredDeals.filter((d) => d.status === "COMPLETED").length} transações visualizadas
            </div>
          </div>

          {/* Card 2: Manifestado Este Mês */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-purple-500 absolute top-0 left-0" />
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-wider">Previsto Este Mês</span>
              <Calendar className="w-4 h-4 text-purple-600" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight">
                {formatMoney(thisMonthProfit)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Mês de {format(new Date(), "MMMM yyyy", { locale: pt })}
            </div>
          </div>

          {/* Card 3: Manifestado Este Trimestre */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-teal-500 absolute top-0 left-0" />
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-wider">Meta Este Trimestre</span>
              <TrendingUp className="w-4 h-4 text-teal-600" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl sm:text-3xl font-black text-teal-700 dark:text-teal-400 tracking-tight">
                {formatMoney(thisQuarterProfit)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Trimestre atual (Q{Math.floor(new Date().getMonth() / 3) + 1} {new Date().getFullYear()})
            </div>
          </div>

          {/* Card 4: Ticket Médio Manifestado */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs relative overflow-hidden flex flex-col justify-between">
            <div className="h-1 w-full bg-emerald-500 absolute top-0 left-0" />
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-[11px] font-black uppercase tracking-wider">Média por Operação</span>
              <ArrowUpRight className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {formatMoney(avgDealProfit)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {pendingProfit > 0 ? (
                <span className="text-amber-600 font-bold">
                  + {formatMoney(pendingProfit)} em atração
                </span>
              ) : (
                "Rendimento médio por transação"
              )}
            </div>
          </div>
        </div>

        {/* Breakdown por Negócio */}
        {profitByBusiness.length > 0 && (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Distribuição de Lucro Vindouro por Negócio
                </h3>
              </div>
              <span className="text-xs font-bold text-slate-500">
                Total: {formatMoney(totalProfit)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {profitByBusiness.map((item, idx) => {
                const pct = totalProfit > 0 ? Math.round((item.amount / totalProfit) * 100) : 0;
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</span>
                      </div>
                      <span className="font-black text-slate-900 dark:text-white shrink-0">
                        {formatMoney(item.amount)}
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                      <span>{item.count} negócio(s)</span>
                      <span className="font-bold">{pct}% do total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">Filtros:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Year */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-400 font-bold">Ano:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Todos os Anos</option>
                <option value="2026">2026</option>
                <option value="2027">2027</option>
                <option value="2028">2028</option>
                <option value="2029">2029</option>
                <option value="2030">2030</option>
                <option value="2025">2025</option>
              </select>
            </div>

            {/* Month */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-400 font-bold">Mês:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                {MONTHS_NAMES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Business */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Building2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <select
                value={selectedBizId}
                onChange={(e) => setSelectedBizId(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[170px]"
              >
                <option value="ALL">Todos os Negócios</option>
                <option value="NONE">Geral / Sem Negócio</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name.split("—")[0].trim()}
                  </option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Todos os Tipos</option>
                {Object.entries(DEAL_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Transactions Table / List */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <span>Histórico de Lucros Manifestados</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                  Vindouros
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {filteredDeals.length} registo(s) encontrado(s)
              </p>
            </div>
          </div>

          {filteredDeals.length === 0 ? (
            <div className="py-16 text-center p-8">
              <Sparkles className="w-10 h-10 text-amber-400 mx-auto mb-2 animate-bounce" />
              <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
                Nenhum lucro vindouro registado para este filtro
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Clica em "Manifestar Lucro" para registar o primeiro lucro que vais concretizar, como se já estivesse na tua conta.
              </p>
              <button
                type="button"
                onClick={openNewDealModal}
                className="mt-4 h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Manifestar Primeiro Lucro</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredDeals.map((deal) => {
                const bizColor = deal.business?.color_code || "#0284c7";
                const isCompleted = deal.status === "COMPLETED";

                return (
                  <div
                    key={deal.id}
                    className="p-4 sm:p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex items-start gap-3">
                      <div
                        className={cn(
                          "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                          isCompleted
                            ? "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                            : "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800"
                        )}
                      >
                        {isCompleted ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                            {deal.title}
                          </span>

                          {deal.business ? (
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md border truncate"
                              style={{
                                backgroundColor: `${bizColor}12`,
                                color: bizColor,
                                borderColor: `${bizColor}30`,
                              }}
                            >
                              {deal.business.name.split("—")[0].trim()}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">
                              Geral
                            </span>
                          )}

                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {DEAL_TYPE_LABELS[deal.type] || deal.type}
                          </span>

                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-md",
                              isCompleted
                                ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200"
                                : "bg-purple-50 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200"
                            )}
                          >
                            {isCompleted ? "Manifestado / Realizado" : "Em Processo / Atração"}
                          </span>
                        </div>

                        {deal.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 italic">
                            "{deal.description}"
                          </p>
                        )}

                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{format(new Date(deal.date), "dd 'de' MMMM 'de' yyyy", { locale: pt })}</span>
                        </div>
                      </div>
                    </div>

                    {/* Amount & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-12 sm:pl-0">
                      <div className="text-right">
                        <span className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 font-mono tracking-tight block">
                          +{formatMoney(deal.amount)}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">Lucro Manifestado</span>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => openEditDealModal(deal)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(deal.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Lucro Vindouro / Manifestação */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 shadow-2xl relative text-slate-900 dark:text-white max-h-[92vh] overflow-y-auto my-auto">
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-purple-500 absolute top-0 left-0 rounded-t-2xl" />

            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 pt-1">
              <div>
                <h2 className="text-[17px] font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>{editingDeal ? "Editar Lucro Vindouro" : "Manifestar Novo Lucro"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Regista como se já fosse uma realidade alcançada
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Título / Deal */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Identificação do Negócio / Conquista <span className="text-amber-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Venda Prédio Reabilitado Porto ou Escritura Moradia"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Montante Ganho (€) */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Lucro Líquido a Manifestar (€) <span className="text-amber-600">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                    €
                  </span>
                  <input
                    type="number"
                    step="any"
                    required
                    min="0"
                    placeholder="Ex: 100000"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    className="w-full h-11 pl-9 pr-3.5 rounded-lg text-base font-black font-mono focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-amber-600 dark:text-amber-400"
                  />
                </div>
              </div>

              {/* Data & Negócio */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Data da Realização <span className="text-amber-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Negócio Associado
                  </label>
                  <select
                    value={formBizId}
                    onChange={(e) => setFormBizId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="NONE">Geral / Sem negócio</option>
                    {businesses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name.split("—")[0].trim()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tipo de Rendimento & Estado */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Tipo de Operação
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {Object.entries(DEAL_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Estado Mental / Foco
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="COMPLETED">Manifestado / Realizado</option>
                    <option value="PENDING">Em Processo / Atração</option>
                  </select>
                </div>
              </div>

              {/* Descrição / Afirmação */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Afirmação ou Notas de Manifestação (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Sinto gratidão por este negócio fechado com sucesso, liquidez total e margem de excelência."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-amber-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="h-10 px-4 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg text-xs font-black bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "A guardar..." : editingDeal ? "Atualizar Registo" : "Manifestar Lucro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
