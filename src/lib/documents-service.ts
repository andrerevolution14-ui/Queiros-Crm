import { createHash } from "node:crypto";
import { prisma, withRetry } from "./prisma";
import type { CrmDocument, DocumentStorageStatus } from "./types";
import {
  archiveDeletedDocument,
  mirrorDocument,
  resolveDocumentsDir,
  syncDocumentsToDrive,
} from "./document-storage";

// Nunca selecionar `content` nas listagens — os ficheiros só saem pela rota de download.
const META_SELECT = {
  id: true,
  title: true,
  file_name: true,
  mime_type: true,
  size: true,
  checksum: true,
  business_id: true,
  business: { select: { id: true, name: true, color_code: true } },
  drive_path: true,
  drive_synced_at: true,
  deleted_at: true,
  created_at: true,
  updated_at: true,
} as const;

type DocumentRow = Omit<CrmDocument, "created_at" | "updated_at" | "deleted_at" | "drive_synced_at"> & {
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  drive_synced_at: Date | null;
};

function toDto(d: DocumentRow): CrmDocument {
  return {
    ...d,
    created_at: d.created_at.toISOString(),
    updated_at: d.updated_at.toISOString(),
    deleted_at: d.deleted_at?.toISOString() ?? null,
    drive_synced_at: d.drive_synced_at?.toISOString() ?? null,
  };
}

/** Espelha um documento no Drive. Erros são registados mas não bloqueiam (a BD já tem a cópia). */
async function tryMirror(id: string): Promise<void> {
  try {
    const full = await prisma.document.findUnique({
      where: { id },
      include: { business: { select: { name: true } } },
    });
    if (!full || full.deleted_at) return;
    const { relativePath, inCloud } = mirrorDocument(full, full.content, full.drive_path);
    if (inCloud) {
      await prisma.document.update({
        where: { id },
        data: { drive_path: relativePath, drive_synced_at: new Date() },
      });
    }
  } catch (err) {
    console.error(`Documento ${id} guardado na BD, mas falhou a cópia no Drive (fica pendente):`, err);
  }
}

export async function listDocuments(options: { trash?: boolean } = {}): Promise<CrmDocument[]> {
  const docs = await withRetry(() =>
    prisma.document.findMany({
      where: { deleted_at: options.trash ? { not: null } : null },
      select: META_SELECT,
      orderBy: options.trash ? { deleted_at: "desc" } : { created_at: "desc" },
    })
  );
  return docs.map(toDto);
}

export async function getStorageStatus(): Promise<DocumentStorageStatus> {
  const { inCloud } = resolveDocumentsDir();
  const pending = await withRetry(() =>
    prisma.document.count({ where: { deleted_at: null, drive_synced_at: null } })
  );
  // Auto-reparação: se o Drive está disponível e há pendentes, sincroniza em segundo plano.
  if (inCloud && pending > 0) {
    syncDocumentsToDrive(prisma).catch((e) => console.error("Sync de documentos falhou:", e));
  }
  return { inCloud, pending };
}

export function syncDocuments() {
  return syncDocumentsToDrive(prisma);
}

export async function createDocument(data: {
  title: string;
  file_name: string;
  mime_type: string;
  content: Uint8Array<ArrayBuffer>;
  business_id?: string | null;
}): Promise<CrmDocument> {
  const checksum = createHash("sha256").update(data.content).digest("hex");
  const created = await withRetry(() =>
    prisma.document.create({
      data: {
        title: data.title,
        file_name: data.file_name,
        mime_type: data.mime_type,
        size: data.content.byteLength,
        checksum,
        content: data.content,
        business_id: data.business_id || null,
      },
      select: { id: true },
    })
  );
  await tryMirror(created.id);
  const doc = await prisma.document.findUniqueOrThrow({ where: { id: created.id }, select: META_SELECT });
  return toDto(doc);
}

export async function updateDocument(
  id: string,
  data: { title?: string; business_id?: string | null }
): Promise<CrmDocument | null> {
  const existing = await prisma.document.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return null;
  await withRetry(() =>
    prisma.document.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.business_id !== undefined ? { business_id: data.business_id || null } : {}),
      },
    })
  );
  // O nome/pasta da cópia no Drive acompanha o título e o negócio.
  await tryMirror(id);
  const doc = await prisma.document.findUniqueOrThrow({ where: { id }, select: META_SELECT });
  return toDto(doc);
}

/** Envia para a Reciclagem (recuperável). */
export async function trashDocument(id: string): Promise<boolean> {
  const res = await withRetry(() =>
    prisma.document.updateMany({ where: { id, deleted_at: null }, data: { deleted_at: new Date() } })
  );
  return res.count > 0;
}

export async function restoreDocument(id: string): Promise<CrmDocument | null> {
  const res = await withRetry(() =>
    prisma.document.updateMany({ where: { id, deleted_at: { not: null } }, data: { deleted_at: null } })
  );
  if (res.count === 0) return null;
  await tryMirror(id);
  const doc = await prisma.document.findUniqueOrThrow({ where: { id }, select: META_SELECT });
  return toDto(doc);
}

/**
 * Apaga definitivamente um documento que já esteja na Reciclagem.
 * Primeiro guarda a cópia em "_Apagados" no Drive; se isso falhar, NÃO apaga.
 */
export async function permanentlyDeleteDocument(
  id: string
): Promise<{ ok: true; archivedAt: string } | { ok: false; reason: "not_found" | "not_in_trash" }> {
  const full = await prisma.document.findUnique({
    where: { id },
    include: { business: { select: { name: true } } },
  });
  if (!full) return { ok: false, reason: "not_found" };
  if (!full.deleted_at) return { ok: false, reason: "not_in_trash" };

  const archivedAt = archiveDeletedDocument(full, full.content);
  await withRetry(() => prisma.document.delete({ where: { id } }));
  return { ok: true, archivedAt };
}

export async function getDocumentFile(id: string) {
  return withRetry(() =>
    prisma.document.findUnique({
      where: { id },
      select: { id: true, title: true, file_name: true, mime_type: true, size: true, checksum: true, content: true },
    })
  );
}

