import { NextResponse } from "next/server";
import { getStorageStatus, syncDocuments } from "@/lib/documents-service";

export const dynamic = "force-dynamic";

/** Força a sincronização de todos os documentos pendentes para a pasta do Google Drive. */
export async function POST() {
  try {
    const result = await syncDocuments();
    const storage = await getStorageStatus();
    return NextResponse.json({ success: true, data: { ...result, storage } });
  } catch (error) {
    console.error("POST /api/documents/sync error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao sincronizar com o Google Drive." },
      { status: 500 }
    );
  }
}

