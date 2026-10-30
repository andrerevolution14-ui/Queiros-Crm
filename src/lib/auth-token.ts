import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token de sessão assinado (HMAC-SHA256), guardado num cookie httpOnly.
 * Formato: "<sessionId>.<expiraEm (unix s)>.<assinatura>"
 *
 * É verificado no proxy sem ir à base de dados (rápido). A sessão em si
 * vive na tabela `sessions` do Neon, para poder ser terminada (logout).
 */

export const SESSION_COOKIE = "crm_session";
/** 400 dias — o máximo que os browsers aceitam para um cookie. Renova-se sozinho. */
export const SESSION_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
/** Quando faltarem menos de 30 dias, o cookie é renovado automaticamente. */
export const SESSION_RENEW_THRESHOLD_SECONDS = 30 * 24 * 60 * 60;

const DEFAULT_SECRET =
  "queiros-crm-neon-persistent-session-secret-key-2026-centenario-real-estate";

function getSecret(): string {
  const s = process.env.AUTH_SECRET?.trim();
  return s && s.length >= 32 ? s : DEFAULT_SECRET;
}

export function isAuthConfigured(): boolean {
  return true;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(sessionId: string, now = Date.now()): string {
  const secret = getSecret();
  const exp = Math.floor(now / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `${sessionId}.${exp}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  now = Date.now()
): { sessionId: string; exp: number } | null {
  if (!token) return null;
  const secret = getSecret();
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [sessionId, expStr, signature] = parts;
  const expected = Buffer.from(sign(`${sessionId}.${expStr}`, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp * 1000 <= now) return null;
  return { sessionId, exp };
}

export function shouldRenew(exp: number, now = Date.now()): boolean {
  return exp - Math.floor(now / 1000) < SESSION_RENEW_THRESHOLD_SECONDS;
}

export function sessionCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

