import { NextRequest, NextResponse } from "next/server";
import {
  permanentlyDeleteDocument,
  restoreDocument,
  trashDocument,
  updateDocument,
} from "@/lib/documents-service";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    if (body.action === "restore") {
      const restored = await restoreDocument(id);
      if (!restored) {
        return NextResponse.json(
          { success: false, error: "Documento não encontrado na Reciclagem." },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: restored });
    }

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : undefined;
    if (title !== undefined && !title) {
      return NextResponse.json({ success: false, error: "O título é obrigatório." }, { status: 400 });
    }

    const updated = await updateDocument(id, {
      title,
      business_id: body.business_id !== undefined ? body.business_id || null : undefined,
    });
    if (!updated) {
      return NextResponse.json({ success: false, error: "Documento não encontrado." }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/documents/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar o documento." },
      { status: 500 }
    );
  }
}

/**
 * DELETE            → envia para a Reciclagem (recuperável)
 * DELETE ?permanent=1 → apaga de vez (só a partir da Reciclagem); a cópia do Drive vai para "_Apagados"
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const permanent = request.nextUrl.searchParams.get("permanent") === "1";

    if (!permanent) {
      const ok = await trashDocument(id);
      if (!ok) {
        return NextResponse.json(
          { success: false, error: "Documento não encontrado ou já na Reciclagem." },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: { trashed: true } });
    }

    const result = await permanentlyDeleteDocument(id);
    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          error:
            result.reason === "not_in_trash"
              ? "Só é possível apagar definitivamente documentos que estejam na Reciclagem."
              : "Documento não encontrado.",
        },
        { status: result.reason === "not_in_trash" ? 409 : 404 }
      );
    }
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error("DELETE /api/documents/[id] error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Não foi possível apagar: a cópia de segurança no Drive falhou, por isso o documento foi mantido.",
      },
      { status: 500 }
    );
  }
}

