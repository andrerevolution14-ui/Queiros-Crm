import { NextRequest, NextResponse } from "next/server";
import { getFutureDeals, createFutureDeal } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const business_id = searchParams.get("business_id") || undefined;
    const year = searchParams.get("year") ? parseInt(searchParams.get("year")!, 10) : undefined;
    const month = searchParams.get("month") ? parseInt(searchParams.get("month")!, 10) : undefined;

    const deals = await getFutureDeals({ business_id, year, month });
    return NextResponse.json({ success: true, data: deals });
  } catch (error) {
    console.error("GET /api/future-deals error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao carregar lucros vindouros." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || body.amount === undefined || !body.date) {
      return NextResponse.json(
        { success: false, error: "Título, Montante e Data são obrigatórios." },
        { status: 400 }
      );
    }

    const deal = await createFutureDeal({
      title: body.title,
      description: body.description || null,
      amount: Number(body.amount),
      date: body.date,
      type: body.type || "SALE",
      status: body.status || "COMPLETED",
      business_id: body.business_id || null,
    });

    return NextResponse.json({ success: true, data: deal }, { status: 201 });
  } catch (error) {
    console.error("POST /api/future-deals error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao registar lucro vindouro." },
      { status: 500 }
    );
  }
}
