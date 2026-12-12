import { NextRequest, NextResponse } from "next/server";
import { updateSituation, deleteSituation } from "@/lib/db-service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const updated = await updateSituation(id, await request.json());
    if (!updated) return NextResponse.json({ success: false, error: "Não encontrado." }, { status: 404 });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/situations/[id] error:", error);
    return NextResponse.json({ success: false, error: "Erro ao atualizar." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const ok = await deleteSituation(id);
    if (!ok) return NextResponse.json({ success: false, error: "Não encontrado." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/situations/[id] error:", error);
    return NextResponse.json({ success: false, error: "Erro ao eliminar." }, { status: 500 });
  }
}
