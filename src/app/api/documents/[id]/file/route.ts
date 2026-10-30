import { NextRequest, NextResponse } from "next/server";
import { getDocumentFile } from "@/lib/documents-service";
import { isInlineViewable } from "@/lib/document-utils";

export const dynamic = "force-dynamic";

function contentDisposition(type: "inline" | "attachment", fileName: string) {
  const ascii = fileName.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "") || "documento";
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/** GET → pré-visualiza (PDF/imagens/TXT); GET ?download=1 → descarrega sempre. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const doc = await getDocumentFile(id);
    if (!doc) {
      return NextResponse.json({ success: false, error: "Documento não encontrado." }, { status: 404 });
    }

    const forceDownload = request.nextUrl.searchParams.get("download") === "1";
    const inline = !forceDownload && isInlineViewable(doc.mime_type);

    return new NextResponse(doc.content, {
      status: 200,
      headers: {
        "Content-Type": doc.mime_type,
        "Content-Length": String(doc.content.byteLength),
        "Content-Disposition": contentDisposition(inline ? "inline" : "attachment", doc.file_name),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "X-Checksum-SHA256": doc.checksum,
      },
    });
  } catch (error) {
    console.error("GET /api/documents/[id]/file error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao abrir o documento." },
      { status: 500 }
    );
  }
}

