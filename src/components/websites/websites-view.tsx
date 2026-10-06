"use client";

import { useState, useMemo } from "react";
import { useCRM } from "@/components/layout/crm-shell";
import { Website, Business, WebsiteStatus } from "@/lib/types";
import { WebsiteCard } from "./website-card";
import { WebsiteModal } from "./website-modal";
import {
  Globe,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Layers,
  ExternalLink,
  Building2,
  AlertCircle,
} from "lucide-react";

export function WebsitesView() {
  const {
    websites,
    businesses,
    saveWebsite,
    deleteWebsite,
    openNewTaskModal,
    openMobileMenu,
    onOpenCommandBar,
  } = useCRM();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBizFilter, setSelectedBizFilter] = useState<string>("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"GROUPED" | "GRID">("GROUPED");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [websiteToEdit, setWebsiteToEdit] = useState<Website | null>(null);
  const [modalDefaultBizId, setModalDefaultBizId] = useState<string | undefined>();

  // Filtered websites
  const filteredWebsites = useMemo(() => {
    return websites.filter((site) => {
      // Search term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesName = site.name.toLowerCase().includes(term);
        const matchesUrl = site.url.toLowerCase().includes(term);
        const biz = businesses.find((b) => b.id === site.business_id);
        const matchesBiz = biz?.name.toLowerCase().includes(term) ?? false;
        if (!matchesName && !matchesUrl && !matchesBiz) return false;
      }

      // Business filter
      if (selectedBizFilter !== "ALL") {
        if (selectedBizFilter === "NONE") {
          if (site.business_id) return false;
        } else if (site.business_id !== selectedBizFilter) {
          return false;
        }
      }

      // Status filter
      if (selectedStatusFilter !== "ALL") {
        if (site.status !== selectedStatusFilter) return false;
      }

      return true;
    });
  }, [websites, businesses, searchTerm, selectedBizFilter, selectedStatusFilter]);

  // Metrics
  const totalSites = websites.length;
  const activeSites = websites.filter((s) => s.status === "ACTIVE").length;
  const devSites = websites.filter((s) => s.status === "DEVELOPMENT").length;
  const businessesWithSites = new Set(websites.map((s) => s.business_id).filter(Boolean)).size;

  // Grouped by business
  const groupedData = useMemo(() => {
    const map = new Map<string, { business: Business | null; sites: Website[] }>();

    // Prepare entries for all businesses matching the filter
    const targetBusinesses = selectedBizFilter === "ALL"
      ? businesses
      : businesses.filter((b) => b.id === selectedBizFilter);

    for (const biz of targetBusinesses) {
      map.set(biz.id, { business: biz, sites: [] });
    }

    // Also an entry for general/no-business
    if (selectedBizFilter === "ALL" || selectedBizFilter === "NONE") {
      map.set("NONE", { business: null, sites: [] });
    }

    // Assign filtered sites
    for (const site of filteredWebsites) {
      const key = site.business_id || "NONE";
      if (!map.has(key)) {
        const biz = businesses.find((b) => b.id === key) || null;
        map.set(key, { business: biz, sites: [] });
      }
      map.get(key)!.sites.push(site);
    }

    return Array.from(map.entries()).map(([id, group]) => ({
      id,
      business: group.business,
      sites: group.sites,
    }));
  }, [filteredWebsites, businesses, selectedBizFilter]);

  const handleOpenNewWebsite = (bizId?: string) => {
    setWebsiteToEdit(null);
    setModalDefaultBizId(bizId);
    setIsModalOpen(true);
  };

  const handleEditWebsite = (website: Website) => {
    setWebsiteToEdit(website);
    setIsModalOpen(true);
  };

  const handleDeleteWebsite = async (id: string) => {
    await deleteWebsite(id);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0f172a]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-[1600px] mx-auto w-full">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60 flex items-center justify-center shadow-xs">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Websites & Portais
                </h1>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  {totalSites} {totalSites === 1 ? "site" : "sites"}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                Visão geral e links diretos para os sites em operação de cada negócio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOpenNewWebsite()}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-98 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Adicionar Website</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] mx-auto w-full">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Total de Websites
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {totalSites}
              </span>
              <span className="text-xs font-semibold text-slate-500">plataformas</span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              A Rodar (Online)
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {activeSites}
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                ativos
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Em Construção
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                {devSites}
              </span>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800">
                staging / dev
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              Negócios com Web
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400">
                {businessesWithSites}
              </span>
              <span className="text-xs font-semibold text-slate-500">de {businesses.length}</span>
            </div>
          </div>
        </div>

        {/* Filters and View Controls Bar */}
        <div className="bg-white dark:bg-[#0f172a] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por nome, link ou negócio..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Business Filter */}
            <select
              value={selectedBizFilter}
              onChange={(e) => setSelectedBizFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option value="ALL">Todos os Negócios</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
              <option value="NONE">Sem Negócio Atribuído</option>
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option value="ALL">Todos os Estados</option>
              <option value="ACTIVE">A Rodar (Online)</option>
              <option value="DEVELOPMENT">Em Construção</option>
              <option value="MAINTENANCE">Em Manutenção</option>
              <option value="INACTIVE">Inativo / Pausado</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode("GROUPED")}
                title="Agrupar por Negócio"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === "GROUPED"
                    ? "bg-white dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Por Negócio</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("GRID")}
                title="Ver Todos em Cartões"
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === "GRID"
                    ? "bg-white dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Todos</span>
              </button>
            </div>
          </div>
        </div>

        {/* Websites List Content */}
        {filteredWebsites.length === 0 ? (
          <div className="bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto mb-4 border border-teal-100 dark:border-teal-800/40 shadow-xs">
              <Globe className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Nenhum website encontrado
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 mb-6 font-medium">
              {searchTerm || selectedBizFilter !== "ALL" || selectedStatusFilter !== "ALL"
                ? "Tente ajustar os filtros ou a pesquisa para encontrar o site pretendido."
                : "Registe o seu primeiro site, landing page ou portal associado a um negócio para aceder rapidamente num clique."}
            </p>
            <button
              type="button"
              onClick={() => handleOpenNewWebsite()}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Primeiro Website</span>
            </button>
          </div>
        ) : viewMode === "GROUPED" ? (
          /* ═══ VIEW MODE: GROUPED BY BUSINESS ═══ */
          <div className="space-y-6">
            {groupedData.map((group) => {
              if (group.sites.length === 0) return null;
              const biz = group.business;
              const bizColor = biz?.color_code || "#64748b";
              const bizName = biz?.name || "Geral / Sem Negócio Atribuído";

              return (
                <div
                  key={group.id}
                  className="bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800/90 shadow-xs overflow-hidden"
                >
                  {/* Business Header Bar */}
                  <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/60 dark:bg-slate-900/40">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 shadow-2xs ring-2 ring-slate-100 dark:ring-slate-800"
                        style={{ backgroundColor: bizColor }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                            {bizName}
                          </h3>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full border shadow-2xs"
                            style={{
                              backgroundColor: `${bizColor}15`,
                              color: bizColor,
                              borderColor: `${bizColor}35`,
                            }}
                          >
                            {group.sites.length} {group.sites.length === 1 ? "site" : "sites"}
                          </span>
                        </div>
                        {biz?.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-2xl mt-0.5">
                            {biz.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenNewWebsite(biz?.id)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>Novo Site</span>
                    </button>
                  </div>

                  {/* Business Sites Grid */}
                  <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.sites.map((site) => (
                      <WebsiteCard
                        key={site.id}
                        website={site}
                        business={biz}
                        hideBusinessTag={true}
                        onEdit={handleEditWebsite}
                        onDelete={handleDeleteWebsite}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ═══ VIEW MODE: FLAT GRID ═══ */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredWebsites.map((site) => {
              const biz = businesses.find((b) => b.id === site.business_id) || null;
              return (
                <WebsiteCard
                  key={site.id}
                  website={site}
                  business={biz}
                  onEdit={handleEditWebsite}
                  onDelete={handleDeleteWebsite}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Website Modal */}
      <WebsiteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={saveWebsite}
        onDelete={handleDeleteWebsite}
        businesses={businesses}
        initialWebsite={websiteToEdit}
        defaultBusinessId={modalDefaultBizId}
      />
    </div>
  );
}
