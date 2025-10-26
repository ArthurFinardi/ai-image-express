import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    const url = new URL(req.url);
    const limit = Number(url.searchParams.get("limit") ?? 30);
    const archived = url.searchParams.get("archived") ?? "false";
    const status = url.searchParams.get("status") ?? undefined;
    const pinned = url.searchParams.get("pinned") ?? undefined;
    const assigned = url.searchParams.get("assigned") ?? undefined; // 'me' | 'none' | userId
    const userEmail = url.searchParams.get("userEmail") ?? undefined;
    const q = (url.searchParams.get("q") ?? undefined)?.trim(); // busca unificada

    // optional: resolve user by email
    let createdBy: string | undefined;
    if (userEmail) {
      const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
      const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
      const reqAuth = req.headers.get("authorization") ?? undefined;
      const chosenAuth = envAuth || reqAuth ||
        (anonKey ? `Bearer ${anonKey}` : undefined);
      if (baseUrl && chosenAuth) {
        try {
          const r = await fetch(
            `${baseUrl}/user/by-email?email=${encodeURIComponent(userEmail)}`,
            {
              headers: {
                authorization: chosenAuth,
                "content-type": "application/json",
              },
            },
          );
          const d = await r.json().catch(() => ({}));
          if (r.ok && d?.id) createdBy = String(d.id);
        } catch { /* noop */ }
      }
    }

    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    // Embed última mensagem (1) para cada conversa
    rest.searchParams.set(
      "select",
      "*,messages:chat_conversation_messages(content,created_at,sender_role)",
    );
    rest.searchParams.set("active", "eq.true");
    rest.searchParams.set("archived", `eq.${archived === "true"}`);
    if (status && ["open", "pending", "closed"].includes(status)) {
      rest.searchParams.set("status", `eq.${status}`);
    }
    if (pinned === "true" || pinned === "false") {
      rest.searchParams.set("pinned", `eq.${pinned}`);
    }
    if (createdBy) {
      rest.searchParams.set("created_by_user_id", `eq.${createdBy}`);
    }
    // assigned filter
    if (assigned) {
      if (assigned === "none") {
        rest.searchParams.set("assigned_agent_id", "is.null");
      } else if (assigned === "me") {
        // resolve internal id for current user by email
        const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
        const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
        const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
        const reqAuth = req.headers.get("authorization") ?? undefined;
        const chosenAuth = envAuth || reqAuth ||
          (anonKey ? `Bearer ${anonKey}` : undefined);
        let meId: string | null = null;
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
            meId = r.ok && d?.id ? String(d.id) : null;
          }
        } catch {
          meId = null;
        }
        if (meId) rest.searchParams.set("assigned_agent_id", `eq.${meId}`);
      } else {
        rest.searchParams.set("assigned_agent_id", `eq.${assigned}`);
      }
    }
    // Busca unificada (q) com regras:
    //  - @texto => e-mail (parcial ou exato)
    //  - #texto => tags
    //  - $texto => título do chat
    //  - 10/20 ou 10-20 => busca por dia e mês (ano corrente)
    //  - DD 20 => dia 20 (em todos os meses do ano corrente)
    //  - MM 10 => mês 10 do ano corrente
    //  - YY 2025 => ano 2025 inteiro
    //  - outubro, 2025 (ou "outubro 2025") => mês/ano por nome
    //  - texto livre => conteúdo da(s) mensagem(ns) (aproximação: qualquer mensagem contendo o texto)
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

      const buildDayRange = (y: number, m: number, d: number) => {
        const start = new Date(Date.UTC(y, m, d));
        const end = new Date(Date.UTC(y, m, d + 1));
        return { start, end };
      };
      const buildMonthRange = (y: number, m: number) => {
        const start = new Date(Date.UTC(y, m, 1));
        const end = new Date(Date.UTC(y, m + 1, 1));
        return { start, end };
      };
      const buildYearRange = (y: number) => {
        const start = new Date(Date.UTC(y, 0, 1));
        const end = new Date(Date.UTC(y + 1, 0, 1));
        return { start, end };
      };

      const emailPref = raw.startsWith("@");
      const emailContainsAt = raw.includes("@");
      const tagPref = raw.startsWith("#");
      const titlePref = raw.startsWith("$");

      // 1) @email (parcial ou completo)
      if (emailPref || emailContainsAt) {
        const emailLike = (emailPref ? raw.slice(1) : raw).trim();
        if (emailLike) {
          // Para e-mail completo, tenta resolver /by-email primeiro
          const looksFullEmail = /.+@.+\..+/.test(emailLike);
          let ids: string[] = [];
          if (looksFullEmail) {
            const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
            const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
            const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ??
              undefined;
            const reqAuth = req.headers.get("authorization") ?? undefined;
            const chosenAuth = envAuth || reqAuth ||
              (anonKey ? `Bearer ${anonKey}` : undefined);
            if (baseUrl && chosenAuth) {
              try {
                const r = await fetch(
                  `${baseUrl}/user/by-email?email=${
                    encodeURIComponent(emailLike)
                  }`,
                  {
                    headers: {
                      authorization: chosenAuth,
                      "content-type": "application/json",
                    },
                  },
                );
                const d = await r.json().catch(() => ({}));
                if (r.ok && d?.id) ids.push(String(d.id));
              } catch { /* noop */ }
            }
          }

          // Se não achou via /by-email, busca parcial via REST em users
          if (ids.length === 0) {
            try {
              const restUsers = new URL(`${supabaseUrl}/rest/v1/users`);
              restUsers.searchParams.set("select", "id,email");
              restUsers.searchParams.set("email", `ilike.*${emailLike}*`);
              restUsers.searchParams.set("limit", "200");
              const ur = await fetch(restUsers, {
                headers: {
                  apikey: serviceKey,
                  authorization: `Bearer ${serviceKey}`,
                  accept: "application/json",
                },
              });
              const ud = await ur.json().catch(() => [] as unknown);
              if (Array.isArray(ud)) {
                ids = (ud as Array<Record<string, unknown>>)
                  .map((u) =>
                    u && typeof u === "object"
                      ? String((u as Record<string, unknown>)["id"])
                      : ""
                  )
                  .filter((v) => v && v !== "");
              }
            } catch { /* noop */ }
          }

          if (ids.length > 0) {
            rest.searchParams.set(
              "created_by_user_id",
              `in.(${ids.join(",")})`,
            );
          } else {
            // Sem correspondência: força retorno vazio usando uma condição impossível
            rest.searchParams.set(
              "id",
              "eq.00000000-0000-0000-0000-000000000000",
            );
          }
        }
        // 2) #tags (suporta múltiplas separadas por espaço ou vírgula)
      } else if (tagPref) {
        const tagsRaw = raw.slice(1).trim();
        const tags = tagsRaw.split(/[\s,]+/).map((t) => t.trim()).filter(
          Boolean,
        );
        if (tags.length > 0) {
          // overlap: pelo menos uma das tags
          rest.searchParams.set("tags", `ov.{${tags.join(",")}}`);
        }
        // 3) $titulo
      } else if (titlePref) {
        const titleLike = raw.slice(1).trim();
        if (titleLike) rest.searchParams.set("title", `ilike.*${titleLike}*`);
      } else {
        // 4) Datas e formatos especiais
        let handledDate = false;

        // dd/mm[/yyyy] ou dd-mm[-yyyy]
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

        // DD 20
        if (!handledDate) {
          const md = lower.match(/^dd\s+(\d{1,2})$/);
          if (md) {
            const day = Number(md[1]);
            if (day >= 1 && day <= 31) {
              handledDate = true;
              const ranges: Array<{ start: Date; end: Date }> = [];
              for (let mm = 0; mm < 12; mm++) {
                // validação simples: ignora datas inválidas (ex.: 31/02)
                const test = new Date(Date.UTC(currentYear, mm, day));
                if (test.getUTCDate() === day && test.getUTCMonth() === mm) {
                  ranges.push(buildDayRange(currentYear, mm, day));
                }
              }
              setOrRange(ranges);
            }
          }
        }

        // MM 10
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

        // YY 2025
        if (!handledDate) {
          const ymatch = lower.match(/^yy\s+(\d{2,4})$/);
          if (ymatch) {
            let y = Number(ymatch[1]);
            if (y < 100) y = 2000 + y;
            handledDate = true;
            setOrRange([buildYearRange(y)]);
          }
        }

        // outubro, 2025 | outubro 2025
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

        // 5) Texto livre => buscar por conteúdo das mensagens (aproximação)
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
                  apikey: serviceKey,
                  authorization: `Bearer ${serviceKey}`,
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
                // Sem correspondência: forçamos retorno vazio com um id impossível
                rest.searchParams.set(
                  "id",
                  "eq.00000000-0000-0000-0000-000000000000",
                );
              }
            } catch {
              // fallback suave: tenta título ou tags se houve falha na consulta de mensagens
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
    // Ordenação das conversas (mais recentes primeiro), mantendo fixados no topo
    rest.searchParams.append("order", "pinned.desc");
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
    // Ordenação/limite do embed de mensagens: pegar a última
    rest.searchParams.set("messages.order", "created_at.desc");
    rest.searchParams.set("messages.limit", "1");
    rest.searchParams.set("limit", String(limit));
    const r = await fetch(rest, {
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
      },
    });
    const d = await r.json().catch(() => []);
    return new Response(JSON.stringify(Array.isArray(d) ? d : []), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  },
  async PATCH(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? undefined;
    if (!supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: "Configuração REST ausente" }),
        { status: 500, headers: { "content-type": "application/json" } },
      );
    }
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const payload: Record<string, unknown> = {};
    if ("title" in body) payload.title = body.title ?? null;
    if ("pinned" in body) payload.pinned = Boolean(body.pinned);
    if ("archived" in body) payload.archived = Boolean(body.archived);
    if ("active" in body) payload.active = Boolean(body.active);
    if (
      "status" in body &&
      ["open", "pending", "closed"].includes(String(body.status))
    ) {
      payload.status = body.status;
    }
    if ("tags" in body) {
      try {
        const tags = Array.isArray(body.tags)
          ? (body.tags as unknown[]).map((v) => String(v)).slice(0, 50)
          : [];
        payload.tags = tags;
      } catch { /* noop */ }
    }
    if ("assignedAgentId" in body) {
      payload.assigned_agent_id = body.assignedAgentId ?? null;
    }
    if ("assigned" in body) {
      const a = String(body.assigned ?? "");
      if (a === "none") payload.assigned_agent_id = null;
      else if (a === "me") {
        const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
        const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
        const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
        const reqAuth = req.headers.get("authorization") ?? undefined;
        const chosenAuth = envAuth || reqAuth ||
          (anonKey ? `Bearer ${anonKey}` : undefined);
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
            if (r.ok && d?.id) payload.assigned_agent_id = String(d.id);
          }
        } catch { /* noop */ }
      } else if (a) {
        payload.assigned_agent_id = a;
      }
    }
    const rest = new URL(
      `${supabaseUrl}/rest/v1/chat_conversations?id=eq.${
        encodeURIComponent(id)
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
    return new Response(JSON.stringify(Array.isArray(d) ? d[0] : d), {
      status: r.ok ? 200 : 502,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminConversations() {
  return null;
}
