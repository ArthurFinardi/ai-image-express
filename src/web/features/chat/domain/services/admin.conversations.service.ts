import {
  resolveFunctionsAuth,
  resolveSupabaseRest,
} from "../../../../../core/infra/api/config.ts";
import { createAdminConversationsRepository } from "../../data/repository/admin.conversations.repository.ts";

export interface ListParams {
  limit?: number;
  archived?: boolean;
  status?: "open" | "pending" | "closed";
  pinned?: boolean;
  assigned?: "me" | "none" | string; // userId
  userEmail?: string;
  q?: string;
  currentUserEmail?: string | null;
  currentUserId?: string | null;
  reqAuth?: string | null;
}

export class AdminConversationsService {
  private readonly repo = createAdminConversationsRepository();

  async list(params: ListParams): Promise<unknown[]> {
    const { supabaseUrl, serviceKey } = resolveSupabaseRest();
    if (!supabaseUrl || !serviceKey) return [];
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    // Embed última mensagem (1) para cada conversa
    rest.searchParams.set(
      "select",
      "*,messages:chat_conversation_messages(content,created_at,sender_role),reads:chat_conversation_reads(last_seen_at,user_id)",
    );
    rest.searchParams.set("active", "eq.true");
    rest.searchParams.set("archived", `eq.${Boolean(params.archived)}`);
    if (
      params.status && ["open", "pending", "closed"].includes(params.status)
    ) {
      rest.searchParams.set("status", `eq.${params.status}`);
    }
    if (typeof params.pinned === "boolean") {
      rest.searchParams.set("pinned", `eq.${params.pinned}`);
    }

    // Resolve user by email (filter created_by_user_id)
    if (params.userEmail) {
      const { baseUrl, authHeader } = resolveFunctionsAuth(
        params.reqAuth ?? null,
      );
      if (baseUrl && authHeader) {
        try {
          const r = await fetch(
            `${baseUrl}/user/by-email?email=${
              encodeURIComponent(params.userEmail)
            }`,
            {
              headers: {
                authorization: authHeader,
                "content-type": "application/json",
              },
            },
          );
          const d = await r.json().catch(() => ({} as Record<string, unknown>));
          if (r.ok && d && (d as Record<string, unknown>).id) {
            rest.searchParams.set(
              "created_by_user_id",
              `eq.${String((d as Record<string, unknown>).id)}`,
            );
          }
        } catch { /* noop */ }
      }
    }

    // assigned filter
    if (params.assigned) {
      if (params.assigned === "none") {
        rest.searchParams.set("assigned_agent_id", "is.null");
      } else if (params.assigned === "me") {
        const { baseUrl, authHeader } = resolveFunctionsAuth(
          params.reqAuth ?? null,
        );
        try {
          const email = params.currentUserEmail ?? undefined;
          if (email && baseUrl && authHeader) {
            const r = await fetch(
              `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
              {
                headers: {
                  authorization: authHeader,
                  "content-type": "application/json",
                },
              },
            );
            const d = await r.json().catch(
              () => ({} as Record<string, unknown>),
            );
            if (r.ok && d && (d as Record<string, unknown>).id) {
              rest.searchParams.set(
                "assigned_agent_id",
                `eq.${String((d as Record<string, unknown>).id)}`,
              );
            }
          }
        } catch { /* noop */ }
      } else {
        rest.searchParams.set("assigned_agent_id", `eq.${params.assigned}`);
      }
    }

    // Busca unificada (q) — replica das regras originais
    if (params.q) {
      const raw = params.q.trim();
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
        const emailLike = (emailPref ? raw.slice(1) : raw).trim();
        if (emailLike) {
          const looksFullEmail = /.+@.+\..+/.test(emailLike);
          let ids: string[] = [];
          if (looksFullEmail) {
            const { baseUrl, authHeader } = resolveFunctionsAuth(
              params.reqAuth ?? null,
            );
            if (baseUrl && authHeader) {
              try {
                const r = await fetch(
                  `${baseUrl}/user/by-email?email=${
                    encodeURIComponent(emailLike)
                  }`,
                  {
                    headers: {
                      authorization: authHeader,
                      "content-type": "application/json",
                    },
                  },
                );
                const d = await r.json().catch(() => ({}));
                if (r.ok && d && (d as Record<string, unknown>)["id"]) {
                  ids.push(String((d as Record<string, unknown>)["id"]));
                }
              } catch { /* noop */ }
            }
          }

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
                    (u && typeof u === "object")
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
            rest.searchParams.set(
              "id",
              "eq.00000000-0000-0000-0000-000000000000",
            );
          }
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
            const map: Record<string, number> = {
              janeiro: 0,
              fevereiro: 1,
              marco: 2,
              março: 2,
              abril: 3,
              maio: 4,
              junho: 5,
              julho: 6,
              agosto: 7,
              setembro: 8,
              outubro: 9,
              novembro: 10,
              dezembro: 11,
            };
            const mi = map[monName];
            if (mi >= 0 && mi <= 11) {
              handledDate = true;
              setOrRange([buildMonthRange(y, mi)]);
            }
          }
        }
      }
    }

    // Ordenação e limites
    rest.searchParams.append("order", "pinned.desc");
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
    rest.searchParams.set("messages.order", "created_at.desc");
    rest.searchParams.set("messages.limit", "1");
    // Embed de leituras (read receipts) do agente atual
    if (params.currentUserId) {
      rest.searchParams.set("reads.user_id", `eq.${params.currentUserId}`);
    }
    rest.searchParams.set("reads.order", "last_seen_at.desc");
    rest.searchParams.set("reads.limit", "1");
    rest.searchParams.set("limit", String(params.limit ?? 30));

    return await this.repo.listByUrl(rest, { serviceKey });
  }

  async update(id: string, payload: Record<string, unknown>): Promise<unknown> {
    const { supabaseUrl, serviceKey } = resolveSupabaseRest();
    if (!supabaseUrl || !serviceKey) {
      return { error: "Configuração REST ausente" };
    }
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversations`);
    rest.searchParams.set("id", `eq.${encodeURIComponent(id)}`);
    return await this.repo.updateByUrl(rest, payload, { serviceKey });
  }
}
