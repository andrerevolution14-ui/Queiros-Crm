import { NextRequest, NextResponse } from "next/server";
import { reorderWebsites } from "@/lib/db-service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderedIds = body.orderedIds;

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Lista orderedIds inválida." },
        { status: 400 }
      );
    }

    const success = await reorderWebsites(orderedIds);
    return NextResponse.json({ success });
  } catch (error) {
    console.error("POST /api/websites/reorder error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao reordenar websites." },
      { status: 500 }
    );
  }
}
