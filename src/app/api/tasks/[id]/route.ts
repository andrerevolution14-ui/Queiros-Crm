import { NextRequest, NextResponse } from "next/server";
import { updateTask, deleteTask } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateTask(id, body);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Tarefa não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar tarefa." },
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
    const deleted = await deleteTask(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Tarefa não encontrada ou já removida." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Tarefa removida com sucesso." });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar tarefa." },
      { status: 500 }
    );
  }
}
