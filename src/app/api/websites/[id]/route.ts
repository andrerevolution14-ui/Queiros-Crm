import { NextRequest, NextResponse } from "next/server";
import { updateWebsite, deleteWebsite } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateWebsite(id, {
      name: body.name,
      url: body.url,
      status: body.status,
      category: body.category,
      notes: body.notes,
      business_id: body.business_id,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Website não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/websites/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar website." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteWebsite(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Website não encontrado ou já removido." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Website eliminado com sucesso." });
  } catch (error) {
    console.error("DELETE /api/websites/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar website." },
      { status: 500 }
    );
  }
}
