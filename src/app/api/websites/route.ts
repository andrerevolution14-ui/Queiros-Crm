import { NextRequest, NextResponse } from "next/server";
import { getWebsites, createWebsite } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const business_id = searchParams.get("business_id") || undefined;
    const status = searchParams.get("status") || undefined;

    const websites = await getWebsites({ business_id, status });
    return NextResponse.json({ success: true, data: websites });
  } catch (error) {
    console.error("GET /api/websites error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao carregar websites." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.name || !body.url) {
      return NextResponse.json(
        { success: false, error: "Nome e URL do site são obrigatórios." },
        { status: 400 }
      );
    }

    const website = await createWebsite({
      name: body.name,
      url: body.url,
      status: body.status || "ACTIVE",
      category: body.category || "WEBSITE",
      notes: body.notes || null,
      business_id: body.business_id || null,
    });

    return NextResponse.json({ success: true, data: website }, { status: 201 });
  } catch (error) {
    console.error("POST /api/websites error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao registar website." },
      { status: 500 }
    );
  }
}
