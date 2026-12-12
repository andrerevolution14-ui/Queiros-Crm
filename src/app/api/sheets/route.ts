import { NextRequest, NextResponse } from "next/server";
import { getSheets, createSheet } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await getSheets() });
  } catch (error) {
    console.error("GET /api/sheets error:", error);
    return NextResponse.json({ success: false, error: "Falha ao carregar as folhas." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sheet = await createSheet({ title: body?.title, business_id: body?.business_id, situation_id: body?.situation_id, data: body?.data });
    return NextResponse.json({ success: true, data: sheet }, { status: 201 });
  } catch (error) {
    console.error("POST /api/sheets error:", error);
    return NextResponse.json({ success: false, error: "Erro ao criar a folha." }, { status: 500 });
  }
}
