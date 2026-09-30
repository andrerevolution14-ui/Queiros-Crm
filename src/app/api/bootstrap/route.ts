import { NextResponse } from "next/server";
import { getBusinesses, getTasks, getEvents, getNotes, checkDatabaseConnection } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  try {
    const [businesses, isConnected, tasks, events, notes] = await Promise.all([
      getBusinesses().catch(() => []),
      checkDatabaseConnection().catch(() => true),
      getTasks().catch(() => []),
      getEvents().catch(() => []),
      getNotes().catch(() => []),
    ]);

    return NextResponse.json(
      {
        success: true,
        businesses: businesses && businesses.length > 0 ? businesses : [],
        databaseLive: isConnected,
        tasks: Array.isArray(tasks) ? tasks : [],
        events: Array.isArray(events) ? events : [],
        notes: Array.isArray(notes) ? notes : [],
        timestamp: Date.now(),
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error: any) {
    console.error("Bootstrap API error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Erro no bootstrap" },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
