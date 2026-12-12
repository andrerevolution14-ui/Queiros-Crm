import { ensureSchema } from "../src/lib/schema-guard";
import { Prisma, PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import {
  BACKUP_DIR,
  PRE_RESTORE_DIR,
  SUSPECT_DIR,
  TABLES,
  createPreRestoreSnapshot,
  latestGoodBackup,
  listBackups,
  readBackup,
  withRetry,
} from "./backup-lib";

const prisma = new PrismaClient();

const SEARCH_DIRS = [BACKUP_DIR, SUSPECT_DIR, PRE_RESTORE_DIR];

function resolveBackupPath(arg: string): string {
  if (arg === "latest") {
    // "latest" = o backup BOM mais recente (nunca um suspeito)
    const latest = latestGoodBackup();
    if (!latest) throw new Error(`Não existem backups em ${BACKUP_DIR}`);
    return latest.file;
  }
  if (fs.existsSync(arg)) return path.resolve(arg);
  for (const dir of SEARCH_DIRS) {
    const candidate = path.join(dir, arg);
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Ficheiro não encontrado: ${arg}`);
}

async function main() {
  // Garante colunas novas (aditivas) antes de ler/escrever tarefas
  await withRetry(() => ensureSchema(prisma));
  const arg = process.argv[2];

  if (!arg) {
    for (const dir of SEARCH_DIRS) {
      const files = listBackups(dir);
      console.log(`\nBackups em ${dir}:`);
      if (!files.length) console.log("  (nenhum)");
      for (const f of files) {
        const { size } = fs.statSync(f);
        console.log(`  ${path.basename(f)}  (${(size / 1024).toFixed(1)} KB)`);
      }
    }
    console.log("\nPara restaurar:");
    console.log("  npm run db:restore -- latest");
    console.log("  npm run db:restore -- <nome-do-ficheiro>.json");
    return;
  }

  const file = resolveBackupPath(arg);
  const backup = readBackup(file);

  console.log(`\nBackup: ${path.basename(file)}`);
  console.log(`Criado em: ${new Date(backup.created_at).toLocaleString("pt-PT")}`);
  console.table(backup.counts);
  console.log(
    "\n⚠️  ATENÇÃO: todos os dados ATUAIS do CRM serão substituídos pelos deste backup."
  );
  console.log("   (Antes disso é criada automaticamente uma cópia do estado atual.)\n");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question('Escreve "RESTAURAR" para confirmar: ');
  rl.close();
  if (answer.trim() !== "RESTAURAR") {
    console.log("Cancelado. Nada foi alterado.");
    return;
  }

  // 1. Rede de segurança: guardar o estado atual antes de mexer em qualquer coisa
  const safety = await withRetry(() => createPreRestoreSnapshot(prisma));
  console.log(`🛟 Cópia do estado atual guardada: ${safety}`);

  // 2. Substituir tudo numa única transação (ou corre tudo bem, ou nada muda)
  const { data } = backup;
  await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      await tx.task.deleteMany();
      await tx.event.deleteMany();
      await tx.note.deleteMany();
      await tx.goal.deleteMany();
      await tx.deal.deleteMany();
      await tx.website.deleteMany();
      await tx.business.deleteMany();

      await tx.business.createMany({ data: data.businesses });
      await tx.task.createMany({ data: data.tasks });
      await tx.event.createMany({ data: data.events });
      await tx.note.createMany({ data: data.notes });
      await tx.goal.createMany({ data: data.goals });
      await tx.deal.createMany({ data: data.deals });
      await tx.website.createMany({ data: data.websites });
      if (Array.isArray(data.study_items)) {
        await tx.studyItem.deleteMany();
        await tx.studyItem.createMany({ data: data.study_items });
      }
      if (Array.isArray(data.waiting_items)) {
        await tx.waitingItem.deleteMany();
        await tx.waitingItem.createMany({ data: data.waiting_items });
      }
      if (Array.isArray(data.sheets)) {
        await tx.sheet.deleteMany();
        await tx.sheet.createMany({ data: data.sheets });
      }
      if (Array.isArray(data.situations)) {
        await tx.situation.deleteMany();
        await tx.situation.createMany({ data: data.situations });
      }
    },
    { maxWait: 30_000, timeout: 180_000 }
  );

  console.log(`\n✅ Restauro concluído (${TABLES.length} tabelas).`);
}

main()
  .catch((err) => {
    console.error("❌ Erro no restauro (a base de dados não foi alterada):", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
