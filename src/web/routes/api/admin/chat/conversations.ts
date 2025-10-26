import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    if (!user) return new Response("Unauthorized", { status: 401 });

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
    const q = url.searchParams.get("q") ?? undefined; // title ilike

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
    rest.searchParams.set("select", "*");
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
    if (q && q.trim()) {
      rest.searchParams.set("title", `ilike.*${q.trim()}*`);
    }
    rest.searchParams.append("order", "pinned.desc");
    rest.searchParams.append("order", "last_message_at.desc.nullsfirst");
    rest.searchParams.append("order", "created_at.desc");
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
    if (!user) return new Response("Unauthorized", { status: 401 });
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
