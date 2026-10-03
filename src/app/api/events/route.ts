import { NextRequest, NextResponse } from "next/server";
import { getEvents, createEvent } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const events = await getEvents();
    return NextResponse.json({ success: true, data: events });
  } catch (error) {
    console.error("GET /api/events error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao carregar eventos da agenda." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || !body.date) {
      return NextResponse.json(
        { success: false, error: "Título e Data são obrigatórios." },
        { status: 400 }
      );
    }

    const event = await createEvent({
      title: body.title.trim(),
      date: body.date,
      start_time: body.start_time || null,
      end_time: body.end_time || null,
      type: body.type || "MEETING",
      recurrence: body.recurrence || "NONE",
      recurrence_count: body.recurrence_count ? Number(body.recurrence_count) : undefined,
      recurrence_until: body.recurrence_until || null,
      business_id: body.business_id || null,
    });

    return NextResponse.json({ success: true, data: event }, { status: 201 });
  } catch (error) {
    console.error("POST /api/events error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao criar evento." },
      { status: 500 }
    );
  }
}
