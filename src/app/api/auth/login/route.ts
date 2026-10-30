import { NextRequest, NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth-service";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth-token";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username.trim() || !password) {
      return NextResponse.json(
        { success: false, error: "Introduza o utilizador e a palavra-passe." },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("user-agent");
    const result = await authenticateUser(username, password, userAgent);

    if (!result) {
      return NextResponse.json(
        { success: false, error: "Utilizador ou palavra-passe incorretos." },
        { status: 401 }
      );
    }

    const token = createSessionToken(result.sessionId);
    const isSecure =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    const response = NextResponse.json({
      success: true,
      data: { username: result.username },
    });

    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(isSecure));
    return response;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao iniciar sessão. Tente novamente." },
      { status: 500 }
    );
  }
}

