"use client";

import { useState } from "react";
import { ExternalLink, Copy, Check, Globe, Edit2, Trash2, ShieldCheck, Activity, Layers } from "lucide-react";
import { Website, Business, WebsiteStatus } from "@/lib/types";

interface WebsiteCardProps {
  website: Website;
  business?: Business | null;
  onEdit: (website: Website) => void;
  onDelete: (id: string) => void;
  hideBusinessTag?: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; badgeClass: string; dotClass: string; ping: boolean }> = {
  ACTIVE: {
    label: "A Rodar (Online)",
    badgeClass: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dotClass: "bg-emerald-500",
    ping: true,
  },
  DEVELOPMENT: {
    label: "Em Construção",
    badgeClass: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
    dotClass: "bg-amber-500",
    ping: false,
  },
  MAINTENANCE: {
    label: "Manutenção",
    badgeClass: "bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/60",
    dotClass: "bg-orange-500",
    ping: false,
  },
  INACTIVE: {
    label: "Inativo / Pausado",
    badgeClass: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    dotClass: "bg-slate-400",
    ping: false,
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  WEBSITE: "Site Oficial",
  LANDING_PAGE: "Landing Page",
  PORTAL: "Portal / Web App",
  ECOMMERCE: "Loja Online",
  OTHER: "Outro",
};

export function WebsiteCard({
  website,
  business,
  onEdit,
  onDelete,
  hideBusinessTag = false,
}: WebsiteCardProps) {
  const [copied, setCopied] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const status = STATUS_CONFIG[website.status] || STATUS_CONFIG.ACTIVE;
  const categoryLabel = CATEGORY_LABELS[website.category || "WEBSITE"] || "Site";

  // Clean URL for display
  let displayUrl = website.url;
  let hostname = "";
  try {
    const parsed = new URL(website.url.startsWith("http") ? website.url : `https://${website.url}`);
    hostname = parsed.hostname;
    displayUrl = parsed.hostname + (parsed.pathname !== "/" ? parsed.pathname : "");
  } catch {
    displayUrl = website.url.replace(/^https?:\/\//i, "");
    hostname = displayUrl.split("/")[0];
  }

  const fullUrl = website.url.startsWith("http") ? website.url : `https://${website.url}`;
  const faviconUrl = hostname ? `https://www.google.com/s2/favicons?domain=${hostname}&sz=64` : "";

  const handleCopyLink = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const bizColor = business?.color_code || "#0d9488";

  return (
    <div className="group bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200 dark:border-slate-800/80 p-5 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200 flex flex-col justify-between relative overflow-hidden">
      {/* Top business color indicator strip */}
      {business && (
        <div
          className="h-1 w-full absolute top-0 left-0"
          style={{ backgroundColor: bizColor }}
        />
      )}

      {/* Header section */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Favicon / Globe Avatar */}
            <div className="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs group-hover:scale-105 transition-transform">
              {!faviconFailed && faviconUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={faviconUrl}
                  alt={website.name}
                  className="w-6 h-6 object-contain"
                  onError={() => setFaviconFailed(true)}
                  loading="lazy"
                />
              ) : (
                <Globe className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate" title={website.name}>
                  {website.name}
                </h4>
              </div>

              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/60">
                  {categoryLabel}
                </span>

                {!hideBusinessTag && business && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1"
                    style={{
                      backgroundColor: `${bizColor}12`,
                      color: bizColor,
                      borderColor: `${bizColor}30`,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: bizColor }} />
                    <span className="truncate max-w-[120px]">{business.name}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <div className={`px-2.5 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1.5 shrink-0 shadow-2xs ${status.badgeClass}`}>
            <span className="relative flex h-2 w-2">
              {status.ping && (
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status.dotClass}`} />
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${status.dotClass}`} />
            </span>
            <span>{status.label}</span>
          </div>
        </div>

        {/* URL Link Box */}
        <div className="mt-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-xl p-2.5 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-slate-600 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400 truncate flex items-center gap-1.5 transition-colors group-hover:underline"
            title={`Abrir ${fullUrl}`}
          >
            <span className="truncate">{displayUrl}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-60" />
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            title="Copiar Link"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-all shrink-0 cursor-pointer shadow-2xs"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Notes if present */}
        {website.notes && (
          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed font-normal">
            {website.notes}
          </p>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-2xs active:scale-98 cursor-pointer"
        >
          <span>Abrir Site</span>
          <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
        </a>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(website)}
            title="Editar Website"
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(website.id)}
            title="Eliminar Website"
            className="h-9 w-9 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
