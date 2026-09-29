import { Priority, TaskStatus } from "./types";

export const PRECONFIGURED_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Wholetailing",
    description: "Aquisição e revenda ágil de imóveis abaixo do mercado com liquidez rápida.",
    color_code: "#0284c7", // Ocean Blue
  },
  {
    id: "biz-construcao",
    name: "Freitas Renovações",
    description: "Empresa de construção civil, empreitadas, gestão de mão de obra e remodelações.",
    color_code: "#2563eb", // Electric Sapphire Blue
  },
  {
    id: "biz-promocao",
    name: "Promoção Imobiliária — Moradias",
    description: "Desenvolvimento e construção de raiz de moradias unifamiliares, loteamentos e licenciamentos residenciais.",
    color_code: "#d97706", // Rich Amber
  },
  {
    id: "biz-predios",
    name: "Promoção Imobiliária — Prédios",
    description: "Desenvolvimento e construção de raiz de edifícios plurifamiliares e prédios habitacionais.",
    color_code: "#6366f1", // Royal Indigo
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#7c3aed", // Vibrant Violet
  },
  {
    id: "biz-renovaveis",
    name: "Aquisição de Clientes",
    description: "Captação de leads, propostas comerciais e conversão para soluções solares e eficiência energética.",
    color_code: "#059669", // Deep Emerald
  },
];

export const PRIORITY_WEIGHTS: Record<Priority, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  URGENT: "Urgente",
  HIGH: "Alta",
  MEDIUM: "Média",
  LOW: "Baixa",
};

/**
 * Cores de prioridade executivas e profissionais
 */
export const PRIORITY_STYLES: Record<
  Priority,
  { badge: string; dot: string; border: string; text: string; label: string; }
> = {
  URGENT: {
    badge: "bg-rose-600 text-white border border-rose-700 font-extrabold shadow-2xs",
    dot: "bg-rose-600",
    border: "border-l-rose-500",
    text: "text-rose-600",
    label: "Urgente",
  },
  HIGH: {
    badge: "bg-amber-500 text-white border border-amber-600 font-bold shadow-2xs",
    dot: "bg-amber-500",
    border: "border-l-amber-500",
    text: "text-amber-700",
    label: "Alta",
  },
  MEDIUM: {
    badge: "bg-teal-50 text-teal-800 border border-teal-200 font-bold",
    dot: "bg-teal-600",
    border: "border-l-teal-500",
    text: "text-teal-700",
    label: "Média",
  },
  LOW: {
    badge: "bg-slate-100 text-slate-700 border border-slate-300 font-semibold",
    dot: "bg-slate-500",
    border: "border-l-slate-400",
    text: "text-slate-600",
    label: "Baixa",
  },
};

/**
 * Apenas 2 estados: Não Feita vs Feita
 */
export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "Não Feita",
  IN_PROGRESS: "Não Feita",
  DONE: "Feita",
};

export const STATUS_STYLES: Record<
  TaskStatus,
  { badge: string; text: string; label: string }
> = {
  TODO: {
    badge: "bg-[#18181b] text-[#a1a1aa] border border-[#272732] font-medium",
    text: "text-[#a1a1aa]",
    label: "Não Feita",
  },
  IN_PROGRESS: {
    badge: "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/40 font-medium",
    text: "text-[#f59e0b]",
    label: "Em curso",
  },
  DONE: {
    badge: "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/60 font-bold shadow-[0_0_8px_rgba(245,158,11,0.25)]",
    text: "text-[#f59e0b]",
    label: "Feita",
  },
};

export const EVENT_TYPE_LABELS: Record<string, string> = {
  MEETING: "Reunião",
  SITE_VISIT: "Visita a Obra",
  DEADLINE: "Prazo / Escritura",
  CALL: "Chamada",
  OTHER: "Outro",
};

export const EVENT_TYPE_STYLES: Record<string, { label: string; badge: string; dot: string; border: string }> = {
  MEETING: {
    label: "Reunião",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    dot: "bg-blue-600",
    border: "border-l-blue-500",
  },
  SITE_VISIT: {
    label: "Visita a Obra",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-600",
    border: "border-l-amber-500",
  },
  DEADLINE: {
    label: "Prazo / Escritura",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-600",
    border: "border-l-rose-500",
  },
  CALL: {
    label: "Chamada",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    dot: "bg-purple-600",
    border: "border-l-purple-500",
  },
  OTHER: {
    label: "Outro",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-600",
    border: "border-l-emerald-500",
  },
};

