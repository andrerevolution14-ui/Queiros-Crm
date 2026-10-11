/**
 * ⛔ SCRIPT DESATIVADO
 *
 * Este script apagava TODAS as tarefas, eventos e notas da base de dados de produção
 * sem pedir confirmação. Foi desativado para proteger os dados do CRM.
 *
 * Para repor dados a partir de uma cópia de segurança, usar:
 *   npm run db:restore
 */

console.error(
  "⛔ clean-database.ts está desativado para proteger os dados do CRM. Nada foi alterado."
);
process.exit(1);

export {};
