import type { Handlers } from "$fresh/server.ts";
import { createAuthRepository } from "../../../features/auth/data/repository/auth.repository.ts";
import { AuthService } from "../../../features/auth/domain/services/auth.service.impl.ts";
import { makeSessionCookies } from "../../../../core/infra/auth/session.server.ts";
import { syncUserOnLogin } from "../../../../core/infra/integrations/user/user.sync.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const email = String((body as Record<string, unknown>).email ?? "");
      const password = String((body as Record<string, unknown>).password ?? "");
      const repo = createAuthRepository();
      const service = new AuthService(repo);
      const result = await service.signUp({ email, password });
      if ("next" in (result as Record<string, unknown>)) {
        return new Response(
          JSON.stringify({ next: (result as { next: string }).next }),
          {
            headers: { "content-type": "application/json" },
          },
        );
      }
      try {
        if (email) await syncUserOnLogin(email);
      } catch { /* noop */ }
      const headers = new Headers({ "content-type": "application/json" });
      for (
        const c of makeSessionCookies(
          result as {
            access_token: string;
            refresh_token: string;
            expires_at?: number;
          },
        )
      ) headers.append("set-cookie", c);
      return new Response(JSON.stringify({ ok: true }), { headers });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAuthSignUp() {
  return null;
}
