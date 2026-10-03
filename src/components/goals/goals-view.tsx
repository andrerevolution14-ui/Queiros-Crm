"use client";

import { useState, useMemo } from "react";
import { useCRM } from "@/components/layout/crm-shell";
import { Goal, Business } from "@/lib/types";
import { DEFAULT_QUARTERS } from "@/lib/constants";
import {
  Target,
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  Building2,
  TrendingUp,
  X,
  Edit2,
  Trash2,
  Check,
  Award,
  Sparkles,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { pt } from "date-fns/locale";

export function GoalsView() {
  const {
    goals,
    businesses,
    saveGoal,
    toggleGoal,
    deleteGoal,
    openMobileMenu,
    onOpenCommandBar,
  } = useCRM();

  // Trimestre atual padrão (Q4 2026)
  const currentQStr = useMemo(() => {
    const now = new Date();
    const qNum = Math.floor(now.getMonth() / 3) + 1;
    return `Q${qNum} ${now.getFullYear()}`;
  }, []);

  const [selectedQuarter, setSelectedQuarter] = useState<string>("Q4 2026");
  const [selectedBizId, setSelectedBizId] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "COMPLETED">("ACTIVE");

  // Modal de Goal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  // Estados do formulário
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formQuarter, setFormQuarter] = useState("Q4 2026");
  const [formBizId, setFormBizId] = useState("NONE");
  const [formTarget, setFormTarget] = useState("");
  const [formCurrent, setFormCurrent] = useState("");
  const [formUnit, setFormUnit] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Obter lista única de trimestres a partir de Q4 2026 para cima, ordenada cronologicamente
  const availableQuarters = useMemo(() => {
    const set = new Set<string>(DEFAULT_QUARTERS);
    if (currentQStr) set.add(currentQStr);
    goals.forEach((g) => {
      if (g.quarter) set.add(g.quarter);
    });
    return Array.from(set).sort((a, b) => {
      const matchA = a.match(/Q([1-4])\s*(\d{4})/i);
      const matchB = b.match(/Q([1-4])\s*(\d{4})/i);
      const valA = matchA ? parseInt(matchA[2], 10) * 10 + parseInt(matchA[1], 10) : 0;
      const valB = matchB ? parseInt(matchB[2], 10) * 10 + parseInt(matchB[1], 10) : 0;
      return valA - valB;
    });
  }, [goals, currentQStr]);

  // Filtragem
  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      if (selectedQuarter !== "ALL" && g.quarter !== selectedQuarter) return false;
      if (selectedBizId !== "ALL") {
        if (selectedBizId === "NONE" && g.business_id) return false;
        if (selectedBizId !== "NONE" && g.business_id !== selectedBizId) return false;
      }
      return true;
    });
  }, [goals, selectedQuarter, selectedBizId]);

  const activeGoals = useMemo(() => filteredGoals.filter((g) => !g.completed), [filteredGoals]);
  const completedGoals = useMemo(() => filteredGoals.filter((g) => g.completed), [filteredGoals]);

  // Métricas
  const totalCount = filteredGoals.length;
  const completedCount = completedGoals.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const openNewGoalModal = () => {
    setEditingGoal(null);
    setFormTitle("");
    setFormDescription("");
    setFormQuarter(selectedQuarter !== "ALL" ? selectedQuarter : currentQStr);
    setFormBizId(selectedBizId !== "ALL" ? selectedBizId : "NONE");
    setFormTarget("");
    setFormCurrent("");
    setFormUnit("");
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditGoalModal = (g: Goal) => {
    setEditingGoal(g);
    setFormTitle(g.title);
    setFormDescription(g.description || "");
    setFormQuarter(g.quarter);
    setFormBizId(g.business_id || "NONE");
    setFormTarget(g.target_value ? g.target_value.toString() : "");
    setFormCurrent(g.current_value ? g.current_value.toString() : "");
    setFormUnit(g.unit || "");
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setErrorMsg("Introduz o título do objetivo.");
      return;
    }
    if (!formQuarter.trim()) {
      setErrorMsg("Seleciona o trimestre do objetivo.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      await saveGoal({
        id: editingGoal?.id,
        title: formTitle.trim(),
        description: formDescription.trim() || undefined,
        quarter: formQuarter.trim(),
        business_id: formBizId === "NONE" ? null : formBizId,
        target_value: formTarget ? parseFloat(formTarget) : null,
        current_value: formCurrent ? parseFloat(formCurrent) : null,
        unit: formUnit.trim() || null,
      });

      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message || "Erro ao guardar objetivo.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tens a certeza de que queres eliminar este objetivo?")) return;
    try {
      await deleteGoal(id);
    } catch (err: any) {
      alert("Erro ao eliminar: " + err.message);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
      {/* Top Banner / Header Container */}
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full space-y-6">
        {/* Title and Top Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-teal-400 shadow-2xs">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                  Objetivos Trimestrais & OKRs
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Planeamento estratégico por trimestre, metas de execução e arquivo de vitórias por negócio
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewGoalModal}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700 text-white text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 cursor-pointer touch-manipulation"
          >
            <Plus className="w-4 h-4 text-emerald-400 dark:text-white stroke-[3]" />
            <span>Novo Objetivo</span>
          </button>
        </div>

        {/* Progress & KPI Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Progress Bar Card */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs md:col-span-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Progresso Trimestral {selectedQuarter !== "ALL" ? `(${selectedQuarter})` : ""}
                </span>
              </div>
              <span className="text-sm font-black text-teal-700 dark:text-teal-400">
                {progressPct}% Concluído
              </span>
            </div>

            {/* Progress track */}
            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden p-0.5 border border-slate-200/80 dark:border-slate-700">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500 shadow-xs"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <span>{completedCount} objetivos atingidos</span>
              <span>{activeGoals.length} em curso</span>
              <span>{totalCount} metas no total</span>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-center">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Metas Ativas vs Concluídas
            </span>
            <div className="flex items-baseline gap-3 mt-2">
              <span className="text-3xl font-black text-slate-900 dark:text-white">
                {completedCount}
              </span>
              <span className="text-sm text-slate-400 font-bold">/ {totalCount} total</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>
                {progressPct === 100 && totalCount > 0
                  ? "Parabéns! Todas as metas foram atingidas!"
                  : `${activeGoals.length} meta(s) a focar neste período.`}
              </span>
            </p>
          </div>
        </div>

        {/* Filters Bar & Section Tabs */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Tabs: Ativos vs Concluídos */}
          <div className="flex items-center rounded-xl p-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab("ACTIVE")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer",
                activeTab === "ACTIVE"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              )}
            >
              <Circle className="w-3 h-3 text-amber-500 fill-amber-500/20" />
              <span>Em Curso ({activeGoals.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("COMPLETED")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer",
                activeTab === "COMPLETED"
                  ? "bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
              )}
            >
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span>Concluídos ({completedGoals.length})</span>
            </button>
          </div>

          {/* Selectors: Quarter and Business */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Quarter Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="ALL">Todos os Trimestres</option>
                {availableQuarters.map((q) => (
                  <option key={q} value={q} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {q} {q === currentQStr ? "(Atual)" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Business Filter */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Building2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <select
                value={selectedBizId}
                onChange={(e) => setSelectedBizId(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer max-w-[180px]"
              >
                <option value="ALL">Todos os Negócios</option>
                <option value="NONE">Geral / Sem Negócio</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    {b.name.split("—")[0].trim()}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Goals Grid / List */}
        {activeTab === "ACTIVE" ? (
          <div>
            {activeGoals.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 mx-auto flex items-center justify-center text-teal-600 dark:text-teal-400 mb-3 shadow-2xs">
                  <Target className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Sem objetivos ativos para este filtro
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Cria o teu primeiro objetivo trimestral para definir metas claras de faturamento, obras ou expansão.
                </p>
                <button
                  type="button"
                  onClick={openNewGoalModal}
                  className="mt-4 h-9 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Definir Novo Objetivo</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeGoals.map((goal) => {
                  const bizColor = goal.business?.color_code || "#0284c7";
                  const hasProgress =
                    goal.target_value !== null &&
                    goal.target_value !== undefined &&
                    goal.target_value > 0;
                  const itemProgress = hasProgress
                    ? Math.min(100, Math.round(((goal.current_value || 0) / goal.target_value!) * 100))
                    : null;

                  return (
                    <div
                      key={goal.id}
                      style={{ borderLeftColor: bizColor, borderLeftWidth: "4px" }}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between group relative"
                    >
                      <div>
                        {/* Quarter and Biz Tags */}
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                            {goal.quarter}
                          </span>

                          {goal.business ? (
                            <span
                              className="text-[10.5px] font-bold px-2 py-0.5 rounded-md border truncate max-w-[140px]"
                              style={{
                                backgroundColor: `${bizColor}12`,
                                color: bizColor,
                                borderColor: `${bizColor}30`,
                              }}
                            >
                              {goal.business.name.split("—")[0].trim()}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-slate-400">Geral</span>
                          )}
                        </div>

                        {/* Title & Check Action */}
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleGoal(goal.id)}
                            title="Marcar como concluído"
                            className="mt-0.5 w-6 h-6 rounded-lg border-2 border-slate-300 dark:border-slate-600 hover:border-teal-500 hover:bg-teal-50 dark:hover:bg-teal-950/50 flex items-center justify-center text-transparent hover:text-teal-600 transition-all cursor-pointer shrink-0"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                              {goal.title}
                            </h3>
                            {goal.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                {goal.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Numeric Target / Progress if present */}
                        {hasProgress && (
                          <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className="text-slate-600 dark:text-slate-300">
                                {goal.current_value || 0} / {goal.target_value} {goal.unit || ""}
                              </span>
                              <span className="text-teal-700 dark:text-teal-400">{itemProgress}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-teal-600"
                                style={{ width: `${itemProgress}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer Actions */}
                      <div className="flex items-center justify-between pt-3 mt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <span className="text-[10px] text-slate-400">
                          {format(new Date(goal.created_at), "dd MMM yyyy", { locale: pt })}
                        </span>
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => openEditGoalModal(goal)}
                            className="p-1 rounded-md text-slate-400 hover:text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Editar"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(goal.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Seção de Concluídos / Arquivo de Vitórias */
          <div>
            {completedGoals.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-8 shadow-xs">
                <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
                  Ainda sem objetivos concluídos
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Marca objetivos como concluídos quando atingires as tuas metas e eles ficarão guardados aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedGoals.map((goal) => {
                  const bizColor = goal.business?.color_code || "#10b981";

                  return (
                    <div
                      key={goal.id}
                      style={{ borderLeftColor: bizColor, borderLeftWidth: "4px" }}
                      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between opacity-90 group relative"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800 flex items-center gap-1">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                            Concluído em {goal.quarter}
                          </span>

                          {goal.business && (
                            <span
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md border truncate max-w-[120px]"
                              style={{
                                backgroundColor: `${bizColor}12`,
                                color: bizColor,
                                borderColor: `${bizColor}30`,
                              }}
                            >
                              {goal.business.name.split("—")[0].trim()}
                            </span>
                          )}
                        </div>

                        <div className="flex items-start gap-3 mt-2">
                          <button
                            type="button"
                            onClick={() => toggleGoal(goal.id)}
                            title="Reabrir objetivo (marcar como pendente)"
                            className="mt-0.5 w-6 h-6 rounded-lg bg-emerald-500 border border-emerald-600 flex items-center justify-center text-white transition-all cursor-pointer shrink-0 shadow-2xs hover:bg-emerald-600"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </button>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 line-through decoration-emerald-500/80">
                              {goal.title}
                            </h3>
                            {goal.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {goal.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-4 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                        <span>
                          {goal.completed_at
                            ? `Concluído a ${format(new Date(goal.completed_at), "dd MMM yyyy", { locale: pt })}`
                            : "Concluído"}
                        </span>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleDelete(goal.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-red-600 transition-colors"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de Criação / Edição de Objetivo */}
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
            <div className="h-1.5 w-full bg-teal-600 absolute top-0 left-0 rounded-t-2xl" />

            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 pt-1">
              <div>
                <h2 className="text-[17px] font-black text-slate-900 dark:text-white">
                  {editingGoal ? "Editar Objetivo Trimestral" : "Definir Novo Objetivo"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Alinha metas e marcos estratégicos por trimestre e negócio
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
              {/* Título */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Título do Objetivo <span className="text-teal-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Fechar 3 aquisições de Fix and Flip"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-teal-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Descrição / Critérios de Sucesso
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalhes ou passos cruciais para alcançar esta meta..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full p-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-teal-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Trimestre & Negócio */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Trimestre <span className="text-teal-600">*</span>
                  </label>
                  <select
                    value={formQuarter}
                    onChange={(e) => setFormQuarter(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-teal-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {availableQuarters.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Negócio
                  </label>
                  <select
                    value={formBizId}
                    onChange={(e) => setFormBizId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg text-xs sm:text-sm font-medium focus:outline-none focus:border-teal-600 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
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

              {/* Meta Numérica Opcional */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                  Meta Quantitativa (Opcional)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Atual</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0"
                      value={formCurrent}
                      onChange={(e) => setFormCurrent(e.target.value)}
                      className="w-full h-8.5 px-2.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Meta</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="10"
                      value={formTarget}
                      onChange={(e) => setFormTarget(e.target.value)}
                      className="w-full h-8.5 px-2.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Unidade</label>
                    <input
                      type="text"
                      placeholder="deals, €, ..."
                      value={formUnit}
                      onChange={(e) => setFormUnit(e.target.value)}
                      className="w-full h-8.5 px-2.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                </div>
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
                  className="h-10 px-5 rounded-lg text-xs font-black bg-teal-600 hover:bg-teal-700 text-white shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "A guardar..." : editingGoal ? "Atualizar Meta" : "Criar Objetivo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
