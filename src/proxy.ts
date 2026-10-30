import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
  shouldRenew,
  verifySessionToken,
} from "@/lib/auth-token";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const verified = verifySessionToken(token);

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    if (verified) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!verified) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, error: "Sessão expirada ou não autenticada." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", `${pathname}${search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();

  // Renova automaticamente o cookie de 400 dias se faltar menos de 30 dias
  if (shouldRenew(verified.exp)) {
    const isSecure =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(verified.sessionId),
      sessionCookieOptions(isSecure)
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|logo\\.png|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

