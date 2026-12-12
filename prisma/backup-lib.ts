import { Prisma, PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

export const BACKUP_VERSION = 1;
export const FOLDER_NAME = "Backup CRM Geral";

/** Número de backups BONS mantidos. Entra um novo → sai o mais antigo. */
export const MAX_BACKUPS = Number(process.env.BACKUP_KEEP || 5);

/** Número de backups suspeitos mantidos (para análise), separados dos bons. */
export const MAX_SUSPECT = 5;

const WARNING_FILE = "ATENCAO - LER.txt";

/**
 * Pasta principal: Google Drive (sincronizado para a nuvem).
 * Aponta exclusivamente para a pasta do Drive configurada pelo utilizador:
 * https://drive.google.com/drive/u/0/folders/1xGluOJLKMCSqjc_08IDspQOvQIHPyz5G
 *
 * Caminho local no Google Drive para computador:
 * G:\O meu disco\Base Descentralizada\Backup CRM Geral (1)
 */
function resolveBackupDir(): { dir: string; inCloud: boolean } {
  if (process.env.BACKUP_DIR) {
    const custom = path.resolve(process.env.BACKUP_DIR);
    if (fs.existsSync(custom)) return { dir: custom, inCloud: true };
  }

  // Candidatos exatos no Google Drive
  const candidates = [
    "G:\\O meu disco\\Base Descentralizada\\Backup CRM Geral (1)",
    "G:\\My Drive\\Base Descentralizada\\Backup CRM Geral (1)",
    "G:\\O meu disco\\Base Descentralizada\\Backup CRM Geral",
    "G:\\My Drive\\Base Descentralizada\\Backup CRM Geral",
  ];

  for (const cand of candidates) {
    if (fs.existsSync(cand)) return { dir: cand, inCloud: true };
  }

  // Se a pasta pai existir mas com nome ligeiramente diferente
  const driveRoots = ["G:\\O meu disco", "G:\\My Drive"];
  for (const root of driveRoots) {
    const baseDesc = path.join(root, "Base Descentralizada");
    if (fs.existsSync(baseDesc)) {
      const target = path.join(baseDesc, "Backup CRM Geral (1)");
      return { dir: target, inCloud: true };
    }
  }

  return { dir: path.join(process.cwd(), "backups"), inCloud: false };
}

const resolved = resolveBackupDir();
export const BACKUP_DIR = resolved.dir;
export const BACKUP_IN_CLOUD = resolved.inCloud;
export const SUSPECT_DIR = path.join(BACKUP_DIR, "suspeitos");
export const PRE_RESTORE_DIR = path.join(BACKUP_DIR, "antes-de-restaurar");

export interface BackupData {
  businesses: Prisma.BusinessCreateManyInput[];
  tasks: Prisma.TaskCreateManyInput[];
  events: Prisma.EventCreateManyInput[];
  notes: Prisma.NoteCreateManyInput[];
  goals: Prisma.GoalCreateManyInput[];
  deals: Prisma.DealCreateManyInput[];
  websites: Prisma.WebsiteCreateManyInput[];
  /** "A Estudar" — opcional para continuar a ler backups antigos */
  study_items?: Prisma.StudyItemCreateManyInput[];
  /** "À espera de" — opcional para continuar a ler backups antigos */
  waiting_items?: Prisma.WaitingItemCreateManyInput[];
  /** "Folhas" — opcional para continuar a ler backups antigos */
  sheets?: Prisma.SheetCreateManyInput[];
  /** "Situações" — opcional para continuar a ler backups antigos */
  situations?: Prisma.SituationCreateManyInput[];
}

type CoreTable = Exclude<keyof BackupData, "study_items" | "waiting_items" | "sheets" | "situations">;
export type Counts = Record<CoreTable, number>;

export interface BackupFile {
  version: number;
  created_at: string;
  counts: Counts;
  data: BackupData;
}

export const TABLES: CoreTable[] = [
  "businesses",
  "tasks",
  "events",
  "notes",
  "goals",
  "deals",
  "websites",
];

export function countRecords(data: BackupData): Counts {
  return Object.fromEntries(TABLES.map((t) => [t, data[t].length])) as Counts;
}

export function totalRecords(counts: Partial<Record<string, number>>): number {
  return Object.values(counts).reduce<number>((a, b) => a + (b ?? 0), 0);
}

export async function exportAll(prisma: PrismaClient): Promise<BackupData> {
  const [businesses, tasks, events, notes, goals, deals, websites, study_items, waiting_items, sheets, situations] = await Promise.all([
    prisma.business.findMany(),
    prisma.task.findMany(),
    prisma.event.findMany(),
    prisma.note.findMany(),
    prisma.goal.findMany(),
    prisma.deal.findMany(),
    prisma.website.findMany(),
    prisma.studyItem.findMany(),
    prisma.waitingItem.findMany(),
    prisma.sheet.findMany(),
    prisma.situation.findMany(),
  ]);
  return {
    businesses, tasks, events, notes, goals, deals, websites, study_items, waiting_items,
    sheets: sheets.map((s) => ({ ...s, data: s.data as Prisma.InputJsonValue })),
    situations: situations.map((s) => ({
      ...s,
      checklist: s.checklist as Prisma.InputJsonValue,
      log: s.log as Prisma.InputJsonValue,
    })),
  };
}

/** Lista ficheiros .json de uma pasta, do mais recente para o mais antigo. */
export function listBackups(dir: string = BACKUP_DIR): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse()
    .map((f) => path.join(dir, f));
}

