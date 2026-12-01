import { NextRequest, NextResponse } from "next/server";
import { getStudyItems, createStudyItem } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    return NextResponse.json({ success: true, data: await getStudyItems() });
  } catch (error) {
    console.error("GET /api/studies error:", error);
    return NextResponse.json({ success: false, error: "Falha ao carregar estudos." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body?.title || typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json({ success: false, error: "O título é obrigatório." }, { status: 400 });
    }
    const item = await createStudyItem(body);
    return NextResponse.json({ success: true, data: item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/studies error:", error);
    return NextResponse.json({ success: false, error: "Erro ao criar." }, { status: 500 });
  }
}
