import { NextRequest, NextResponse } from "next/server";
import { updateGoal, toggleGoal, deleteGoal } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    if (body.toggle) {
      const toggled = await toggleGoal(id);
      if (!toggled) {
        return NextResponse.json(
          { success: false, error: "Objetivo não encontrado." },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: toggled });
    }

    const updated = await updateGoal(id, {
      title: body.title,
      description: body.description,
      quarter: body.quarter,
      completed: body.completed,
      target_value: body.target_value !== undefined ? (body.target_value ? Number(body.target_value) : null) : undefined,
      current_value: body.current_value !== undefined ? (body.current_value ? Number(body.current_value) : null) : undefined,
      unit: body.unit,
      business_id: body.business_id,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Objetivo não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/goals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar objetivo." },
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
    const deleted = await deleteGoal(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Objetivo não encontrado ou já removido." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Objetivo eliminado com sucesso." });
  } catch (error) {
    console.error("DELETE /api/goals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar objetivo." },
      { status: 500 }
    );
  }
}
