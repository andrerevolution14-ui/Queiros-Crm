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
