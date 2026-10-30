import { NextRequest, NextResponse } from "next/server";
import { revokeSession } from "@/lib/auth-service";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const verified = verifySessionToken(token);

    if (verified) {
      await revokeSession(verified.sessionId);
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  } catch (error) {
    console.error("POST /api/auth/logout error:", error);
    const response = NextResponse.json({ success: true });
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }
}

