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
  // "À espera de" — lista própria (não são tarefas).
  `CREATE TABLE IF NOT EXISTS "waiting_items" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "waiting_for" TEXT,
    "business_id" TEXT,
    "notes" TEXT,
    "since" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "waiting_items_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "waiting_items_resolved_at_idx" ON "waiting_items"("resolved_at")`,
  `CREATE INDEX IF NOT EXISTS "waiting_items_business_id_idx" ON "waiting_items"("business_id")`,
  // "Folhas" — folhas de cálculo (tabela nova e independente).
  `CREATE TABLE IF NOT EXISTS "sheets" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "business_id" TEXT,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "sheets_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "sheets_business_id_idx" ON "sheets"("business_id")`,
  // "Situações" — mini-projetos (tabela nova) + ligação opcional em tarefas, à espera e folhas.
  `CREATE TABLE IF NOT EXISTS "situations" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "business_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "contact" TEXT,
    "summary" TEXT,
    "next_step" TEXT,
    "checklist" JSONB NOT NULL,
    "log" JSONB NOT NULL,
    "last_activity" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "situations_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "situations_business_id_idx" ON "situations"("business_id")`,
  `CREATE INDEX IF NOT EXISTS "situations_status_idx" ON "situations"("status")`,
  `ALTER TABLE "tasks" ADD COLUMN IF NOT EXISTS "situation_id" TEXT`,
  `CREATE INDEX IF NOT EXISTS "tasks_situation_id_idx" ON "tasks"("situation_id")`,
  `ALTER TABLE "waiting_items" ADD COLUMN IF NOT EXISTS "situation_id" TEXT`,
  `CREATE INDEX IF NOT EXISTS "waiting_items_situation_id_idx" ON "waiting_items"("situation_id")`,
  `ALTER TABLE "sheets" ADD COLUMN IF NOT EXISTS "situation_id" TEXT`,
  `CREATE INDEX IF NOT EXISTS "sheets_situation_id_idx" ON "sheets"("situation_id")`,
  // Passa para a nova lista o que tenha sido marcado "à espera" nas tarefas (versão anterior).
  // As tarefas NÃO são apagadas — só deixam de ter a marca de espera, que fica na lista própria.
  `INSERT INTO "waiting_items" ("id", "title", "waiting_for", "business_id", "since", "updated_at")
     SELECT 'wt_' || t."id", t."title", t."waiting_for", t."business_id", t."waiting_since", CURRENT_TIMESTAMP
     FROM "tasks" t
     WHERE t."waiting_since" IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM "waiting_items" w WHERE w."id" = 'wt_' || t."id")`,
  `UPDATE "tasks" SET "waiting_for" = NULL, "waiting_since" = NULL WHERE "waiting_since" IS NOT NULL`,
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
