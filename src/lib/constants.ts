import { Priority, TaskStatus } from "./types";

export const PRECONFIGURED_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Wholetailing",
    description: "Aquisição e revenda ágil de imóveis abaixo do mercado com liquidez rápida.",
    color_code: "#38bdf8", // Sky Blue
  },
  {
    id: "biz-construcao",
    name: "Construção (Empresa de Construção Geral)",
    description: "Empresa de construção civil, empreitadas, gestão de mão de obra e remodelações.",
    color_code: "#f59e0b", // Âmbar Quente
  },
  {
    id: "biz-promocao",
    name: "Promoção Imobiliária (Construção de Raiz — Moradias e Prédios)",
    description: "Desenvolvimento de projetos imobiliários de raiz, loteamentos, licenciamentos e vendas.",
    color_code: "#a37a53", // Bronze / Castanho Nobre
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#ec4899", // Rose
  },
  {
    id: "biz-renovaveis",
    name: "Aquisição de Clientes (Energias Renováveis)",
    description: "Captação de leads, propostas comerciais e conversão para soluções solares e eficiência energética.",
    color_code: "#10b981", // Esmeralda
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
 * Cores de prioridade de alto contraste sobre fundo escuro com detalhes a castanho
 */
export const PRIORITY_STYLES: Record<
  Priority,
  { badge: string; dot: string; border: string; text: string; label: string; }
> = {
  URGENT: {
    badge: "bg-rose-100 text-rose-800 border border-rose-300 font-bold",
    dot: "bg-rose-600",
    border: "border-l-rose-500",
    text: "text-rose-700",
    label: "Urgente",
  },
  HIGH: {
    badge: "bg-orange-100 text-orange-900 border border-orange-300 font-bold",
    dot: "bg-orange-500",
    border: "border-l-orange-500",
    text: "text-orange-800",
    label: "Alta",
  },
  MEDIUM: {
    badge: "bg-sky-100 text-sky-800 border border-sky-300 font-semibold",
    dot: "bg-sky-500",
    border: "border-l-sky-500",
    text: "text-sky-800",
    label: "Média",
  },
  LOW: {
    badge: "bg-emerald-50 text-emerald-800 border border-emerald-300 font-medium",
    dot: "bg-emerald-500",
    border: "border-l-emerald-500",
    text: "text-emerald-700",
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
    badge: "bg-[#f5f2eb] text-[#57534e] border border-[#ded8cd] font-medium",
    text: "text-[#78716c]",
    label: "Não Feita",
  },
  IN_PROGRESS: {
    badge: "bg-[#fef3c7] text-[#92400e] border border-[#fde68a] font-medium",
    text: "text-[#b45309]",
    label: "Em curso",
  },
  DONE: {
    badge: "bg-emerald-50 text-emerald-700 border border-emerald-300 font-bold",
    text: "text-emerald-700",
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
