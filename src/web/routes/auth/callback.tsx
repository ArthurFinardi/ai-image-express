import type { Handlers } from "$fresh/server.ts";
import { getAnonAuthClient } from "../../../core/infra/auth/supabase.auth.client.ts";
import { syncUserOnLogin } from "../../../core/infra/integrations/user/user.sync.ts";
import { makeSessionCookies } from "../../../core/infra/auth/session.server.ts";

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
          const res = await fetch('/api/auth/set-session', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ access_token, refresh_token, expires_at }),
          });
          if (!res.ok) {
            globalThis.location.replace('/login');
            return;
          }
          try {
            const s = await fetch('/session', { credentials: 'include' });
            const data = await s.json().catch(() => ({}));
            const roles = (data?.user?.roles || []);
            globalThis.location.replace(Array.isArray(roles) && roles.includes('system') ? '/home' : '/chat');
          } catch (_) {
            globalThis.location.replace('/chat');
          }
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

      // Decide redirecionamento pelo perfil (system => /home; senão => /)
      try {
        const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
        const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
        const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
        const chosenAuth = envAuth ||
          (anonKey ? `Bearer ${anonKey}` : undefined);
        const email = data.user?.email ?? null;
        let goHome = false;
        if (baseUrl && chosenAuth && email) {
          try {
            const r = await fetch(
              `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
              { headers: { authorization: chosenAuth } },
            );
            const u = await r.json().catch(() => ({}));
            const roles = Array.isArray(u?.roles) ? u.roles as unknown[] : [];
            goHome = roles.map((x) => String(x)).includes("system");
          } catch (_) { /* noop */ }
        }
        const next = new URL(req.url);
        next.pathname = goHome ? "/home" : "/chat";
        headers.set("location", next.toString());
      } catch (_) {
        const next = new URL(req.url);
        next.pathname = "/";
        headers.set("location", next.toString());
      }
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
