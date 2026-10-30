import fs from "node:fs";
import path from "node:path";
import type { PrismaClient } from "@prisma/client";
import { getExtension, sanitizeFileName } from "./document-utils";

/**
 * Espelho dos documentos no Google Drive.
 *
 * A cópia principal de cada documento fica na base de dados (Neon). Cada documento é
 * também gravado como ficheiro normal na pasta "Documentos CRM" do Google Drive para
 * computador (G:\), que o sincroniza para a nuvem. Assim existem sempre duas cópias
 * independentes e os ficheiros podem ser abertos diretamente no Drive.
 *
 * Ao apagar definitivamente na aba, a cópia do Drive NÃO é destruída: é movida para
 * a subpasta "_Apagados".
 */

export const DOCUMENTS_FOLDER_NAME = "Documentos CRM";
export const DELETED_FOLDER_NAME = "_Apagados";
const GENERAL_FOLDER_NAME = "Geral";

export interface DocumentsDir {
  dir: string;
  /** true = pasta do Google Drive; false = pasta local de recurso (não vai para a nuvem) */
  inCloud: boolean;
}

/** Pode ser forçada com DOCUMENTS_DIR no .env (tal como BACKUP_DIR para os backups). */
export function resolveDocumentsDir(): DocumentsDir {
  if (process.env.DOCUMENTS_DIR) {
    return { dir: path.resolve(process.env.DOCUMENTS_DIR), inCloud: true };
  }
  const driveRoots = ["G:\\O meu disco", "G:\\My Drive"];
  for (const root of driveRoots) {
    try {
      if (fs.existsSync(root)) return { dir: path.join(root, DOCUMENTS_FOLDER_NAME), inCloud: true };
    } catch {
      // sem acesso ao disco → tenta o seguinte
    }
  }
  return { dir: path.join(process.cwd(), "backups", "documentos"), inCloud: false };
}

export interface MirrorableDocument {
  id: string;
  title: string;
  file_name: string;
  created_at: Date;
  business?: { name: string } | null;
}

/** Caminho relativo: "<Negócio>/<AAAA-MM-DD> - <Título> (<id>).<ext>" */
export function buildRelativePath(doc: MirrorableDocument): string {
  const folder = sanitizeFileName(doc.business?.name?.split("—")[0] || GENERAL_FOLDER_NAME, 60);
  const day = doc.created_at.toISOString().slice(0, 10);
  const ext = getExtension(doc.file_name);
  const name = `${day} - ${sanitizeFileName(doc.title, 90)} (${doc.id.slice(-6)})${ext ? `.${ext}` : ""}`;
  return path.join(folder, name);
}

function writeAtomic(file: string, content: Uint8Array) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, content);
  if (fs.statSync(tmp).size !== content.byteLength) {
    fs.rmSync(tmp, { force: true });
    throw new Error(`Falha de verificação ao gravar ${file}`);
  }
  fs.renameSync(tmp, file);
}

function stamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

/**
 * Grava (ou atualiza) a cópia do documento na pasta do Drive.
 * Se o caminho mudou (título/negócio alterados), a cópia antiga só é removida
 * depois de a nova estar gravada e verificada.
 */
export function mirrorDocument(
  doc: MirrorableDocument,
  content: Uint8Array,
  previousRelativePath?: string | null
): { relativePath: string; inCloud: boolean } {
  const { dir, inCloud } = resolveDocumentsDir();
  const relativePath = buildRelativePath(doc);
  const target = path.join(dir, relativePath);

  const alreadyThere = fs.existsSync(target) && fs.statSync(target).size === content.byteLength;
  if (!alreadyThere) writeAtomic(target, content);

  if (previousRelativePath && previousRelativePath !== relativePath) {
    const old = path.join(dir, previousRelativePath);
    if (fs.existsSync(old)) fs.rmSync(old, { force: true });
  }
  return { relativePath, inCloud };
}

export function mirrorExists(relativePath: string | null | undefined): boolean {
  if (!relativePath) return false;
  const { dir } = resolveDocumentsDir();
  return fs.existsSync(path.join(dir, relativePath));
}

/**
 * Antes de um documento ser apagado definitivamente, garante que fica uma cópia em
 * "_Apagados". Move a cópia existente ou, se não existir, grava-a a partir do conteúdo.
 * Lança erro se não conseguir — nesse caso o documento NÃO deve ser apagado da BD.
 */
export function archiveDeletedDocument(
  doc: MirrorableDocument & { drive_path?: string | null },
  content: Uint8Array
): string {
  const { dir } = resolveDocumentsDir();
  const baseName = path.basename(buildRelativePath(doc));
  const target = path.join(dir, DELETED_FOLDER_NAME, `${stamp()} - ${baseName}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });

  const current = doc.drive_path ? path.join(dir, doc.drive_path) : null;
  if (current && fs.existsSync(current) && fs.statSync(current).size === content.byteLength) {
    fs.renameSync(current, target);
  } else {
    writeAtomic(target, content);
    if (current && fs.existsSync(current)) fs.rmSync(current, { force: true });
  }
  return target;
}

let syncInFlight: Promise<{ synced: number; failed: number }> | null = null;

/**
 * Garante que todos os documentos ativos têm cópia no Drive.
 * Grava os que nunca foram espelhados e repõe cópias que tenham desaparecido da pasta.
 * Só marca como sincronizado quando a pasta é mesmo a do Google Drive.
 */
export function syncDocumentsToDrive(prisma: PrismaClient): Promise<{ synced: number; failed: number }> {
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
    const { inCloud } = resolveDocumentsDir();
    // Sem Google Drive montado não há nada a sincronizar (fica pendente até o Drive voltar).
    if (!inCloud) return { synced: 0, failed: 0 };
    const docs = await prisma.document.findMany({
      where: { deleted_at: null },
      select: { id: true, drive_path: true, drive_synced_at: true },
    });
    const needsSync = docs.filter(
      (d) => !d.drive_synced_at || !mirrorExists(d.drive_path)
    );

    let synced = 0;
    let failed = 0;
    for (const { id } of needsSync) {
      try {
        const full = await prisma.document.findUnique({
          where: { id },
          include: { business: { select: { name: true } } },
        });
        if (!full) continue;
        const { relativePath } = mirrorDocument(full, full.content, full.drive_path);
        if (inCloud) {
          await prisma.document.update({
            where: { id },
            data: { drive_path: relativePath, drive_synced_at: new Date() },
          });
        }
        synced++;
      } catch (err) {
        failed++;
        console.error(`Falha ao espelhar documento ${id} no Drive:`, err);
      }
    }
    return { synced, failed };
  })().finally(() => {
    syncInFlight = null;
  });
  return syncInFlight;
}
