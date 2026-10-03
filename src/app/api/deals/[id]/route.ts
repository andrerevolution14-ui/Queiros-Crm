import { NextRequest, NextResponse } from "next/server";
import { updateDeal, deleteDeal } from "@/lib/db-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const updated = await updateDeal(id, {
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
        { success: false, error: "Transação não encontrada." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/deals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar transação." },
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
    const deleted = await deleteDeal(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Transação não encontrada ou já removida." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Transação eliminada com sucesso." });
  } catch (error) {
    console.error("DELETE /api/deals/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao eliminar transação." },
      { status: 500 }
    );
  }
}
