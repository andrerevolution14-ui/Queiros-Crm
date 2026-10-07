"use client";

import { useState, useMemo } from "react";
import { useCRM } from "@/components/layout/crm-shell";
import { Website, Business } from "@/lib/types";
import { WebsiteCard, WebsiteRow } from "./website-card";
import { WebsiteModal } from "./website-modal";
import {
  Globe,
  Plus,
  Search,
  LayoutGrid,
  List,
  Layers,
  ArrowUpDown,
} from "lucide-react";

type SortOption = "MANUAL" | "NAME_ASC" | "NAME_DESC" | "STATUS" | "RECENT";

export function WebsitesView() {
  const {
    websites,
    businesses,
    saveWebsite,
    deleteWebsite,
    reorderWebsites,
  } = useCRM();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBizFilter, setSelectedBizFilter] = useState<string>("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"GRID" | "LIST" | "GROUPED">("GRID");
  const [sortBy, setSortBy] = useState<SortOption>("MANUAL");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [websiteToEdit, setWebsiteToEdit] = useState<Website | null>(null);
  const [modalDefaultBizId, setModalDefaultBizId] = useState<string | undefined>();

  // Drag and drop states
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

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

  // Sorted websites based on current sortBy
  const sortedWebsites = useMemo(() => {
    const list = [...filteredWebsites];
    if (sortBy === "NAME_ASC") {
      return list.sort((a, b) => a.name.localeCompare(b.name, "pt"));
    }
    if (sortBy === "NAME_DESC") {
      return list.sort((a, b) => b.name.localeCompare(a.name, "pt"));
    }
    if (sortBy === "STATUS") {
      const priority: Record<string, number> = {
        ACTIVE: 0,
        DEVELOPMENT: 1,
        MAINTENANCE: 2,
        INACTIVE: 3,
      };
      return list.sort((a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9));
    }
    if (sortBy === "RECENT") {
      return list.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    // "MANUAL" preserves the natural order from the websites list
    return list;
  }, [filteredWebsites, sortBy]);

  // Reorder logic (Drag & Drop + Move Step)
  const handleReorder = async (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const currentIds = websites.map((w) => w.id);
    const fromIndex = currentIds.indexOf(fromId);
    const toIndex = currentIds.indexOf(toId);
    if (fromIndex === -1 || toIndex === -1) return;

    const newIds = [...currentIds];
    const [moved] = newIds.splice(fromIndex, 1);
    newIds.splice(toIndex, 0, moved);

    // Switch to manual mode if not already
    if (sortBy !== "MANUAL") setSortBy("MANUAL");

    await reorderWebsites(newIds);
  };

  const handleMoveStep = async (
    id: string,
    direction: "UP" | "DOWN",
    contextList: Website[] = sortedWebsites
  ) => {
    const index = contextList.findIndex((w) => w.id === id);
    if (index === -1) return;
    const targetIndex = direction === "UP" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= contextList.length) return;

    const targetId = contextList[targetIndex].id;
    await handleReorder(id, targetId);
  };

  // Native HTML5 Drag Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dropTargetId !== id && draggedId !== id) {
      setDropTargetId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent, id: string) => {
    if (dropTargetId === id) {
      setDropTargetId(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedId;
    setDraggedId(null);
    setDropTargetId(null);
    if (sourceId && sourceId !== targetId) {
      await handleReorder(sourceId, targetId);
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropTargetId(null);
  };

  // Metrics
  const totalSites = websites.length;
  const activeSites = websites.filter((s) => s.status === "ACTIVE").length;
  const devSites = websites.filter((s) => s.status === "DEVELOPMENT").length;
  const businessesWithSites = new Set(websites.map((s) => s.business_id).filter(Boolean)).size;

  // Grouped by business
  const groupedData = useMemo(() => {
    const map = new Map<string, { business: Business | null; sites: Website[] }>();

    const targetBusinesses =
      selectedBizFilter === "ALL"
        ? businesses
        : businesses.filter((b) => b.id === selectedBizFilter);

    for (const biz of targetBusinesses) {
      map.set(biz.id, { business: biz, sites: [] });
    }

    if (selectedBizFilter === "ALL" || selectedBizFilter === "NONE") {
      map.set("NONE", { business: null, sites: [] });
    }

    for (const site of sortedWebsites) {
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
  }, [sortedWebsites, businesses, selectedBizFilter]);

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

  const isReorderActive = sortBy === "MANUAL";

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f8fafc] dark:bg-[#080c14] text-[#0f172a] dark:text-[#f8fafc] min-h-screen">
      {/* Header with compact title & metrics */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/80 px-4 sm:px-6 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-[1600px] mx-auto w-full">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60 flex items-center justify-center shadow-2xs shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  Websites & Portais
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {totalSites} {totalSites === 1 ? "site" : "sites"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5">
                Organize livremente por arrasto, clique ou critérios
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar in Header */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{activeSites} a rodar</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>{devSites} construção</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-slate-500 dark:text-slate-400 font-semibold">
                {businessesWithSites} negócios
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleOpenNewWebsite()}
              className="h-8.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-98 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Site</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="p-3 sm:p-5 lg:p-6 space-y-4 flex-1 max-w-[1600px] mx-auto w-full">
        {/* Compact Filters, Order & View Bar */}
        <div className="bg-white dark:bg-[#0f172a] rounded-xl p-2.5 border border-slate-200/80 dark:border-slate-800 shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar site, link ou negócio..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Business Filter */}
            <select
              value={selectedBizFilter}
              onChange={(e) => setSelectedBizFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option value="ALL">Todos os Negócios ({websites.length})</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
              <option value="NONE">Sem Negócio</option>
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500/30 cursor-pointer"
            >
              <option value="ALL">Todos os Estados</option>
              <option value="ACTIVE">A Rodar (Online)</option>
              <option value="DEVELOPMENT">Em Construção</option>
              <option value="MAINTENANCE">Em Manutenção</option>
              <option value="INACTIVE">Pausado</option>
            </select>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5">
              <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Critério de ordenação"
                className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer py-1 pr-1"
              >
                <option value="MANUAL">Ordem Personalizada (Arrastar)</option>
                <option value="NAME_ASC">Nome (A - Z)</option>
                <option value="NAME_DESC">Nome (Z - A)</option>
                <option value="STATUS">Estado (A rodar primeiro)</option>
                <option value="RECENT">Mais recentes</option>
              </select>
            </div>

            {/* View Mode Toggle: Grelha Compacta / Lista Tabela / Por Negócio */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/80 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode("GRID")}
                title="Grelha Compacta (4 colunas)"
                className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === "GRID"
                    ? "bg-white dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Grelha</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("LIST")}
                title="Lista Densa (1 linha por site)"
                className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === "LIST"
                    ? "bg-white dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lista</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("GROUPED")}
                title="Agrupar por Negócio"
                className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === "GROUPED"
                    ? "bg-white dark:bg-[#0f172a] text-slate-900 dark:text-white shadow-2xs"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Negócios</span>
              </button>
            </div>
          </div>
        </div>

        {/* Websites Content */}
        {sortedWebsites.length === 0 ? (
          <div className="bg-white dark:bg-[#0f172a] rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xs">
            <Globe className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Nenhum website encontrado
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-0.5 mb-4 font-medium">
              {searchTerm || selectedBizFilter !== "ALL" || selectedStatusFilter !== "ALL"
                ? "Ajuste os filtros ou o termo de pesquisa."
                : "Registe o seu primeiro website para aceder num clique."}
            </p>
            <button
              type="button"
              onClick={() => handleOpenNewWebsite()}
              className="inline-flex items-center gap-1.5 h-8.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Adicionar Primeiro Website</span>
            </button>
          </div>
        ) : viewMode === "GRID" ? (
          /* ═══ VIEW MODE: COMPACT 4-COLUMN TILES ═══ */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {sortedWebsites.map((site, idx) => {
              const biz = businesses.find((b) => b.id === site.business_id) || null;
              return (
                <WebsiteCard
                  key={site.id}
                  website={site}
                  business={biz}
                  draggable={isReorderActive}
                  onDragStart={(e) => handleDragStart(e, site.id)}
                  onDragEnd={handleDragEnd}
                  onDragOver={(e) => handleDragOver(e, site.id)}
                  onDragLeave={(e) => handleDragLeave(e, site.id)}
                  onDrop={(e) => handleDrop(e, site.id)}
                  isDragging={draggedId === site.id}
                  isDropTarget={dropTargetId === site.id}
                  onMoveUp={isReorderActive ? () => handleMoveStep(site.id, "UP") : undefined}
                  onMoveDown={isReorderActive ? () => handleMoveStep(site.id, "DOWN") : undefined}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < sortedWebsites.length - 1}
                  onEdit={handleEditWebsite}
                  onDelete={handleDeleteWebsite}
                />
              );
            })}
          </div>
        ) : viewMode === "LIST" ? (
          /* ═══ VIEW MODE: ULTRA-DENSE ROWS (TABLE STYLE) ═══ */
          <div className="space-y-1.5">
            {sortedWebsites.map((site, idx) => {
              const biz = businesses.find((b) => b.id === site.business_id) || null;
              return (
                <WebsiteRow
                  key={site.id}
                  website={site}
                  business={biz}
                  draggable={isReorderActive}
                  onDragStart={(e) => handleDragStart(e, site.id)}
                  onDragEnd={handleDragEnd}
                  onDragOver={(e) => handleDragOver(e, site.id)}
                  onDragLeave={(e) => handleDragLeave(e, site.id)}
                  onDrop={(e) => handleDrop(e, site.id)}
                  isDragging={draggedId === site.id}
                  isDropTarget={dropTargetId === site.id}
                  onMoveUp={isReorderActive ? () => handleMoveStep(site.id, "UP") : undefined}
                  onMoveDown={isReorderActive ? () => handleMoveStep(site.id, "DOWN") : undefined}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < sortedWebsites.length - 1}
                  onEdit={handleEditWebsite}
                  onDelete={handleDeleteWebsite}
                />
              );
            })}
          </div>
        ) : (
          /* ═══ VIEW MODE: GROUPED BY BUSINESS ═══ */
          <div className="space-y-4">
            {groupedData.map((group) => {
              if (group.sites.length === 0) return null;
              const biz = group.business;
              const bizColor = biz?.color_code || "#64748b";
              const bizName = biz?.name || "Geral / Sem Negócio Atribuído";

              return (
                <div
                  key={group.id}
                  className="bg-white dark:bg-[#0f172a] rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden"
                >
                  {/* Slim Business Header */}
                  <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: bizColor }}
                      />
                      <h3 className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {bizName}
                      </h3>
                      <span
                        className="text-[9.5px] font-bold px-1.5 py-0.2 rounded-full border"
                        style={{
                          backgroundColor: `${bizColor}12`,
                          color: bizColor,
                          borderColor: `${bizColor}25`,
                        }}
                      >
                        {group.sites.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenNewWebsite(biz?.id)}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                      <span>Novo</span>
                    </button>
                  </div>

                  {/* Compact Grid with drag & drop */}
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {group.sites.map((site, idx) => (
                      <WebsiteCard
                        key={site.id}
                        website={site}
                        business={biz}
                        hideBusinessTag={true}
                        draggable={isReorderActive}
                        onDragStart={(e) => handleDragStart(e, site.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => handleDragOver(e, site.id)}
                        onDragLeave={(e) => handleDragLeave(e, site.id)}
                        onDrop={(e) => handleDrop(e, site.id)}
                        isDragging={draggedId === site.id}
                        isDropTarget={dropTargetId === site.id}
                        onMoveUp={
                          isReorderActive
                            ? () => handleMoveStep(site.id, "UP", group.sites)
                            : undefined
                        }
                        onMoveDown={
                          isReorderActive
                            ? () => handleMoveStep(site.id, "DOWN", group.sites)
                            : undefined
                        }
                        canMoveUp={idx > 0}
                        canMoveDown={idx < group.sites.length - 1}
                        onEdit={handleEditWebsite}
                        onDelete={handleDeleteWebsite}
                      />
                    ))}
                  </div>
                </div>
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
