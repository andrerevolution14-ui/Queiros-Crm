import { Priority, TaskStatus } from "./types";

export const PRECONFIGURED_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Wholetailing",
    description: "Aquisição e revenda ágil de imóveis abaixo do mercado com liquidez rápida.",
    color_code: "#f59e0b", // Pure Vibrant Orange
  },
  {
    id: "biz-construcao",
    name: "Construção (Empresa de Construção Geral)",
    description: "Empresa de construção civil, empreitadas, gestão de mão de obra e remodelações.",
    color_code: "#ea580c", // Deep Rich Orange
  },
  {
    id: "biz-promocao",
    name: "Promoção Imobiliária (Construção de Raiz — Moradias e Prédios)",
    description: "Desenvolvimento de projetos imobiliários de raiz, loteamentos, licenciamentos e vendas.",
    color_code: "#f97316", // Bright Orange
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#fb923c", // Warm Light Orange
  },
  {
    id: "biz-renovaveis",
    name: "Aquisição de Clientes (Energias Renováveis)",
    description: "Captação de leads, propostas comerciais e conversão para soluções solares e eficiência energética.",
    color_code: "#c2410c", // Burnt Orange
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
 * Cores de prioridade estritamente Preto e Laranja
 */
export const PRIORITY_STYLES: Record<
  Priority,
  { badge: string; dot: string; border: string; text: string; label: string; }
> = {
  URGENT: {
    badge: "bg-[#ea580c] text-white border border-[#f97316] font-extrabold shadow-[0_0_10px_rgba(234,88,12,0.4)]",
    dot: "bg-[#ea580c]",
    border: "border-l-[#ea580c]",
    text: "text-[#f97316]",
    label: "Urgente",
  },
  HIGH: {
    badge: "bg-[#2a1705] text-[#f59e0b] border border-[#f59e0b]/50 font-bold",
    dot: "bg-[#f59e0b]",
    border: "border-l-[#f59e0b]",
    text: "text-[#f59e0b]",
    label: "Alta",
  },
  MEDIUM: {
    badge: "bg-[#18181b] text-[#fb923c] border border-[#272732] font-semibold",
    dot: "bg-[#fb923c]",
    border: "border-l-[#fb923c]",
    text: "text-[#fb923c]",
    label: "Média",
  },
  LOW: {
    badge: "bg-[#141419] text-[#a1a1aa] border border-[#272732] font-medium",
    dot: "bg-[#71717a]",
    border: "border-l-[#71717a]",
    text: "text-[#a1a1aa]",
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
