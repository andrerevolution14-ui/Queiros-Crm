// Regras partilhadas (cliente + servidor) para a aba de Documentos.

/** Tamanho máximo por ficheiro (25 MB). */
export const MAX_DOCUMENT_SIZE = 25 * 1024 * 1024;

/** Extensões aceites → MIME type canónico. */
export const ALLOWED_DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  txt: "text/plain",
  csv: "text/csv",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  zip: "application/zip",
};

/** Tipos que o browser pode mostrar com segurança numa nova aba (pré-visualização). */
const INLINE_VIEWABLE = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
]);

export const DOCUMENT_ACCEPT_ATTR = Object.keys(ALLOWED_DOCUMENT_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");

export function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx <= 0 || idx === fileName.length - 1) return "";
  return fileName.slice(idx + 1).toLowerCase();
}

/** Valida nome + tamanho. Devolve mensagem de erro em PT ou null se estiver tudo bem. */
export function validateDocumentFile(fileName: string, size: number): string | null {
  const ext = getExtension(fileName);
  if (!ext || !ALLOWED_DOCUMENT_TYPES[ext]) {
    return `Tipo de ficheiro não suportado (.${ext || "?"}). Aceites: PDF, Word, Excel, PowerPoint, imagens, TXT, CSV e ZIP.`;
  }
  if (size <= 0) return "O ficheiro está vazio.";
  if (size > MAX_DOCUMENT_SIZE) {
    return `O ficheiro excede o limite de ${formatBytes(MAX_DOCUMENT_SIZE)}.`;
  }
  return null;
}

export function mimeTypeFor(fileName: string): string {
  return ALLOWED_DOCUMENT_TYPES[getExtension(fileName)] || "application/octet-stream";
}

export function isInlineViewable(mimeType: string): boolean {
  return INLINE_VIEWABLE.has(mimeType);
}

/** Título sugerido a partir do nome do ficheiro ("relatorio_obra-03.pdf" → "relatorio obra 03"). */
export function titleFromFileName(fileName: string): string {
  const ext = getExtension(fileName);
  const base = ext ? fileName.slice(0, -(ext.length + 1)) : fileName;
  return base.replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Remove caracteres inválidos em nomes de ficheiros Windows/Drive. */
export function sanitizeFileName(name: string, maxLength = 120): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, "");
  return (cleaned || "documento").slice(0, maxLength).trim();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

