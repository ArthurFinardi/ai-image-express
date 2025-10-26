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
    // Busca unificada (q) com as mesmas regras do admin
    const q = (url.searchParams.get("q") ?? "").trim();
    if (q) {
      const raw = q.trim();
      const lower = raw.toLowerCase();

      const setOrRange = (ranges: Array<{ start: Date; end: Date }>) => {
        const iso = (x: Date) => x.toISOString();
        const parts: string[] = [];
        for (const r of ranges) {
          parts.push(
            `and(created_at.gte.${iso(r.start)},created_at.lt.${iso(r.end)})`,
          );
          parts.push(
            `and(last_message_at.gte.${iso(r.start)},last_message_at.lt.${
              iso(r.end)
            })`,
          );
        }
        if (parts.length > 0) {
          rest.searchParams.set("or", `(${parts.join(",")})`);
        }
      };

      const monthNames: Record<string, number> = {
        "janeiro": 0,
        "fevereiro": 1,
        "marco": 2,
        "março": 2,
        "abril": 3,
        "maio": 4,
        "junho": 5,
        "julho": 6,
        "agosto": 7,
        "setembro": 8,
        "outubro": 9,
        "novembro": 10,
        "dezembro": 11,
      };
      const now = new Date();
      const currentYear = now.getUTCFullYear();
      const buildDayRange = (y: number, m: number, d: number) => ({
        start: new Date(Date.UTC(y, m, d)),
        end: new Date(Date.UTC(y, m, d + 1)),
      });
      const buildMonthRange = (y: number, m: number) => ({
        start: new Date(Date.UTC(y, m, 1)),
        end: new Date(Date.UTC(y, m + 1, 1)),
      });
      const buildYearRange = (y: number) => ({
        start: new Date(Date.UTC(y, 0, 1)),
        end: new Date(Date.UTC(y + 1, 0, 1)),
      });

      const emailPref = raw.startsWith("@");
      const emailContainsAt = raw.includes("@");
      const tagPref = raw.startsWith("#");
      const titlePref = raw.startsWith("$");

      if (emailPref || emailContainsAt) {
        // No contexto público, created_by_user_id já é o do usuário logado,
        // portanto o filtro por e-mail terá pouco efeito prático. Mantemos para compatibilidade.
        const emailLike = (emailPref ? raw.slice(1) : raw).trim();
        if (emailLike) {
          // Apenas título/tags não se aplicam aqui; seguimos em frente sem alterar id
          // (opção: poderíamos validar se o email atual bate com o filtro, mas é redundante).
        }
      } else if (tagPref) {
        const tagsRaw = raw.slice(1).trim();
        const tags = tagsRaw.split(/[\s,]+/).map((t) => t.trim()).filter(
          Boolean,
        );
        if (tags.length > 0) {
          rest.searchParams.set("tags", `ov.{${tags.join(",")}}`);
        }
      } else if (titlePref) {
        const titleLike = raw.slice(1).trim();
        if (titleLike) rest.searchParams.set("title", `ilike.*${titleLike}*`);
      } else {
        let handledDate = false;
        const m1 = lower.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?$/);
        if (m1) {
          const d = Number(m1[1]);
          const m = Number(m1[2]);
          const y = m1[3]
            ? Number(m1[3].length === 2 ? `20${m1[3]}` : m1[3])
            : currentYear;
          if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
            handledDate = true;
            setOrRange([buildDayRange(y, m - 1, d)]);
          }
        }
        if (!handledDate) {
          const md = lower.match(/^dd\s+(\d{1,2})$/);
          if (md) {
            const day = Number(md[1]);
            if (day >= 1 && day <= 31) {
              handledDate = true;
              const ranges: Array<{ start: Date; end: Date }> = [];
              for (let mm = 0; mm < 12; mm++) {
                const test = new Date(Date.UTC(currentYear, mm, day));
                if (test.getUTCDate() === day && test.getUTCMonth() === mm) {
                  ranges.push(buildDayRange(currentYear, mm, day));
                }
              }
              setOrRange(ranges);
            }
          }
        }
        if (!handledDate) {
          const mmatch = lower.match(/^mm\s+(\d{1,2})$/);
          if (mmatch) {
            const mm = Number(mmatch[1]);
            if (mm >= 1 && mm <= 12) {
              handledDate = true;
              setOrRange([buildMonthRange(currentYear, mm - 1)]);
            }
          }
        }
        if (!handledDate) {
          const ymatch = lower.match(/^yy\s+(\d{2,4})$/);
          if (ymatch) {
            let y = Number(ymatch[1]);
            if (y < 100) y = 2000 + y;
            handledDate = true;
            setOrRange([buildYearRange(y)]);
          }
        }
        if (!handledDate) {
          const m2 = lower.match(
            /^(janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)[,\s]+(\d{4})$/,
          );
          if (m2) {
            const monName = m2[1].normalize("NFD").replace(
              /[\u0300-\u036f]/g,
              "",
            );
            const y = Number(m2[2]);
            const mi = monthNames[monName];
            if (mi >= 0 && mi <= 11) {
              handledDate = true;
              setOrRange([buildMonthRange(y, mi)]);
            }
          }
        }
        if (!handledDate) {
          const text = raw.replace(/\s+/g, " ").trim();
          if (text) {
            try {
              const restMsg = new URL(
                `${supabaseUrl}/rest/v1/chat_conversation_messages`,
              );
              restMsg.searchParams.set("select", "conversation_id");
              restMsg.searchParams.set("content", `ilike.*${text}*`);
              restMsg.searchParams.append("order", "created_at.desc");
              restMsg.searchParams.set("limit", "500");
              const mr = await fetch(restMsg, {
                headers: {
                  apikey: restAuth,
                  authorization: `Bearer ${restAuth}`,
                  accept: "application/json",
                },
              });
              const md = await mr.json().catch(() => [] as unknown);
              const ids = Array.isArray(md)
                ? Array.from(
                  new Set(
                    (md as Array<Record<string, unknown>>)
                      .map((x) =>
                        x && typeof x === "object"
                          ? String(
                            (x as Record<string, unknown>)["conversation_id"],
                          )
                          : ""
                      )
                      .filter((v) => v && v !== ""),
                  ),
                )
                : [] as string[];
              if (ids.length > 0) {
                rest.searchParams.set("id", `in.(${ids.join(",")})`);
              } else {
                // Força lista vazia com id impossível
                rest.searchParams.set(
                  "id",
                  "eq.00000000-0000-0000-0000-000000000000",
                );
              }
            } catch {
              // fallback suave: título ou tags
              const v = text;
              rest.searchParams.set(
                "or",
                `(title.ilike.*${v}*,tags.ov.{${v}})`,
              );
            }
          }
        }
      }
    }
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
