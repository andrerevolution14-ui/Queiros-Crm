export interface OpenProject {
  id: string;
  businessId: string;
  name: string;
  category: string; // "Oportunidade" | "Obra" | "Empreendimento" | "Deal" | "Campanha"
  status: string;
  location?: string;
  estimatedValue?: string;
  stageColor: string; // Tailwind class or hex
}

export const INITIAL_OPEN_PROJECTS: OpenProject[] = [];

export const BUSINESS_EXTERNAL_CRM_LINKS: Record<string, { label: string; url: string; badge: string }> = {
  "biz-wholetailing": {
    label: "Abrir CRM Mediação & JV",
    url: "https://crm-wholetaling.vercel.app/",
    badge: "CRM Especializado",
  },
  "biz-construcao": {
    label: "Portal Construção & Leads",
    url: "https://app.grupofreitasrenovacoes.pt/leads",
    badge: "Grupo Freitas Renovações",
  },
};
