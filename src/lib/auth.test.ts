import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { createSessionToken, verifySessionToken, shouldRenew } from "./auth-token";

describe("password & auth-token", () => {
  it("gera hash scrypt e valida corretamente a palavra-passe", async () => {
    const hash = await hashPassword("andre101");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("andre101", hash)).toBe(true);
    expect(await verifyPassword("errada", hash)).toBe(false);
  });

  it("cria e verifica token de sessão assinado", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken("sess_123", now);
    const verified = verifySessionToken(token, now);
    expect(verified?.sessionId).toBe("sess_123");
    expect(shouldRenew(verified!.exp, now)).toBe(false);

    // Token adulterado é rejeitado
    expect(verifySessionToken(`${token}x`, now)).toBeNull();
  });
});

