import { NextRequest, NextResponse } from "next/server";
import { updateFutureDeal, deleteFutureDeal } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateFutureDeal(id, {
      title: body.title,
      description: body.description,
      amount: body.amount !== undefined ? Number(body.amount) : undefined,
      date: body.date,
      type: body.type,
      status: body.status,
      business_id: body.business_id,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Registo não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/future-deals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar lucro vindouro." },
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
    const deleted = await deleteFutureDeal(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Registo não encontrado ou já removido." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Registo eliminado com sucesso." });
  } catch (error) {
    console.error("DELETE /api/future-deals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar lucro vindouro." },
      { status: 500 }
    );
  }
}
