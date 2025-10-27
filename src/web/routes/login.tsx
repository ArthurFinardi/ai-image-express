import { loadAuthFeature } from "../features/auth/index.ts";
import type { Handlers } from "$fresh/server.ts";
import { createAuthRepository } from "../features/auth/data/repository/auth.repository.ts";
import { AuthService } from "../features/auth/domain/services/auth.service.impl.ts";
import { makeSessionCookies } from "../../core/infra/auth/session.server.ts";
import { getAnonAuthClient } from "../../core/infra/auth/supabase.auth.client.ts";
import { syncUserOnLogin } from "../../core/infra/integrations/user/user.sync.ts";

/**
 * Rota publica de login acessivel em `/login`.
 */
export default async function LoginRoute() {
  const { LoginPage, vm } = await loadAuthFeature();
  return <LoginPage {...vm} />;
}

export const handler: Handlers = {
  async POST(req) {
    try {
      const body = await req.json().catch(() => ({}));
      const action = String(body?.action ?? "");
      const repo = createAuthRepository();
      const service = new AuthService(repo);

      if (action === "check-email") {
        const email = String(body?.email ?? "");
        const exists = await service.checkEmailExists(email);
        return new Response(JSON.stringify({ exists }), {
          headers: { "content-type": "application/json" },
        });
      }

      if (action === "sign-in") {
        const email = String(body?.email ?? "");
        const password = String(body?.password ?? "");
        const session = await service.signIn({ email, password });
        // upsert user on every successful login
        try {
          await syncUserOnLogin(email);
        } catch (_) { /* noop */ }
        const headers = new Headers({ "content-type": "application/json" });
        for (const c of makeSessionCookies(session)) {
          headers.append("set-cookie", c);
        }
        return new Response(JSON.stringify({ ok: true }), { headers });
      }

      if (action === "sign-up") {
        const email = String(body?.email ?? "");
        const password = String(body?.password ?? "");
        const result = await service.signUp({ email, password });
        if ("next" in result) {
          return new Response(JSON.stringify({ next: result.next }), {
            headers: { "content-type": "application/json" },
          });
        }
        // Caso signUp retorne sessão (confirm email desativado), já seta cookies.
        try {
          await syncUserOnLogin(email);
        } catch (_) { /* noop */ }
        const headers = new Headers({ "content-type": "application/json" });
        for (const c of makeSessionCookies(result)) {
          headers.append("set-cookie", c);
        }
        return new Response(JSON.stringify({ ok: true }), { headers });
      }

      if (action === "verify-otp") {
        const email = String(body?.email ?? "");
        const token = String(body?.token ?? "");
        const session = await service.verifyOtp(email, token);
        try {
          await syncUserOnLogin(email);
        } catch (_) { /* noop */ }
        const headers = new Headers({ "content-type": "application/json" });
        for (const c of makeSessionCookies(session)) {
          headers.append("set-cookie", c);
        }
        return new Response(JSON.stringify({ ok: true }), { headers });
      }

      if (action === "set-session") {
        const access = String(body?.access_token ?? "");
        const refresh = String(body?.refresh_token ?? "");
        const expires_at = body?.expires_at != null
          ? Number(body.expires_at)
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
        } catch (_) { /* noop */ }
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
      }

      return new Response(JSON.stringify({ error: "Ação inválida" }), {
        status: 400,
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
