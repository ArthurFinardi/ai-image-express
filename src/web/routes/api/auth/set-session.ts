import type { Handlers } from "$fresh/server.ts";
import { getAnonAuthClient } from "../../../../core/infra/auth/supabase.auth.client.ts";
import { makeSessionCookies } from "../../../../core/infra/auth/session.server.ts";
import { syncUserOnLogin } from "../../../../core/infra/integrations/user/user.sync.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const access = String(
        (body as Record<string, unknown>).access_token ?? "",
      );
      const refresh = String(
        (body as Record<string, unknown>).refresh_token ?? "",
      );
      const expires_at = (body as Record<string, unknown>).expires_at != null
        ? Number((body as Record<string, unknown>).expires_at)
        : undefined;
      if (!access || !refresh) {
        return new Response(JSON.stringify({ error: "Tokens ausentes" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const client = getAnonAuthClient();
      const { data, error } = await client.auth.getUser(access);
      if (error || !data.user) {
        return new Response(JSON.stringify({ error: "Token inválido" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const headers = new Headers({ "content-type": "application/json" });
      try {
        const email = data.user.email ?? "";
        if (email) await syncUserOnLogin(String(email));
      } catch { /* noop */ }
      for (
        const c of makeSessionCookies({
          access_token: access,
          refresh_token: refresh,
          expires_at,
        })
      ) {
        headers.append("set-cookie", c);
      }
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

export default function ApiAuthSetSession() {
  return null;
}
