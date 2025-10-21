import type { Handlers } from "$fresh/server.ts";
import { getAnonAuthClient } from "../../features/auth/data/infra/supabase.auth.client.ts";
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
      const headers = new Headers({
        "content-type": "text/plain; charset=utf-8",
      });
      return new Response("Código de autenticação ausente.", {
        status: 400,
        headers,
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
