import { PrismaClient } from "@prisma/client";

const DEFAULT_DATABASE_URL =
  "postgresql://neondb_owner:npg_JtZdE7fHM5Uz@ep-plain-pond-b11twg41-pooler.c-5.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

function getSanitizedDatabaseUrl(): string {
  let url = process.env.DATABASE_URL?.trim() || DEFAULT_DATABASE_URL;
  // channel_binding causes 10054 connection drops with Neon PgBouncer pooler
  url = url
    .replace("&channel_binding=require", "")
    .replace("?channel_binding=require&", "?")
    .replace("?channel_binding=require", "");
  if (!url.includes("connect_timeout")) {
    url += (url.includes("?") ? "&" : "?") + "connect_timeout=15";
  }
  return url;
}

const activeDbUrl = getSanitizedDatabaseUrl();
process.env.DATABASE_URL = activeDbUrl;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: activeDbUrl,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Helper: retry Prisma queries on connection closed errors (Neon serverless idle drops)
export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 500
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (e: any) {
      lastError = e;
      const msg = e?.message ?? "";
      // Retry on connection closed / pooling errors
      if (
        msg.includes("Closed") ||
        msg.includes("Connection") ||
        msg.includes("ECONNRESET") ||
        msg.includes("timeout") ||
        msg.includes("socket")
      ) {
        console.warn(`Prisma retry ${i + 1}/${retries}:`, msg);
        if (i < retries - 1) {
          await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
          // Force reconnect
          try { await prisma.$disconnect(); } catch {}
          try { await prisma.$connect(); } catch {}
        }
        continue;
      }
      throw e; // Non-connection error, throw immediately
    }
  }
  throw lastError;
}
