import { NextRequest, NextResponse } from "next/server";
import { createDocument, getStorageStatus, listDocuments } from "@/lib/documents-service";
import { mimeTypeFor, validateDocumentFile } from "@/lib/document-utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const trash = request.nextUrl.searchParams.get("trash") === "1";
    const [documents, storage] = await Promise.all([listDocuments({ trash }), getStorageStatus()]);
    return NextResponse.json({ success: true, data: { documents, storage } });
  } catch (error) {
    console.error("GET /api/documents error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao carregar documentos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    const title = String(form.get("title") ?? "").trim();
    const businessId = String(form.get("business_id") ?? "").trim() || null;

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "Nenhum ficheiro enviado." }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ success: false, error: "O título é obrigatório." }, { status: 400 });
    }

    const validationError = validateDocumentFile(file.name, file.size);
    if (validationError) {
      return NextResponse.json({ success: false, error: validationError }, { status: 400 });
    }

    const content = new Uint8Array(await file.arrayBuffer());
    const doc = await createDocument({
      title: title.slice(0, 200),
      file_name: file.name.slice(0, 255),
      // O tipo é decidido pelo servidor (pela extensão), nunca pelo browser.
      mime_type: mimeTypeFor(file.name),
      content,
      business_id: businessId,
    });

    return NextResponse.json({ success: true, data: doc }, { status: 201 });
  } catch (error) {
    console.error("POST /api/documents error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao guardar o documento." },
      { status: 500 }
    );
  }
}

