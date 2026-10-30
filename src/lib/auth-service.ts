import { prisma, withRetry } from "./prisma";
import { hashPassword, verifyPassword } from "./password";

const DEFAULT_USERNAME = "andre";
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || "andre101";

let defaultUserChecked = false;

/**
 * Garante que o utilizador principal ("andre") existe na base de dados Neon.
 * Só é executado se ainda não existir nenhum utilizador com esse username.
 */
export async function ensureDefaultUser(): Promise<void> {
  if (defaultUserChecked) return;
  try {
    const existing = await withRetry(() =>
      prisma.user.findUnique({ where: { username: DEFAULT_USERNAME }, select: { id: true } })
    );
    if (!existing) {
      const password_hash = await hashPassword(DEFAULT_PASSWORD);
      await withRetry(() =>
        prisma.user.create({
          data: {
            username: DEFAULT_USERNAME,
            password_hash,
          },
        })
      );
    }
    defaultUserChecked = true;
  } catch (err) {
    console.error("Erro ao inicializar utilizador padrão:", err);
  }
}

export async function authenticateUser(
  usernameInput: string,
  passwordInput: string,
  userAgent?: string | null
): Promise<{ sessionId: string; username: string } | null> {
  const username = usernameInput.trim().toLowerCase();
  if (!username || !passwordInput) return null;

  await ensureDefaultUser();

  const user = await withRetry(() =>
    prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, password_hash: true },
    })
  );

  if (!user) return null;

  const isValid = await verifyPassword(passwordInput, user.password_hash);
  if (!isValid) return null;

  const session = await withRetry(() =>
    prisma.session.create({
      data: {
        user_id: user.id,
        user_agent: userAgent ? userAgent.slice(0, 255) : null,
      },
      select: { id: true },
    })
  );

  return { sessionId: session.id, username: user.username };
}

export async function revokeSession(sessionId: string): Promise<void> {
  try {
    await withRetry(() => prisma.session.deleteMany({ where: { id: sessionId } }));
  } catch (err) {
    console.error("Erro ao revogar sessão:", err);
  }
}

