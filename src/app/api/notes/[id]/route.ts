import { NextRequest, NextResponse } from "next/server";
import { updateNote, deleteNote } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateNote(id, {
      title: body.title !== undefined ? body.title : undefined,
      content: body.content !== undefined ? body.content : undefined,
      business_id:
        body.business_id === "null" || body.business_id === "" || body.business_id === null
          ? null
          : body.business_id !== undefined
          ? body.business_id
          : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Nota não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/notes/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar nota." },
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
    const deleted = await deleteNote(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Nota não encontrada ou já removida." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Nota eliminada com sucesso." });
  } catch (error) {
    console.error("DELETE /api/notes/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar nota." },
      { status: 500 }
    );
  }
}
