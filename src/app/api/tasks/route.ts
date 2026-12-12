import { NextRequest, NextResponse } from "next/server";
import { getTasks, createTask } from "@/lib/db-service";
import { Priority, TaskStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const business_id = searchParams.get("business_id") || undefined;
    const status = (searchParams.get("status") as TaskStatus) || undefined;

    const tasks = await getTasks({ business_id, status });
    return NextResponse.json({ success: true, data: tasks });
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json(
      { success: false, error: "Falha ao carregar tarefas." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
      return NextResponse.json(
        { success: false, error: "O título da tarefa é obrigatório." },
        { status: 400 }
      );
    }

    const priority: Priority = ["URGENT", "HIGH", "MEDIUM", "LOW"].includes(body.priority)
      ? body.priority
      : "MEDIUM";

    const status: TaskStatus = ["TODO", "IN_PROGRESS", "DONE"].includes(body.status)
      ? body.status
      : "TODO";

    const task = await createTask({
      title: body.title.trim(),
      description: body.description?.trim() || null,
      priority,
      status,
      due_date: body.due_date || null,
      business_id: body.business_id || null,
      parent_id: typeof body.parent_id === "string" && body.parent_id ? body.parent_id : null,
      waiting_for: typeof body.waiting_for === "string" ? body.waiting_for : null,
      waiting_since: typeof body.waiting_since === "string" ? body.waiting_since : null,
      situation_id: typeof body.situation_id === "string" && body.situation_id ? body.situation_id : null,
    });

    return NextResponse.json({ success: true, data: task }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao criar nova tarefa." },
      { status: 500 }
    );
  }
}
