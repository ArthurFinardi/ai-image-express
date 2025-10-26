import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";

const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const [k, v] = part.split("=");
    if (k && v) out[k.trim()] = decodeURIComponent(v.trim());
  }
  return out;
};

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const cookies = parseCookies(req);
    const _anonChatId = cookies["chat_aid"] ?? undefined;
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    const url = new URL(req.url);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const qp = new URLSearchParams();
    // logs de debug de entrada
    console.log("[chat/conversations] incoming", {
      path: url.pathname + url.search,
      limit,
      hasSession: Boolean(user),
      sessionEmail: user?.email ?? null,
      hasAnonChatCookie: Boolean(_anonChatId),
      env: {
        hasBaseUrl: Boolean(baseUrl),
        hasEnvAuthorization: Boolean(envAuth),
        hasReqAuthorization: Boolean(reqAuth),
        hasAnonKey: Boolean(anonKey),
      },
    });
    // Resolve usuário interno (users) por e-mail
    let internalUserId: string | null = null;
    try {
      const email = user?.email ?? undefined;
      if (email) {
        console.log("[chat/conversations] resolving user by email", { email });
        const r = await fetch(
          `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
          {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          },
        );
        const body = await r.json().catch(() => ({}));
        internalUserId = r.ok && body?.id ? String(body.id) : null;
        console.log("[chat/conversations] user lookup", {
          status: r.status,
          ok: r.ok,
          resolvedUserId: internalUserId,
        });
      }
    } catch (_e) {
      internalUserId = null;
    }
    qp.set("limit", String(limit));
    const _headers = {
      authorization: chosenAuth,
      "content-type": "application/json",
    } as const;
    if (!internalUserId) {
      // usuário não autenticado: não lista conversas (sidebar nem aparece)
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    // Prefer PostgREST direto para evitar erro 400 da função remota
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const restAuth = serviceKey || anon;
    if (!supabaseUrl || !restAuth) {
      console.log("[chat/conversations] missing SUPABASE_URL or keys for REST");
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    rest.searchParams.set("select", "*");
    rest.searchParams.set("created_by_user_id", `eq.${internalUserId}`);
    rest.searchParams.set("active", "eq.true");
    const archivedParam = url.searchParams.get("archived");
    const archivedFlag = archivedParam === null
      ? false
      : (archivedParam === "true");
    rest.searchParams.set("archived", `eq.${archivedFlag}`);
    rest.searchParams.append("order", "pinned.desc");
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
    rest.searchParams.set("limit", String(limit));
    const r = await fetch(rest, {
      headers: {
        apikey: restAuth,
        authorization: `Bearer ${restAuth}`,
        accept: "application/json",
      },
    });
    let d = await r.json().catch(() => []);
    console.log("[chat/conversations] REST response", {
      status: r.status,
      ok: r.ok,
    });
    if (!r.ok) {
      // Fallback para ambientes sem as colunas novas (active/archived/pinned)
      const rest2 = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
      rest2.searchParams.set("select", "*");
      rest2.searchParams.set("created_by_user_id", `eq.${internalUserId}`);
      rest2.searchParams.append("order", "last_message_at.desc.nullsfirst");
      rest2.searchParams.append("order", "created_at.desc");
      rest2.searchParams.set("limit", String(limit));
      const r2 = await fetch(rest2, {
        headers: {
          apikey: restAuth,
          authorization: `Bearer ${restAuth}`,
          accept: "application/json",
        },
      });
      d = await r2.json().catch(() => []);
      console.log("[chat/conversations] Fallback REST response", {
        status: r2.status,
        ok: r2.ok,
      });
    }
    return new Response(JSON.stringify(Array.isArray(d) ? d : []), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
  async DELETE(req) {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const user = await getUserFromRequest(req);
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    // Resolve usuário interno (users) por e-mail
    let internalUserId: string | null = null;
    try {
      const email = user?.email ?? undefined;
      if (email) {
        const r = await fetch(
          `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
          {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          },
        );
        const body = await r.json().catch(() => ({}));
        internalUserId = r.ok && body?.id ? String(body.id) : null;
      }
    } catch (_e) {
      internalUserId = null;
    }
    if (!internalUserId) {
      return new Response(JSON.stringify({ error: "Não autenticado" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
    }

    // Exclui pelo REST do Supabase, garantindo escopo do usuário
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    if (!supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: "Configuração REST ausente" }),
        {
          status: 500,
          headers: { "content-type": "application/json" },
        },
      );
    }
    const rest = new URL(
      `${supabaseUrl}/rest/v1/chat_conversations?id=eq.${
        encodeURIComponent(id)
      }&created_by_user_id=eq.${encodeURIComponent(internalUserId)}`,
    );
    const r = await fetch(rest, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
        "content-type": "application/json",
        Prefer: "return=representation",
      } as unknown as HeadersInit,
      body: JSON.stringify({ active: false }),
    });
    const body = await r.json().catch(() => []);
    if (!r.ok) {
      return new Response(JSON.stringify({ error: "Falha ao excluir" }), {
        status: 502,
        headers: { "content-type": "application/json" },
      });
    }
    const deleted = Array.isArray(body) ? body : [];
    if (deleted.length === 0) {
      return new Response(
        JSON.stringify({ error: "Conversa não encontrada" }),
        {
          status: 404,
          headers: { "content-type": "application/json" },
        },
      );
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
  async PATCH(req) {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const user = await getUserFromRequest(req);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    if (!supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: "Configuração REST ausente" }),
        {
          status: 500,
          headers: { "content-type": "application/json" },
        },
      );
    }
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const payload: Record<string, unknown> = {};
    if ("title" in body) payload.title = body.title ?? null;
    if ("pinned" in body) payload.pinned = Boolean(body.pinned);
    if ("archived" in body) payload.archived = Boolean(body.archived);
    if ("active" in body) payload.active = Boolean(body.active);
    // Resolve o ID interno do usuário (tabela users) a partir do e-mail da sessão,
    // igual ao GET para manter consistência do filtro created_by_user_id.
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    let internalUserId: string | null = null;
    try {
      const email = user?.email ?? undefined;
      if (email && baseUrl && chosenAuth) {
        const r = await fetch(
          `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
          {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          },
        );
        const d = await r.json().catch(() => ({}));
        internalUserId = r.ok && d?.id ? String(d.id) : null;
      }
    } catch {
      internalUserId = null;
    }
    const rest = new URL(
      `${supabaseUrl}/rest/v1/chat_conversations?id=eq.${
        encodeURIComponent(id)
      }${
        internalUserId
          ? `&created_by_user_id=eq.${encodeURIComponent(internalUserId)}`
          : ""
      }`,
    );
    const r = await fetch(rest, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
        "content-type": "application/json",
        Prefer: "return=representation",
      } as unknown as HeadersInit,
      body: JSON.stringify(payload),
    });
    const d = await r.json().catch(() => []);
    if (!r.ok) {
      return new Response(JSON.stringify({ error: "Falha ao atualizar" }), {
        status: 502,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(JSON.stringify(Array.isArray(d) ? d[0] : d), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiChatConversations() {
  return null;
}
