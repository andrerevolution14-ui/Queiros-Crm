import { NextRequest, NextResponse } from "next/server";
import { getNotes, createNote } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const business_id = searchParams.get("business_id");
    const search = searchParams.get("search") || undefined;

    // Se business_id for a string "null" ou vazio, filtramos notas globais
    const businessFilter =
      business_id === "null"
        ? null
        : business_id === "all" || !business_id
        ? undefined
        : business_id;

    const notes = await getNotes({ business_id: businessFilter, search });
    return NextResponse.json({ success: true, data: notes });
  } catch (error) {
    console.error("GET /api/notes error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao listar notas." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.content && !body.title) {
      return NextResponse.json(
        { success: false, error: "A nota precisa de ter pelo menos um título ou conteúdo." },
        { status: 400 }
      );
    }

    const note = await createNote({
      title: body.title?.trim() || "Sem título",
      content: body.content?.trim() || "",
      business_id: body.business_id && body.business_id !== "null" ? body.business_id : null,
    });

    return NextResponse.json({ success: true, data: note }, { status: 201 });
  } catch (error) {
    console.error("POST /api/notes error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao criar nota." },
      { status: 500 }
    );
  }
}
