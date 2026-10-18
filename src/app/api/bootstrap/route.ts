import { NextResponse } from "next/server";
import {
  getBusinesses,
  getTasks,
  getEvents,
  getNotes,
  getGoals,
  getDeals,
  getFutureDeals,
  getWebsites,
  checkDatabaseConnection,
} from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  try {
    const businesses = await getBusinesses().catch(() => []);
    const tasks = await getTasks().catch(() => []);
    const events = await getEvents().catch(() => []);
    const notes = await getNotes().catch(() => []);
    const goals = await getGoals().catch(() => []);
    const deals = await getDeals().catch(() => []);
    const futureDeals = await getFutureDeals().catch(() => []);
    const websites = await getWebsites().catch(() => []);

    return NextResponse.json(
      {
        success: true,
        businesses: businesses && businesses.length > 0 ? businesses : [],
        databaseLive: true,
        tasks: Array.isArray(tasks) ? tasks : [],
        events: Array.isArray(events) ? events : [],
        notes: Array.isArray(notes) ? notes : [],
        goals: Array.isArray(goals) ? goals : [],
        deals: Array.isArray(deals) ? deals : [],
        futureDeals: Array.isArray(futureDeals) ? futureDeals : [],
        websites: Array.isArray(websites) ? websites : [],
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
