import type { Handlers } from "$fresh/server.ts";
import { createAuthRepository } from "../../../features/auth/data/repository/auth.repository.ts";
import { AuthService } from "../../../features/auth/domain/services/auth.service.impl.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const email = String((body as Record<string, unknown>).email ?? "");
      const repo = createAuthRepository();
      const service = new AuthService(repo);
      const exists = await service.checkEmailExists(email);
      return new Response(JSON.stringify({ exists }), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAuthCheckEmail() {
  return null;
}
