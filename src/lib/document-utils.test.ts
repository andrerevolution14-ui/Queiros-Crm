import { describe, it, expect } from "vitest";
import {
  validateDocumentFile,
  getExtension,
  sanitizeFileName,
  titleFromFileName,
  formatBytes,
  mimeTypeFor,
  isInlineViewable,
  MAX_DOCUMENT_SIZE,
} from "./document-utils";

describe("document-utils", () => {
  it("extrai extensões em minúsculas", () => {
    expect(getExtension("Relatorio.PDF")).toBe("pdf");
    expect(getExtension("sem-extensao")).toBe("");
    expect(getExtension(".gitignore")).toBe("");
  });

  it("valida tipo e tamanho", () => {
    expect(validateDocumentFile("relatorio.pdf", 1000)).toBeNull();
    expect(validateDocumentFile("script.exe", 1000)).toMatch(/não suportado/);
    expect(validateDocumentFile("pagina.html", 1000)).toMatch(/não suportado/);
    expect(validateDocumentFile("vazio.pdf", 0)).toMatch(/vazio/);
    expect(validateDocumentFile("grande.pdf", MAX_DOCUMENT_SIZE + 1)).toMatch(/limite/);
  });

  it("limpa nomes inválidos para o Drive", () => {
    expect(sanitizeFileName('Obra: "Lote 3" / Março?')).toBe("Obra Lote 3 Março");
    expect(sanitizeFileName("...")).toBe("documento");
    expect(sanitizeFileName("a".repeat(200)).length).toBe(120);
  });

  it("sugere título a partir do nome do ficheiro", () => {
    expect(titleFromFileName("relatorio_obra-03.pdf")).toBe("relatorio obra 03");
  });

  it("formata tamanhos", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(25 * 1024 * 1024)).toBe("25 MB");
  });

  it("determina MIME e pré-visualização segura", () => {
    expect(mimeTypeFor("a.pdf")).toBe("application/pdf");
    expect(mimeTypeFor("a.xyz")).toBe("application/octet-stream");
    expect(isInlineViewable("application/pdf")).toBe(true);
    expect(isInlineViewable("application/zip")).toBe(false);
  });
});

