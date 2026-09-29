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

export const INITIAL_OPEN_PROJECTS: OpenProject[] = [
  // 1. Wholetailing (Deals & Oportunidades de Compra/Venda Rápida)
  {
    id: "proj-wt-1",
    businessId: "biz-wholetailing",
    name: "Apartamento T2 Parede",
    category: "Deal Wholetailing",
    status: "CPCV Iminente",
    location: "Parede, Cascais",
    estimatedValue: "Margem: +32.000 €",
    stageColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  {
    id: "proj-wt-2",
    businessId: "biz-wholetailing",
    name: "Moradia Carcavelos",
    category: "Oportunidade",
    status: "Due Diligence & Análise",
    location: "Carcavelos",
    estimatedValue: "Margem: +55.000 €",
    stageColor: "bg-sky-100 text-sky-800 border-sky-300",
  },
  {
    id: "proj-wt-3",
    businessId: "biz-wholetailing",
    name: "Terreno com Ruína Sesimbra",
    category: "Oportunidade",
    status: "Proposta Enviada",
    location: "Sesimbra",
    estimatedValue: "Margem: +28.000 €",
    stageColor: "bg-amber-100 text-amber-900 border-amber-300",
  },

  // 2. Construção (Empresa de Construção Geral / Grupo Freitas Renovações)
  {
    id: "proj-cn-1",
    businessId: "biz-construcao",
    name: "Obra Chiado (Reabilitação Integral)",
    category: "Obra em Curso",
    status: "Instalações Técnicas & MEP",
    location: "Lisboa (Chiado)",
    estimatedValue: "Orçamento: 185.000 €",
    stageColor: "bg-amber-100 text-amber-900 border-amber-300",
  },
  {
    id: "proj-cn-2",
    businessId: "biz-construcao",
    name: "Obra Cascais (Moradia LGS)",
    category: "Obra em Curso",
    status: "Montagem Estrutura LGS",
    location: "Cascais",
    estimatedValue: "Orçamento: 310.000 €",
    stageColor: "bg-sky-100 text-sky-800 border-sky-300",
  },
  {
    id: "proj-cn-3",
    businessId: "biz-construcao",
    name: "Obra Avenidas Novas (Remodelação T4)",
    category: "Obra em Curso",
    status: "Fase de Acabamentos",
    location: "Lisboa",
    estimatedValue: "Orçamento: 95.000 €",
    stageColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },

  // 3. Promoção Imobiliária (Construção de Raiz)
  {
    id: "proj-pr-1",
    businessId: "biz-promocao",
    name: "Loteamento Belas (6 Moradias LGS)",
    category: "Empreendimento",
    status: "Licenciamento & PIP Camarário",
    location: "Belas Clube de Campo",
    estimatedValue: "GDV: 3.200.000 €",
    stageColor: "bg-purple-100 text-purple-800 border-purple-300",
  },
  {
    id: "proj-pr-2",
    businessId: "biz-promocao",
    name: "Edifício Residencial Oeiras (8 Frações)",
    category: "Empreendimento",
    status: "Projetos de Especialidades",
    location: "Oeiras Centro",
    estimatedValue: "GDV: 2.450.000 €",
    stageColor: "bg-sky-100 text-sky-800 border-sky-300",
  },
  {
    id: "proj-pr-3",
    businessId: "biz-promocao",
    name: "Herdade da Comporta Lote 4",
    category: "Oportunidade",
    status: "Estudo de Viabilidade Económica",
    location: "Comporta",
    estimatedValue: "GDV: 1.800.000 €",
    stageColor: "bg-amber-100 text-amber-900 border-amber-300",
  },

  // 4. Fix and Flip
  {
    id: "proj-ff-1",
    businessId: "biz-fixflip",
    name: "T3 Marquês de Pombal",
    category: "Flip Ativo",
    status: "Em Obra Acelerada (Dia 22/45)",
    location: "Lisboa (Marquês)",
    estimatedValue: "ROI Alvo: +28%",
    stageColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  {
    id: "proj-ff-2",
    businessId: "biz-fixflip",
    name: "Prédio Graça (3 Frações)",
    category: "Oportunidade Flip",
    status: "Escritura Marcada / Estudo de Reabilitação",
    location: "Graça, Lisboa",
    estimatedValue: "ROI Alvo: +35%",
    stageColor: "bg-amber-100 text-amber-900 border-amber-300",
  },
  {
    id: "proj-ff-3",
    businessId: "biz-fixflip",
    name: "Moradia Sintra (Reabilitação Rápida)",
    category: "Flip Ativo",
    status: "Home Staging & Pré-Lançamento",
    location: "Sintra",
    estimatedValue: "ROI Alvo: +22%",
    stageColor: "bg-sky-100 text-sky-800 border-sky-300",
  },

  // 5. Energias Renováveis
  {
    id: "proj-ren-1",
    businessId: "biz-renovaveis",
    name: "Campanha Solar PMEs Lisboa",
    category: "Campanha Comercial",
    status: "18 Propostas Ativas em Follow-up",
    location: "Grande Lisboa",
    estimatedValue: "Pipeline: 140.000 €",
    stageColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  {
    id: "proj-ren-2",
    businessId: "biz-renovaveis",
    name: "Instalação Industrial Alverca 75kW",
    category: "Projeto Fechado",
    status: "Montagem dos Módulos Fotovoltaicos",
    location: "Alverca",
    estimatedValue: "Valor: 62.000 €",
    stageColor: "bg-sky-100 text-sky-800 border-sky-300",
  },
];

export const BUSINESS_EXTERNAL_CRM_LINKS: Record<string, { label: string; url: string; badge: string }> = {
  "biz-wholetailing": {
    label: "Abrir CRM Wholetailing",
    url: "https://crm-wholetaling.vercel.app/",
    badge: "CRM Especializado",
  },
  "biz-construcao": {
    label: "Portal Construção & Leads",
    url: "https://app.grupofreitasrenovacoes.pt/leads",
    badge: "Grupo Freitas Renovações",
  },
};
