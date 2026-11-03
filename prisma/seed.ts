import { PrismaClient, Priority, TaskStatus } from "@prisma/client";

const prisma = new PrismaClient();

export const INITIAL_BUSINESSES = [
  {
    id: "biz-wholetailing",
    name: "Mediação (Mediação com Joint Venture)",
    description: "Mediação imobiliária estratégica, parcerias e transações em regime de Joint Venture.",
    color_code: "#0ea5e9", // Sky Blue
  },
  {
    id: "biz-construcao",
    name: "Freitas Renovações",
    description: "Empresa de construção civil, empreitadas, gestão de mão de obra e remodelações.",
    color_code: "#f59e0b", // Amber / Warm Orange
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
    color_code: "#6366f1", // Indigo
  },
  {
    id: "biz-fixflip",
    name: "Fix and Flip",
    description: "Compra de imóveis degradados, reabilitação acelerada com foco em margem máxima de revenda.",
    color_code: "#ec4899", // Rose / Pink
  },
  {
    id: "biz-renovaveis",
    name: "Aquisição de Clientes",
    description: "Captação de leads, propostas comerciais e conversão para soluções solares e eficiência energética.",
    color_code: "#10b981", // Emerald Green
  },
];

async function main() {
  console.log("Iniciando seed da base de dados...");

  for (const b of INITIAL_BUSINESSES) {
    const business = await prisma.business.upsert({
      where: { id: b.id },
      update: {
        name: b.name,
        description: b.description,
        color_code: b.color_code,
      },
      create: {
        id: b.id,
        name: b.name,
        description: b.description,
        color_code: b.color_code,
      },
    });
    console.log(`Negócio verificado/criado: ${business.name} (${business.id})`);
  }

  // Verificar se já temos tarefas para popular exemplos se estiver vazio
  const taskCount = await prisma.task.count();
  if (taskCount === 0) {
    const businesses = await prisma.business.findMany();
    const wholetailing = businesses.find((b) => b.id === "biz-wholetailing" || b.name.includes("Mediação") || b.name.includes("Wholetailing"));
    const construcao = businesses.find((b) => b.name.includes("Construção"));
    const promocao = businesses.find((b) => b.name.includes("Promoção"));
    const fixAndFlip = businesses.find((b) => b.name.includes("Fix and Flip"));
    const renovaveis = businesses.find((b) => b.name.includes("Renováveis"));

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const dayAfter = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    if (wholetailing) {
      await prisma.task.create({
        data: {
          title: "Análise de contrato-promessa do imóvel em Setúbal",
          description: "Revisar cláusulas resolutivas e prazos de escritura com advogado.",
          priority: Priority.URGENT,
          status: TaskStatus.TODO,
          due_date: tomorrow,
          business_id: wholetailing.id,
        },
      });
    }

    if (construcao) {
      await prisma.task.create({
        data: {
          title: "Aprovação de autos de medição da Obra Cascais",
          description: "Validar medições de betonagem com o encarregado antes da emissão de fatura.",
          priority: Priority.HIGH,
          status: TaskStatus.IN_PROGRESS,
          due_date: dayAfter,
          business_id: construcao.id,
        },
      });
    }

    if (promocao) {
      await prisma.task.create({
        data: {
          title: "Submissão de alterações do projeto de arquitetura na Câmara",
          description: "Entregar telas finais respondendo aos esclarecimentos do técnico camarário.",
          priority: Priority.URGENT,
          status: TaskStatus.TODO,
          due_date: tomorrow,
          business_id: promocao.id,
        },
      });
    }

    if (fixAndFlip) {
      await prisma.task.create({
        data: {
          title: "Adjudicação de carpintarias e cozinhas (Apartamento Benfica)",
          description: "Comparar 2 orçamentos finais e fechar contrato de fornecimento com prazo de 15 dias.",
          priority: Priority.MEDIUM,
          status: TaskStatus.TODO,
          due_date: dayAfter,
          business_id: fixAndFlip.id,
        },
      });
    }

    if (renovaveis) {
      await prisma.task.create({
        data: {
          title: "Follow-up dos 5 leads empresariais para projetos fotovoltaicos",
          description: "Ligar para diretores de operações para agendar auditoria energética gratuita.",
          priority: Priority.HIGH,
          status: TaskStatus.TODO,
          due_date: tomorrow,
          business_id: renovaveis.id,
        },
      });
    }

    // Criar eventos na mini-agenda
    if (construcao) {
      await prisma.event.create({
        data: {
          title: "Reunião de Coordenação de Obra (Cascais)",
          date: now,
          start_time: "10:30",
          end_time: "12:00",
          type: "SITE_VISIT",
          business_id: construcao.id,
        },
      });
    }

    if (wholetailing) {
      await prisma.event.create({
        data: {
          title: "Assinatura de CPCV - Cartório Notarial",
          date: now,
          start_time: "15:00",
          end_time: "16:00",
          type: "MEETING",
          business_id: wholetailing.id,
        },
      });
    }

    // Criar notas iniciais
    await prisma.note.create({
      data: {
        title: "Metas Estratégicas do Trimestre",
        content: "### Objetivos Q4\n- Fechar 3 operações de Wholetailing\n- Finalizar licenciamento do projeto de Moradias\n- Bater 50 kWp instalados em novos contratos de renováveis",
        searchable_index: "Metas Estratégicas do Trimestre Q4 Wholetailing licenciamento renováveis",
      },
    });

    console.log("Dados de demonstração criados com sucesso.");
  }

  // Seed websites iniciais se estiver vazio
  const websiteCount = await prisma.website.count();
  if (websiteCount === 0) {
    const businesses = await prisma.business.findMany();
    const wholetailing = businesses.find((b) => b.id === "biz-wholetailing" || b.name.toLowerCase().includes("mediação") || b.name.toLowerCase().includes("wholetailing"));
    const construcao = businesses.find((b) => b.name.toLowerCase().includes("freitas") || b.name.toLowerCase().includes("construção"));

    if (wholetailing) {
      await prisma.website.create({
        data: {
          name: "CRM Especializado Wholetailing",
          url: "https://crm-wholetaling.vercel.app/",
          status: "ACTIVE",
          category: "PORTAL",
          notes: "Plataforma de gestão de operações ágeis e liquidez rápida.",
          business_id: wholetailing.id,
        },
      });
    }

    if (construcao) {
      await prisma.website.create({
        data: {
          name: "Grupo Freitas Renovações — Leads & Obras",
          url: "https://app.grupofreitasrenovacoes.pt/leads",
          status: "ACTIVE",
          category: "PORTAL",
          notes: "Portal de angariação de pedidos e gestão de orçamentos de obras.",
          business_id: construcao.id,
        },
      });
    }
    console.log("Websites iniciais semeados com sucesso.");
  }

  console.log("Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