export function readBackup(file: string): BackupFile {
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as BackupFile;
  if (parsed.version !== BACKUP_VERSION || !parsed.data) {
    throw new Error(`Ficheiro de backup inválido ou de versão desconhecida: ${file}`);
  }
  for (const t of TABLES) {
    if (!Array.isArray(parsed.data[t])) {
      throw new Error(`Backup sem a tabela "${t}": ${file}`);
    }
  }
  return parsed;
}

/** Último backup BOM (o mais recente na pasta principal), ou null. */
export function latestGoodBackup(): { file: string; counts: Counts } | null {
  for (const file of listBackups(BACKUP_DIR)) {
    try {
      return { file, counts: readBackup(file).counts };
    } catch {
      // ficheiro corrompido → ignora e tenta o seguinte
    }
  }
  return null;
}

/**
 * Verifica se o backup novo parece saudável comparado com o último backup bom.
 * Devolve a lista de motivos de suspeita (vazia = está tudo bem).
 */
export function assessBackup(current: Counts, previous: Counts | null): string[] {
  const reasons: string[] = [];
  const total = totalRecords(current);

  if (total === 0) {
    reasons.push("A base de dados está completamente vazia.");
    return reasons;
  }
  if (!previous) return reasons;

  const prevTotal = totalRecords(previous);
  if (prevTotal >= 10 && total < prevTotal * 0.5) {
    reasons.push(
      `O número total de registos caiu mais de metade (${prevTotal} → ${total}).`
    );
  }
  for (const t of TABLES) {
    const before = previous[t] ?? 0;
    if (before >= 3 && current[t] === 0) {
      reasons.push(`A tabela "${t}" ficou vazia (tinha ${before} registos).`);
    }
  }
  return reasons;
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

function writeAtomic(file: string, content: string) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, content, "utf8");
  fs.renameSync(tmp, file);
}

/** Mantém apenas os `keep` ficheiros mais recentes de uma pasta. */
function prune(dir: string, keep: number): string[] {
  const removed = listBackups(dir).slice(keep);
  for (const f of removed) fs.unlinkSync(f);
  return removed;
}

export type BackupResult =
  | { status: "ok"; file: string; counts: Counts; removed: string[] }
  | { status: "suspect"; file: string; counts: Counts; reasons: string[]; lastGood: string | null };

/**
 * Cria um backup com rotação segura:
 *  - Backup saudável → entra na pasta principal e sai o mais antigo (ficam sempre 5).
 *  - Backup suspeito (dados apagados/vazios) → vai para "suspeitos/" e os 5 backups
 *    bons NÃO são tocados. Assim nunca se perdem as cópias boas.
 */
export async function runBackup(
  prisma: PrismaClient,
  options: { accept?: boolean } = {}
): Promise<BackupResult> {
  const data = await exportAll(prisma);
  const counts = countRecords(data);
  const payload: BackupFile = {
    version: BACKUP_VERSION,
    created_at: new Date().toISOString(),
    counts,
    data,
  };
  const json = JSON.stringify(payload, null, 2);

  const lastGood = latestGoodBackup();
  const reasons = options.accept ? [] : assessBackup(counts, lastGood?.counts ?? null);

  if (reasons.length) {
    const file = path.join(SUSPECT_DIR, `suspeito-${stamp()}.json`);
    writeAtomic(file, json);
    prune(SUSPECT_DIR, MAX_SUSPECT);
    writeWarning(reasons, lastGood?.file ?? null);
    return { status: "suspect", file, counts, reasons, lastGood: lastGood?.file ?? null };
  }

  const file = path.join(BACKUP_DIR, `backup-${stamp()}.json`);
  writeAtomic(file, json);
  const removed = prune(BACKUP_DIR, MAX_BACKUPS);
  clearWarning();
  return { status: "ok", file, counts, removed };
}

/** Cópia de segurança do estado atual antes de um restauro (fora da rotação). */
export async function createPreRestoreSnapshot(prisma: PrismaClient): Promise<string> {
  const data = await exportAll(prisma);
  const payload: BackupFile = {
    version: BACKUP_VERSION,
    created_at: new Date().toISOString(),
    counts: countRecords(data),
    data,
  };
  const file = path.join(PRE_RESTORE_DIR, `antes-de-restaurar-${stamp()}.json`);
  writeAtomic(file, JSON.stringify(payload, null, 2));
  prune(PRE_RESTORE_DIR, 5);
  return file;
}

function writeWarning(reasons: string[], lastGood: string | null) {
  const text = [
    `ATENÇÃO — backup suspeito detetado em ${new Date().toLocaleString("pt-PT")}`,
    "",
    "Motivos:",
    ...reasons.map((r) => `  - ${r}`),
    "",
    "Os backups bons NÃO foram apagados nem substituídos.",
    lastGood ? `Último backup bom: ${path.basename(lastGood)}` : "",
    "",
    "Se os dados foram apagados por engano, restaurar com:",
    "  npm run db:restore -- latest",
    "",
    "Se a redução de dados foi intencional, aceitar o estado atual com:",
    "  npm run db:backup -- --aceitar",
  ].join("\r\n");
  writeAtomic(path.join(BACKUP_DIR, WARNING_FILE), text);
}

function clearWarning() {
  const f = path.join(BACKUP_DIR, WARNING_FILE);
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

export async function withRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts) {
        console.warn(`Tentativa ${i} falhou, a tentar novamente em 10s...`);
        await new Promise((r) => setTimeout(r, 10_000));
      }
    }
  }
  throw lastErr;
}
