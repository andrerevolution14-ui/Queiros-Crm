import { NextRequest, NextResponse } from "next/server";
import { deleteEvent, updateEvent } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateEvent(id, {
      title: body.title,
      date: body.date,
      start_time: body.start_time,
      end_time: body.end_time,
      type: body.type,
      business_id: body.business_id,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Evento não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/events/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar evento." },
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
    const deleted = await deleteEvent(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Evento não encontrado ou já removido." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Evento eliminado com sucesso." });
  } catch (error) {
    console.error("DELETE /api/events/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar evento." },
      { status: 500 }
    );
  }
}
