import { NextResponse } from "next/server";
import { getBusinesses, checkDatabaseConnection } from "@/lib/db-service";

export async function GET() {
  try {
    const [businesses, isConnected] = await Promise.all([
      getBusinesses(),
      checkDatabaseConnection(),
    ]);

    return NextResponse.json({
      success: true,
      data: businesses,
      databaseLive: isConnected,
    });
  } catch (error) {
    console.error("GET /api/businesses error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao listar negócios." },
      { status: 500 }
    );
  }
}
