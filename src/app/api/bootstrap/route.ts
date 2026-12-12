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
  getStudyItems,
  getWaitingItems,
  getSheets,
  getSituations,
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
    // tudo em paralelo (mais rápido do que um pedido de cada vez)
    const [businesses, tasks, events, notes, goals, deals, futureDeals, websites, studies, waiting, sheets, situations] = await Promise.all([
      getBusinesses().catch(() => []),
      getTasks().catch(() => []),
      getEvents().catch(() => []),
      getNotes().catch(() => []),
      getGoals().catch(() => []),
      getDeals().catch(() => []),
      getFutureDeals().catch(() => []),
      getWebsites().catch(() => []),
      getStudyItems().catch(() => []),
      getWaitingItems().catch(() => []),
      getSheets().catch(() => []),
      getSituations().catch(() => []),
    ]);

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
        studies: Array.isArray(studies) ? studies : [],
        waiting: Array.isArray(waiting) ? waiting : [],
        sheets: Array.isArray(sheets) ? sheets : [],
        situations: Array.isArray(situations) ? situations : [],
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
