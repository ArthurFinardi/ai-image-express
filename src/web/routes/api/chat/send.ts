import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";
// import kept for reference to previous repository approach (now proxied to API)

const b64 = (s: string) => {
  try {
    return btoa(s);
  } catch {
    return s;
  }
};

const getIp = (req: Request): string | undefined => {
  const h = req.headers;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip") || undefined;
};

// Cookies helpers
const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const [k, v] = part.split("=");
    if (k && v) out[k.trim()] = decodeURIComponent(v.trim());
  }
  return out;
};

// cookies são definidos diretamente no response ao final do envio

export const handler: Handlers = {
  async POST(req) {
    try {
      // Identifica usuário autenticado (se houver)
      const authUser = await getUserFromRequest(req);
      const userId = authUser?.id ?? null;

      const bodyJson = await req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const content = String(bodyJson?.content ?? "");
      const payloadConversationId = bodyJson?.conversationId
        ? String(bodyJson.conversationId)
        : undefined;
      const forceNew = Boolean(bodyJson?.newConversation);
      console.log("[chat/send] incoming payload", {
        contentPreview: typeof content === "string"
          ? content.slice(0, 80)
          : String(content),
        contentLength: typeof content === "string" ? content.length : undefined,
      });
      if (!content || typeof content !== "string") {
        return new Response(JSON.stringify({ error: "Conteúdo inválido" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      // Configs da API (Edge Functions)
      const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
      const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
      const reqAuth = req.headers.get("authorization") ?? undefined;
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
      // Fallback chain: SUPABASE_API_AUTHORIZATION -> req Authorization -> Bearer ${SUPABASE_ANON_KEY}
      const chosenAuth = envAuth || reqAuth ||
        (anonKey ? `Bearer ${anonKey}` : undefined);
      console.log("[chat/send] env", {
        baseUrl,
        hasEnvAuthorization: Boolean(envAuth),
        hasReqAuthorization: Boolean(reqAuth),
        hasAnonKey: Boolean(anonKey),
        chosenAuthSource: envAuth
          ? "env"
          : reqAuth
          ? "request"
          : anonKey
          ? "anon"
          : "none",
      });
      if (!baseUrl || !chosenAuth) {
        return new Response(JSON.stringify({ error: "Configuração ausente" }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }

      const headers = {
        "authorization": chosenAuth,
        "content-type": "application/json",
      } as const;

      // chat não consulta mais a API de users; usa apenas auth

      const cookies = parseCookies(req);
      let anonChatId = cookies["chat_aid"];
      if (!anonChatId) {
        // fallback: gera a partir de ip|ua (estável por sessão)
        const ip = getIp(req) ?? "unknown";
        const ua = req.headers.get("user-agent") ?? "";
        anonChatId = b64(`${ip}|${ua}`);
      }

      // conversa atual: se forcado novo, ignora cookie/payload; senao, payload -> cookie
      let conversationId = forceNew
        ? undefined
        : (payloadConversationId || cookies["chat_cid"]);
      console.log("[chat/send] cookies", {
        hadAnonChatIdCookie: Boolean(cookies["chat_aid"]),
        hadConversationIdCookie: Boolean(cookies["chat_cid"]),
        computedAnonChatId: anonChatId,
        existingConversationId: conversationId,
        userId,
      });

      // Resolve o usuário interno (tabela users) pelo e-mail da sessão
      let internalUserId: string | null = null;
      try {
        const email = authUser?.email ?? undefined;
        if (email) {
          const q = new URLSearchParams({ email });
          const r = await fetch(`${baseUrl}/user/by-email?${q}`, {
            headers: {
              authorization: chosenAuth,
              "content-type": "application/json",
            },
          });
          if (r.ok) {
            const u = await r.json();
            internalUserId = String(u.id ?? "");
          }
        }
      } catch (_e) {
        internalUserId = null;
      }

      // Abre/recupera conversa, se necessário
      const cookiesToSet: Array<
        { name: string; value: string; maxAge?: number }
      > = [];
      if (!conversationId) {
        console.log("[chat/send] opening conversation", {
          url: `${baseUrl}/chat_message/conversations`,
          body: internalUserId
            ? { userId: internalUserId, channel: "web" }
            : { anonChatId, channel: "web" },
        });
        const resConv = await fetch(`${baseUrl}/chat_message/conversations`, {
          method: "POST",
          headers,
          body: JSON.stringify(
            internalUserId
              ? { userId: internalUserId, channel: "web", forceNew }
              : { anonChatId, channel: "web", forceNew },
          ),
        });
        const data = await resConv.json().catch(() => ({}));
        console.log("[chat/send] open conversation response", {
          status: resConv.status,
          ok: resConv.ok,
          body: data,
        });
        if (!resConv.ok) {
          return new Response(
            JSON.stringify({
              error: String(
                data?.message || data?.error || "Falha ao abrir conversa",
              ),
            }),
            {
              status: 502,
              headers: { "content-type": "application/json" },
            },
          );
        }
        conversationId = String(data?.id ?? data?.conversation?.id ?? "");
        if (conversationId && internalUserId) {
          // Apenas para conversas vinculadas ao usuário persistimos o cookie de conversa
          cookiesToSet.push({
            name: "chat_cid",
            value: conversationId,
            maxAge: 60 * 60 * 24 * 30,
          });
        }
        if (!cookies["chat_aid"]) {
          cookiesToSet.push({
            name: "chat_aid",
            value: anonChatId,
            maxAge: 60 * 60 * 24 * 30,
          });
        }
      }

      if (!conversationId) {
        return new Response(
          JSON.stringify({ error: "Conversa indisponível" }),
          {
            status: 500,
            headers: { "content-type": "application/json" },
          },
        );
      }

      // Envia mensagem para a conversa
      console.log("[chat/send] sending message", {
        url: `${baseUrl}/chat_message/conversations/${conversationId}/messages`,
        conversationId,
        anonChatId,
        userId,
        contentPreview: content.slice(0, 80),
      });
      const resMsg = await fetch(
        `${baseUrl}/chat_message/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            senderRole: "user",
            senderId: internalUserId ?? null,
            content,
            contentType: "text",
          }),
        },
      );
      const dataMsg = await resMsg.json().catch(() => ({}));
      console.log("[chat/send] send message response", {
        status: resMsg.status,
        ok: resMsg.ok,
        body: dataMsg,
      });
      if (!resMsg.ok) {
        return new Response(
          JSON.stringify({
            error: String(
              dataMsg?.message || dataMsg?.error || "Falha ao enviar",
            ),
          }),
          {
            status: 502,
            headers: { "content-type": "application/json" },
          },
        );
      }

      const okRes = new Response(
        JSON.stringify({
          ok: true,
          conversationId,
          user: { content },
          assistant: null,
        }),
        { headers: { "content-type": "application/json" } },
      );
      if (cookiesToSet.length > 0) {
        // Define cookies acessíveis ao cliente (sem HttpOnly) para permitir limpeza ao sair
        const headers = new Headers(okRes.headers);
        for (const c of cookiesToSet) {
          const parts = [
            `${c.name}=${encodeURIComponent(c.value)}`,
            "Path=/",
            "SameSite=Lax",
            c.maxAge ? `Max-Age=${c.maxAge}` : undefined,
          ].filter(Boolean) as string[];
          headers.append("set-cookie", parts.join("; "));
        }
        return new Response(okRes.body, { status: okRes.status, headers });
      }
      return okRes;
    } catch (err) {
      console.error("[chat/send] unexpected error", err);
      const message = err instanceof Error ? err.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatSend() {
  return null;
}
