import { ensureSchema } from "../src/lib/schema-guard";
import { PrismaClient } from "@prisma/client";
import path from "node:path";
import { BACKUP_DIR, BACKUP_IN_CLOUD, MAX_BACKUPS, runBackup, withRetry } from "./backup-lib";
import { resolveDocumentsDir, syncDocumentsToDrive } from "../src/lib/document-storage";

const prisma = new PrismaClient();

async function main() {
  // Garante colunas novas (aditivas) antes de ler/escrever tarefas
  await withRetry(() => ensureSchema(prisma));
  const accept = process.argv.includes("--aceitar");

  console.log(`[${new Date().toISOString()}] A criar backup em ${BACKUP_DIR} ...`);
  if (!BACKUP_IN_CLOUD) {
    console.warn("⚠️ Google Drive não encontrado! A guardar só localmente (não fica na nuvem).");
  }

  // A Neon pode estar "adormecida" — as tentativas extra dão tempo para acordar
  const result = await withRetry(() => runBackup(prisma, { accept }));
  console.table(result.counts);

  if (result.status === "suspect") {
    console.warn("\n🚨 BACKUP SUSPEITO — os backups bons NÃO foram tocados.");
    for (const r of result.reasons) console.warn(`   - ${r}`);
    console.warn(`   Guardado à parte em: ${result.file}`);
    if (result.lastGood) console.warn(`   Último backup bom: ${path.basename(result.lastGood)}`);
    console.warn("   Se a redução foi intencional: npm run db:backup -- --aceitar");
    process.exitCode = 2;
    return;
  }

  console.log(`✅ Backup guardado: ${result.file}`);
  if (result.removed.length) {
    console.log(`Rotação: removido(s) ${result.removed.map((f) => path.basename(f)).join(", ")}`);
  }
  console.log(`Mantidos os ${MAX_BACKUPS} backups mais recentes.`);
}

/** Garante que todos os documentos da aba Documentos têm cópia na pasta do Drive. */
async function syncDocuments() {
  try {
    const { dir, inCloud } = resolveDocumentsDir();
    if (!inCloud) {
      console.warn("⚠️ Documentos: Google Drive não encontrado — sincronização adiada.");
      return;
    }
    const { synced, failed } = await syncDocumentsToDrive(prisma);
    console.log(`📄 Documentos: ${synced} copiado(s) para ${dir}${failed ? `, ${failed} falharam` : ""}.`);
    if (failed) process.exitCode = process.exitCode || 3;
  } catch (err) {
    console.error("❌ Erro ao sincronizar documentos com o Drive:", err);
    process.exitCode = process.exitCode || 3;
  }
}

main()
  .then(syncDocuments)
  .catch((err) => {
    console.error("❌ Erro ao criar backup (nenhum backup antigo foi apagado):", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
