import { NextRequest, NextResponse } from "next/server";
import { getGoals, createGoal } from "@/lib/db-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const quarter = searchParams.get("quarter") || undefined;
    const business_id = searchParams.get("business_id") || undefined;

    const goals = await getGoals({ quarter, business_id });
    return NextResponse.json({ success: true, data: goals });
  } catch (error) {
    console.error("GET /api/goals error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao carregar objetivos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || !body.quarter) {
      return NextResponse.json(
        { success: false, error: "Título e Trimestre são obrigatórios." },
        { status: 400 }
      );
    }

    const goal = await createGoal({
      title: body.title,
      description: body.description || null,
      quarter: body.quarter,
      target_value: body.target_value ? Number(body.target_value) : null,
      current_value: body.current_value ? Number(body.current_value) : null,
      unit: body.unit || null,
      business_id: body.business_id || null,
    });

    return NextResponse.json({ success: true, data: goal }, { status: 201 });
  } catch (error) {
    console.error("POST /api/goals error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao criar objetivo." },
      { status: 500 }
    );
  }
}
