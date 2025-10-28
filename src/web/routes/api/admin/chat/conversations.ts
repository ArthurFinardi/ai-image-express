import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminConversationsService } from "../../../../features/chat/domain/services/admin.conversations.service.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(req.url);
    const svc = new AdminConversationsService();
    const items = await svc.list({
      limit: Number(url.searchParams.get("limit") ?? 30),
      archived: (url.searchParams.get("archived") ?? "false") === "true",
      status: (url.searchParams.get("status") ?? undefined) as
        | "open"
        | "pending"
        | "closed"
        | undefined,
      pinned:
        ((p) => (p === "true" ? true : p === "false" ? false : undefined))(
          url.searchParams.get("pinned") ?? undefined,
        ),
      assigned: (url.searchParams.get("assigned") ?? undefined) as
        | "me"
        | "none"
        | string
        | undefined,
      userEmail: url.searchParams.get("userEmail") ?? undefined,
      q: (url.searchParams.get("q") ?? undefined)?.trim(),
      currentUserEmail: user.email ?? null,
      currentUserId: user.id,
      reqAuth: req.headers.get("authorization"),
    });
    return new Response(JSON.stringify(items), {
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

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const payload: Record<string, unknown> = {};
    if ("title" in body) {
      payload.title = (body as Record<string, unknown>).title ?? null;
    }
    if ("pinned" in body) {
      payload.pinned = Boolean((body as Record<string, unknown>).pinned);
    }
    if ("archived" in body) {
      payload.archived = Boolean((body as Record<string, unknown>).archived);
    }
    if ("active" in body) {
      payload.active = Boolean((body as Record<string, unknown>).active);
    }
    if (
      "status" in body &&
      ["open", "pending", "closed"].includes(
        String((body as Record<string, unknown>).status),
      )
    ) payload.status = (body as Record<string, unknown>).status;
    if ("tags" in body) {
      try {
        const tags = Array.isArray((body as Record<string, unknown>).tags)
          ? ((body as Record<string, unknown>).tags as unknown[]).map((v) =>
            String(v)
          ).slice(0, 50)
          : [];
        payload.tags = tags;
      } catch { /* noop */ }
    }
    if ("assignedAgentId" in body) {
      payload.assigned_agent_id =
        (body as Record<string, unknown>).assignedAgentId ?? null;
    }
    if ("assigned" in body) {
      const a = String((body as Record<string, unknown>).assigned ?? "");
      if (a === "none") payload.assigned_agent_id = null;
      else if (a) payload.assigned_agent_id = a;
    }

    const svc = new AdminConversationsService();
    const data = await svc.update(id, payload);
    const ok = !(data && (data as Record<string, unknown>).error);
    return new Response(JSON.stringify(data), {
      status: ok ? 200 : 502,
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminConversations() {
  return null;
}
