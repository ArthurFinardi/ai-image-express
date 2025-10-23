import type { Handlers } from "$fresh/server.ts";
import { getAnonAuthClient } from "../../features/auth/data/infra/supabase.auth.client.ts";
import { syncUserOnLogin } from "../../features/auth/data/user.sync.ts";
import { makeSessionCookies } from "../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const error = url.searchParams.get("error");
    const errorDesc = url.searchParams.get("error_description");

    if (error) {
      const headers = new Headers({
        "content-type": "text/plain; charset=utf-8",
      });
      return new Response(`Erro de autenticação: ${errorDesc ?? error}`, {
        status: 400,
        headers,
      });
    }

    if (!code) {
      // Fallback para links que trazem tokens no fragmento (#access_token=...)
      const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Conectando...</title>
  </head>
  <body>
    <script>
      (async () => {
        try {
          const hash = globalThis.location.hash && globalThis.location.hash.startsWith('#')
            ? globalThis.location.hash.slice(1)
            : '';
          const params = new URLSearchParams(hash);
          const access_token = params.get('access_token');
          const refresh_token = params.get('refresh_token');
          const expires_at = params.get('expires_at');
          if (!access_token || !refresh_token) {
            globalThis.location.replace('/login');
            return;
          }
          const res = await fetch('/login', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ action: 'set-session', access_token, refresh_token, expires_at }),
          });
          if (!res.ok) {
            globalThis.location.replace('/login');
            return;
          }
          globalThis.location.replace('/home');
        } catch (_) {
          globalThis.location.replace('/login');
        }
      })();
    </script>
  </body>
</html>`;
      return new Response(html, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    try {
      const client = getAnonAuthClient();
      const { data, error: exError } = await client.auth.exchangeCodeForSession(
        code,
      );
      if (exError || !data.session) {
        const headers = new Headers({
          "content-type": "text/plain; charset=utf-8",
        });
        return new Response(
          `Falha ao criar sessão: ${exError?.message ?? "desconhecido"}`,
          { status: 400, headers },
        );
      }
      try {
        const email = data.user?.email ?? null;
        if (email) await syncUserOnLogin(email);
      } catch (_) { /* noop */ }
      const headers = new Headers();
      for (
        const c of makeSessionCookies({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
          expires_at: data.session.expires_at ?? undefined,
        })
      ) headers.append("set-cookie", c);

      // Redirect para /home autenticado
      const next = new URL(req.url);
      next.pathname = "/home";
      headers.set("location", next.toString());
      return new Response(null, { status: 307, headers });
    } catch (err) {
      const headers = new Headers({
        "content-type": "text/plain; charset=utf-8",
      });
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(`Erro inesperado: ${msg}`, { status: 500, headers });
    }
  },
};

export default function AuthCallback() {
  return null;
}
