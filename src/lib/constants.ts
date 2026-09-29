import { Priority, TaskStatus } from "./types";

export const PRECONFIGURED_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Wholetailing",
    description: "Aquisição e revenda ágil de imóveis abaixo do mercado com liquidez rápida.",
    color_code: "#786b5e", // Elegant Greige
  },
  {
    id: "biz-construcao",
    name: "Construção (Empresa de Construção Geral)",
    description: "Empresa de construção civil, empreitadas, gestão de mão de obra e remodelações.",
    color_code: "#5a5045", // Deep Greige
  },
  {
    id: "biz-promocao",
    name: "Promoção Imobiliária (Construção de Raiz — Moradias e Prédios)",
    description: "Desenvolvimento de projetos imobiliários de raiz, loteamentos, licenciamentos e vendas.",
    color_code: "#8c7d6e", // Warm Greige
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#9c8d7f", // Soft Greige
  },
  {
    id: "biz-renovaveis",
    name: "Aquisição de Clientes (Energias Renováveis)",
    description: "Captação de leads, propostas comerciais e conversão para soluções solares e eficiência energética.",
    color_code: "#6b6053", // Smoked Greige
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
 * Cores de prioridade: Greige Elegante e Slate
 */
export const PRIORITY_STYLES: Record<
  Priority,
  { badge: string; dot: string; border: string; text: string; label: string; }
> = {
  URGENT: {
    badge: "bg-[#786b5e] text-white border border-[#5f5449] font-extrabold shadow-xs",
    dot: "bg-[#786b5e]",
    border: "border-l-[#786b5e]",
    text: "text-[#786b5e]",
    label: "Urgente",
  },
  HIGH: {
    badge: "bg-[#f5f3ef] text-[#786b5e] border border-[#ded7ce] font-bold",
    dot: "bg-[#786b5e]",
    border: "border-l-[#786b5e]",
    text: "text-[#786b5e]",
    label: "Alta",
  },
  MEDIUM: {
    badge: "bg-slate-100 text-slate-800 border border-slate-300 font-semibold",
    dot: "bg-slate-600",
    border: "border-l-slate-400",
    text: "text-slate-700",
    label: "Média",
  },
  LOW: {
    badge: "bg-[#f8fafc] text-slate-500 border border-slate-200 font-medium",
    dot: "bg-slate-400",
    border: "border-l-slate-300",
    text: "text-slate-500",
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
