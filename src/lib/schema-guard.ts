import type { PrismaClient } from "@prisma/client";

/**
 * Migrações ADITIVAS e idempotentes, aplicadas automaticamente.
 *
 * Só acrescentam colunas/índices opcionais — nunca apagam, renomeiam ou alteram
 * dados existentes. Assim a nova versão do CRM funciona na base de dados Neon
 * sem ser preciso correr `prisma db push` à mão.
 */
const STATEMENTS = [
  // Subtarefas / passos (tarefa-mãe). NULL = tarefa principal → todas as tarefas atuais ficam iguais.
  `ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "parent_id" TEXT`,
  `CREATE INDEX IF NOT EXISTS "tasks_parent_id_idx" ON "tasks"("parent_id")`,
  // "À espera de" — colunas opcionais (NULL = não está à espera).
  `ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "waiting_for" TEXT`,
  `ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "waiting_since" TIMESTAMP(3)`,
  // "A Estudar" — tabela nova e independente.
  `CREATE TABLE IF NOT EXISTS "study_items" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "url" TEXT,
    "topic" TEXT,
    "status" TEXT NOT NULL DEFAULT 'TODO',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "study_items_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "study_items_status_idx" ON "study_items"("status")`,
];

const guards = new WeakMap<object, Promise<void>>();

export function ensureSchema(client: PrismaClient): Promise<void> {
  let p = guards.get(client);
  if (!p) {
    p = (async () => {
      for (const sql of STATEMENTS) {
        await client.$executeRawUnsafe(sql);
      }
    })().catch((e) => {
      guards.delete(client); // tenta outra vez no próximo pedido
      throw e;
    });
    guards.set(client, p);
  }
  return p;
}
