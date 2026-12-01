"use client";

import { useState, useEffect, useRef } from "react";
import { X, Globe, Link as LinkIcon, Building2, Check, AlertCircle, Trash2 } from "lucide-react";
import { Business, Website, WebsiteStatus, WebsiteCategory } from "@/lib/types";

interface WebsiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    url: string;
    status: WebsiteStatus;
    category?: WebsiteCategory;
    notes?: string | null;
    business_id?: string | null;
  }) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  businesses: Business[];
  initialWebsite?: Website | null;
  defaultBusinessId?: string;
}

const STATUS_OPTIONS: { value: WebsiteStatus; label: string; dotColor: string; description: string }[] = [
  { value: "ACTIVE", label: "A Rodar (Online)", dotColor: "bg-emerald-500", description: "Site em produção e acessível" },
  { value: "DEVELOPMENT", label: "Em Desenvolvimento", dotColor: "bg-amber-500", description: "Em construção ou staging" },
  { value: "MAINTENANCE", label: "Em Manutenção", dotColor: "bg-orange-500", description: "Temporariamente indisponível" },
  { value: "INACTIVE", label: "Pausado / Inativo", dotColor: "bg-slate-400", description: "Desativado ou arquivado" },
];

const CATEGORY_OPTIONS: { value: WebsiteCategory; label: string }[] = [
  { value: "WEBSITE", label: "Site Oficial / Institucional" },
  { value: "LANDING_PAGE", label: "Landing Page / Campanha" },
  { value: "PORTAL", label: "Portal / Web App / CRM" },
  { value: "ECOMMERCE", label: "Loja Online / Catálogo" },
  { value: "OTHER", label: "Outro / Ferramenta" },
];

export function WebsiteModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  businesses,
  initialWebsite,
  defaultBusinessId,
}: WebsiteModalProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [businessId, setBusinessId] = useState<string>("general");
  const [status, setStatus] = useState<WebsiteStatus>("ACTIVE");
  const [category, setCategory] = useState<WebsiteCategory>("WEBSITE");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const prevOpenRef = useRef(false);
  const prevWebsiteIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!isOpen) {
      prevOpenRef.current = false;
      return;
    }

    const isNewlyOpening = !prevOpenRef.current;
    const isWebsiteChanged = initialWebsite?.id !== prevWebsiteIdRef.current;

    // Apenas inicializa os campos quando abre de novo ou quando muda de website
    // NUNCA reseta enquanto o utilizador está a escrever!
    if (isNewlyOpening || isWebsiteChanged) {
      if (initialWebsite) {
        setName(initialWebsite.name || "");
        setUrl(initialWebsite.url || "");
        setBusinessId(initialWebsite.business_id || "general");
        setStatus((initialWebsite.status as WebsiteStatus) || "ACTIVE");
        setCategory((initialWebsite.category as WebsiteCategory) || "WEBSITE");
        setNotes(initialWebsite.notes || "");
      } else {
        setName("");
        setUrl("");
        setBusinessId(defaultBusinessId || (businesses.length > 0 ? businesses[0].id : "general"));
        setStatus("ACTIVE");
        setCategory("WEBSITE");
        setNotes("");
      }
      setError(null);
    }

    prevOpenRef.current = true;
    prevWebsiteIdRef.current = initialWebsite?.id;
  }, [isOpen, initialWebsite, defaultBusinessId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Indique o nome do site ou plataforma.");
      return;
    }
    if (!url.trim()) {
      setError("Indique o link ou URL do site.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        id: initialWebsite?.id,
        name: name.trim(),
        url: url.trim(),
        status,
        category,
        notes: notes.trim() || null,
        business_id: businessId === "general" ? null : businessId,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Erro ao guardar website.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!initialWebsite?.id || !onDelete) return;
    if (confirm(`Tem a certeza que deseja eliminar o website "${initialWebsite.name}"?`)) {
      try {
        setIsSubmitting(true);
        await onDelete(initialWebsite.id);
        onClose();
      } catch (err: any) {
        setError(err?.message || "Erro ao eliminar website.");
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const selectedBusiness = businesses.find((b) => b.id === businessId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-[#1f4e8c] dark:text-teal-400 flex items-center justify-center border border-teal-100 dark:border-teal-800/40 shadow-xs">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {initialWebsite ? "Editar Website / Plataforma" : "Adicionar Website"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Registo de link, estado de operação e negócio associado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4.5">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Nome */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Nome do Site / Plataforma <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Freitas Renovações — Portal de Clientes"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all placeholder:text-slate-400"
            />
          </div>

          {/* URL / Link */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Link / URL <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <LinkIcon className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Ex: https://app.grupofreitasrenovacoes.pt ou minhaloja.pt"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all placeholder:text-slate-400"
              />
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
              Pode colar o link direto com ou sem https://.
            </p>
          </div>

          {/* Negócio & Categoria */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Negócio Associado
              </label>
              <div className="relative">
                <select
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all cursor-pointer"
                >
                  <option value="general">Geral / Sem negócio atribuído</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                {selectedBusiness && (
                  <span
                    className="absolute right-8 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full pointer-events-none"
                    style={{ backgroundColor: selectedBusiness.color_code }}
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Tipo / Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as WebsiteCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Estado de Operação */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Estado de Operação
            </label>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((s) => {
                const isSelected = status === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatus(s.value)}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-teal-500 bg-teal-50/40 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200 shadow-2xs"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${s.dotColor} ${s.value === "ACTIVE" ? "animate-pulse" : ""}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight">{s.label}</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight mt-0.5">
                        {s.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notas / Observações */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Notas / Detalhes (Opcional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Hospedado na Vercel com domínio próprio. Domínio gerido no Cloudflare."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 transition-all placeholder:text-slate-400 resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            {initialWebsite?.id && onDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="px-3.5 py-2.5 rounded-xl text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black hover:bg-slate-800 dark:hover:bg-slate-100 transition-all shadow-sm active:scale-98 cursor-pointer flex items-center gap-1.5"
              >
                {isSubmitting ? (
                  <span>A guardar...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{initialWebsite ? "Guardar Alterações" : "Adicionar Website"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
