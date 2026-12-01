"use client";

import { useState } from "react";
import {
  ExternalLink,
  Copy,
  Check,
  Globe,
  Edit2,
  Trash2,
  GripVertical,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Website, Business } from "@/lib/types";

export interface WebsiteCardProps {
  website: Website;
  business?: Business | null;
  onEdit: (website: Website) => void;
  onDelete: (id: string) => void;
  hideBusinessTag?: boolean;
  // Drag and drop & reorder props
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  isDropTarget?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}

const STATUS_CONFIG: Record<string, { label: string; badgeClass: string; dotClass: string; ping: boolean }> = {
  ACTIVE: {
    label: "A Rodar",
    badgeClass: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    dotClass: "bg-emerald-500",
    ping: true,
  },
  DEVELOPMENT: {
    label: "Construção",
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
    label: "Pausado",
    badgeClass: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
    dotClass: "bg-slate-400",
    ping: false,
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  WEBSITE: "Site",
  LANDING_PAGE: "Landing",
  PORTAL: "Portal / CRM",
  ECOMMERCE: "Loja",
  OTHER: "Outro",
};

export function WebsiteCard({
  website,
  business,
  onEdit,
  onDelete,
  hideBusinessTag = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}: WebsiteCardProps) {
  const [copied, setCopied] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const status = STATUS_CONFIG[website.status] || STATUS_CONFIG.ACTIVE;
  const categoryLabel = CATEGORY_LABELS[website.category || "WEBSITE"] || "Site";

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
    setTimeout(() => setCopied(false), 1500);
  };

  const bizColor = business?.color_code || "#0a84ff";

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`group relative bg-white dark:bg-[#0f172a] rounded-xl border p-3 shadow-2xs transition-all duration-150 flex flex-col justify-between overflow-hidden ${
        isDragging
          ? "opacity-35 scale-[0.98] border-dashed border-teal-500 dark:border-teal-400"
          : isDropTarget
          ? "border-teal-500 dark:border-teal-400 ring-2 ring-teal-500/30 scale-[1.01]"
          : "border-slate-200/90 dark:border-slate-800/80 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700"
      }`}
    >
      {/* Subtle top business color accent line */}
      {business && (
        <div
          className="h-1 w-full absolute top-0 left-0"
          style={{ backgroundColor: bizColor }}
        />
      )}

      {/* Main card row */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {/* Drag Handle when draggable */}
            {draggable && (
              <div
                title="Arrastar para reordenar"
                className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-0.5 -ml-1 rounded"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </div>
            )}

            {/* Compact Favicon with Live Status Indicator */}
            <div className="relative w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              {!faviconFailed && faviconUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={faviconUrl}
                  alt={website.name}
                  className="w-4.5 h-4.5 object-contain"
                  onError={() => setFaviconFailed(true)}
                  loading="lazy"
                />
              ) : (
                <Globe className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              )}
              {/* Online pulse indicator dot directly on favicon corner */}
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                {status.ping && (
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${status.dotClass}`} />
                )}
                <span className={`relative inline-flex rounded-full h-2 w-2 border border-white dark:border-slate-900 ${status.dotClass}`} />
              </span>
            </div>

            {/* Title & Category */}
            <div className="min-w-0">
              <h4 className="text-xs font-black text-slate-900 dark:text-white truncate leading-tight" title={website.name}>
                {website.name}
              </h4>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {categoryLabel}
                </span>

                {!hideBusinessTag && business && (
                  <span
                    className="text-[9.5px] font-bold px-1.5 py-0.2 rounded border flex items-center gap-1 shrink-0"
                    style={{
                      backgroundColor: `${bizColor}12`,
                      color: bizColor,
                      borderColor: `${bizColor}25`,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: bizColor }} />
                    <span className="truncate max-w-[85px]">{business.name.split(" ")[0]}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Status Badge */}
          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${status.badgeClass}`}>
            {status.label}
          </span>
        </div>

        {/* Clickable URL */}
        <div className="mt-2.5 flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-900/60 rounded-lg px-2 py-1 border border-slate-200/60 dark:border-slate-800">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-semibold text-slate-600 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-300 truncate flex items-center gap-1 transition-colors hover:underline"
            title={`Abrir ${fullUrl}`}
          >
            <span className="truncate">{displayUrl}</span>
            <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            title="Copiar link"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {/* Quick compact action footer */}
      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 h-7 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-black flex items-center justify-center gap-1 transition-all shadow-2xs active:scale-98 cursor-pointer"
        >
          <span>Abrir</span>
          <ExternalLink className="w-3 h-3 stroke-[2.5]" />
        </a>

        {/* Reorder Up/Down arrows if available */}
        {(onMoveUp || onMoveDown) && (
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 overflow-hidden shrink-0">
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                title="Mover para trás"
                className="h-7 w-6.5 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                title="Mover para a frente"
                className="h-7 w-6.5 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200/60 dark:hover:bg-slate-700 border-l border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(website)}
            title="Editar Website"
            className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Edit2 className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(website.id)}
            title="Eliminar Website"
            className="h-7 w-7 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-500 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Ultra-Compact Single-Row Table Layout ────────────────────────
export function WebsiteRow({
  website,
  business,
  onEdit,
  onDelete,
  hideBusinessTag = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
}: WebsiteCardProps) {
  const [copied, setCopied] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);

  const status = STATUS_CONFIG[website.status] || STATUS_CONFIG.ACTIVE;
  const categoryLabel = CATEGORY_LABELS[website.category || "WEBSITE"] || "Site";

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
    setTimeout(() => setCopied(false), 1500);
  };

  const bizColor = business?.color_code || "#0a84ff";

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`group bg-white dark:bg-[#0f172a] hover:bg-slate-50/80 dark:hover:bg-slate-900/60 border rounded-xl px-3 py-2 flex items-center justify-between gap-3 transition-colors shadow-2xs ${
        isDragging
          ? "opacity-35 scale-[0.99] border-dashed border-teal-500 dark:border-teal-400"
          : isDropTarget
          ? "border-teal-500 dark:border-teal-400 ring-2 ring-teal-500/30"
          : "border-slate-200/80 dark:border-slate-800"
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {/* Drag handle */}
        {draggable && (
          <div
            title="Arrastar para reordenar"
            className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-0.5 rounded shrink-0"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        )}

        {/* Favicon + dot */}
        <div className="relative w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
          {!faviconFailed && faviconUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={faviconUrl}
              alt={website.name}
              className="w-4 h-4 object-contain"
              onError={() => setFaviconFailed(true)}
              loading="lazy"
            />
          ) : (
            <Globe className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          )}
          <span className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border border-white dark:border-slate-900 ${status.dotClass}`} />
        </div>

        {/* Name and category */}
        <div className="min-w-0 flex-1 sm:max-w-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-black text-slate-900 dark:text-white truncate">
              {website.name}
            </span>
            <span className="text-[9.5px] font-semibold text-slate-400 hidden sm:inline">
              ({categoryLabel})
            </span>
          </div>
        </div>

        {/* URL link */}
        <div className="hidden md:flex items-center gap-1.5 min-w-0 flex-1">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-300 truncate hover:underline"
            title={fullUrl}
          >
            {displayUrl}
          </a>
          <button
            type="button"
            onClick={handleCopyLink}
            title="Copiar link"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500 stroke-[3]" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>

        {/* Business Tag */}
        {!hideBusinessTag && business && (
          <span
            className="hidden lg:flex text-[10px] font-bold px-2 py-0.5 rounded-md border items-center gap-1 shrink-0"
            style={{
              backgroundColor: `${bizColor}12`,
              color: bizColor,
              borderColor: `${bizColor}30`,
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: bizColor }} />
            <span className="truncate max-w-[110px]">{business.name}</span>
          </span>
        )}

        {/* Status Tag */}
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 hidden sm:inline-flex ${status.badgeClass}`}>
          {status.label}
        </span>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Reorder Up/Down arrows */}
        {(onMoveUp || onMoveDown) && (
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 overflow-hidden shrink-0">
            {onMoveUp && (
              <button
                type="button"
                disabled={!canMoveUp}
                onClick={onMoveUp}
                title="Mover para cima"
                className="h-7 w-6.5 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            )}
            {onMoveDown && (
              <button
                type="button"
                disabled={!canMoveDown}
                onClick={onMoveDown}
                title="Mover para baixo"
                className="h-7 w-6.5 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-25 disabled:cursor-not-allowed hover:bg-slate-200/60 dark:hover:bg-slate-700 border-l border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-7 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-black flex items-center gap-1 transition-all shadow-2xs active:scale-98 cursor-pointer"
        >
          <span>Abrir</span>
          <ExternalLink className="w-3 h-3 stroke-[2.5]" />
        </a>

        <button
          type="button"
          onClick={() => onEdit(website)}
          title="Editar Website"
          className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Edit2 className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(website.id)}
          title="Eliminar Website"
          className="h-7 w-7 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-500 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
