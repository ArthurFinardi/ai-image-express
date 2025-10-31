import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../../core/infra/auth/session.server.ts";
import { resolveFunctionsAuth } from "../../../../../../core/infra/api/config.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const { id } = ctx.params as { id: string };
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const newStatus = String((body as Record<string, unknown>)["status"] ?? "")
      .trim();
    const allowed = new Set([
      "queued",
      "processing",
      "waiting_customer",
      "qa",
      "delivered",
      "completed",
      "canceled",
    ]);
    if (!allowed.has(newStatus)) {
      return new Response(JSON.stringify({ error: "status inválido" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    if (!baseUrl || !authHeader) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }

    try {
      console.log("[admin][fulfillment] dispatch", {
        id,
        newStatus,
        hasAuth: Boolean(authHeader && authHeader.length > 0),
        baseUrl,
      });
    } catch (_e) {
      /* ignore log error */
    }

    const toProgress = (s: string): number => {
      const map: Record<string, number> = {
        queued: 0,
        processing: 20,
        waiting_customer: 40,
        qa: 60,
        delivered: 80,
        completed: 100,
        canceled: 0,
      } as const;
      return (map[s] ?? 0);
    };

    const res = await fetch(
      `${baseUrl}/order_request/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          authorization: authHeader,
        },
        body: JSON.stringify({
          fulfillmentStatus: newStatus,
          progress: toProgress(newStatus),
        }),
      },
    );

    const text = await res.text().catch(() => "");
    let data: Record<string, unknown> = {};
    try {
      data = text ? JSON.parse(text) as Record<string, unknown> : {};
    } catch {
      data = { raw: text };
    }
    try {
      console.log("[admin][fulfillment] response", {
        status: res.status,
        ok: res.ok,
        body: data,
      });
    } catch (_e) {
      /* ignore log error */
    }

    if (!res.ok) {
      const primary = (data as Record<string, unknown>)["error"] ??
        (data as Record<string, unknown>)["message"] ??
        (data as Record<string, unknown>)["raw"] ?? text;
      const errMsg = String((primary as string) || "Falha");
      return new Response(
        JSON.stringify({ error: errMsg }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminOrderFulfillment() {
  return null;
}
