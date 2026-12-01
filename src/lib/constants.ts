import { Priority, TaskStatus } from "./types";

export const PRECONFIGURED_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Mediação",
    description: "Mediação imobiliária estratégica, parcerias e transações.",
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
    name: "Promoção | Moradias",
    description: "Desenvolvimento e construção de raiz de moradias unifamiliares, loteamentos e licenciamentos residenciais.",
    color_code: "#d97706", // Rich Amber
  },
  {
    id: "biz-predios",
    name: "Promoção | Prédios",
    description: "Desenvolvimento e construção de raiz de edifícios plurifamiliares e prédios habitacionais.",
    color_code: "#6366f1", // Royal Indigo
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#7c3aed", // Vibrant Violet
  },
];

/**
 * Negócios retirados do CRM. Os registos continuam guardados na base de dados
 * (nada é apagado) — apenas deixam de aparecer na interface.
 */
export const HIDDEN_BUSINESS_IDS = ["biz-renovaveis"];

/**
 * Cores institucionais usadas no ecrã (a cor guardada na base de dados não é alterada).
 */
export const BUSINESS_DISPLAY_COLORS: Record<string, string> = {
  "biz-wholetailing": "#1f4e8c", // Navy
  "biz-construcao": "#9a6b2f", // Bronze
  "biz-promocao": "#3d6b55", // Verde floresta
  "biz-predios": "#4a5a86", // Ardósia
  "biz-fixflip": "#7a3340", // Bordeaux
};

export function displayColor(bizId?: string | null, fallback?: string | null): string {
  return (bizId && BUSINESS_DISPLAY_COLORS[bizId]) || fallback || "#475569";
}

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
    badge: "bg-rose-600 text-white border border-rose-700 font-extrabold shadow-2xs dark:bg-rose-600 dark:text-white dark:border-rose-500",
    dot: "bg-rose-600",
    border: "border-l-rose-500",
    text: "text-rose-600 dark:text-rose-400 font-bold",
    label: "Urgente",
  },
  HIGH: {
    badge: "bg-amber-500 text-white border border-amber-600 font-bold shadow-2xs dark:bg-amber-600 dark:text-white dark:border-amber-500",
    dot: "bg-amber-500",
    border: "border-l-amber-500",
    text: "text-amber-700 dark:text-amber-400 font-bold",
    label: "Alta",
  },
  MEDIUM: {
    badge: "bg-teal-50 text-teal-800 border border-teal-300 font-bold dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-700/80",
    dot: "bg-teal-600",
    border: "border-l-teal-500",
    text: "text-teal-700 dark:text-teal-300 font-semibold",
    label: "Média",
  },
  LOW: {
    badge: "bg-slate-100 text-slate-800 border border-slate-300 font-semibold dark:bg-slate-800/90 dark:text-slate-200 dark:border-slate-700",
    dot: "bg-slate-500",
    border: "border-l-slate-400",
    text: "text-slate-700 dark:text-slate-300",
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
    badge: "bg-slate-100 text-slate-800 border border-slate-300 dark:bg-slate-800/90 dark:text-slate-200 dark:border-slate-700 font-semibold",
    text: "text-slate-700 dark:text-slate-200",
    label: "Não Feita",
  },
  IN_PROGRESS: {
    badge: "bg-amber-50 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700/80 font-bold shadow-xs",
    text: "text-amber-700 dark:text-amber-400 font-bold",
    label: "Em curso",
  },
  DONE: {
    badge: "bg-emerald-50 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700/80 font-bold shadow-xs",
    text: "text-emerald-700 dark:text-emerald-400 font-bold",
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

export const RECURRENCE_LABELS: Record<string, string> = {
  NONE: "Não repete",
  WEEKLY: "Todas as semanas",
  BIWEEKLY: "A cada 2 semanas",
  MONTHLY: "Todos os meses",
  DAILY: "Todos os dias",
};

export const EVENT_TYPE_STYLES: Record<string, { label: string; badge: string; dot: string; border: string }> = {
  MEETING: {
    label: "Reunião",
    badge: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-800 font-bold",
    dot: "bg-blue-600",
    border: "border-l-blue-500",
  },
  SITE_VISIT: {
    label: "Visita a Obra",
    badge: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800 font-bold",
    dot: "bg-amber-600",
    border: "border-l-amber-500",
  },
  DEADLINE: {
    label: "Prazo / Escritura",
    badge: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800 font-bold",
    dot: "bg-rose-600",
    border: "border-l-rose-500",
  },
  CALL: {
    label: "Chamada",
    badge: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800 font-bold",
    dot: "bg-purple-600",
    border: "border-l-purple-500",
  },
  OTHER: {
    label: "Outro",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800 font-bold",
    dot: "bg-emerald-600",
    border: "border-l-emerald-500",
  },
};

export const DEAL_TYPE_LABELS: Record<string, string> = {
  SALE: "Venda Imobiliária",
  COMMISSION: "Comissão / Intermediação",
  REVENUE: "Margem de Obra / Serviço",
  CONSULTING: "Consultoria & Estratégia",
  OTHER: "Outro Rendimento",
};

export const DEAL_STATUS_LABELS: Record<string, string> = {
  COMPLETED: "Recebido / Concluído",
  PENDING: "Pendente / Em Fecho",
};

export const DEFAULT_QUARTERS = [
  "Q4 2026",
  "Q1 2027",
  "Q2 2027",
  "Q3 2027",
  "Q4 2027",
  "Q1 2028",
  "Q2 2028",
  "Q3 2028",
  "Q4 2028",
];

