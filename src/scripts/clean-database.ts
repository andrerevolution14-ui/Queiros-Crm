import { PrismaClient } from "@prisma/client";
import { PRECONFIGURED_BUSINESSES } from "../lib/constants";

const prisma = new PrismaClient();

async function cleanDatabase() {
  console.log("A limpar todos os dados da base de dados...");

  // 1. Eliminar todas as tarefas, eventos e notas
  const deletedTasks = await prisma.task.deleteMany({});
  console.log(`Tarefas eliminadas: ${deletedTasks.count}`);

  const deletedEvents = await prisma.event.deleteMany({});
  console.log(`Eventos eliminados: ${deletedEvents.count}`);

  const deletedNotes = await prisma.note.deleteMany({});
  console.log(`Notas eliminadas: ${deletedNotes.count}`);

  // 2. Garantir que os 5 negócios existem com IDs padronizados
  for (const b of PRECONFIGURED_BUSINESSES) {
    await prisma.business.upsert({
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
    console.log(`Negócio ativo configurado: ${b.name} (${b.id})`);
  }

  console.log("Base de dados limpa com sucesso. CRM pronto e vazio!");
}

cleanDatabase()
  .catch((err) => {
    console.error("Erro ao limpar base de dados:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
