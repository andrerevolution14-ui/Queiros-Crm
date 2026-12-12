import { NextRequest, NextResponse } from "next/server";
import { updateSheet, deleteSheet } from "@/lib/db-service";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateSheet(id, { title: body?.title, business_id: body?.business_id, situation_id: body?.situation_id, data: body?.data });
    if (!updated) return NextResponse.json({ success: false, error: "Folha não encontrada." }, { status: 404 });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/sheets/[id] error:", error);
    return NextResponse.json({ success: false, error: "Erro ao guardar a folha." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const ok = await deleteSheet(id);
    if (!ok) return NextResponse.json({ success: false, error: "Folha não encontrada." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/sheets/[id] error:", error);
    return NextResponse.json({ success: false, error: "Erro ao eliminar a folha." }, { status: 500 });
  }
}
