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
    const allowed = new Set(["paid", "canceled", "failed", "refunded"]);
    if (!allowed.has(newStatus)) {
      return new Response(JSON.stringify({ error: "status inválido" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const { baseUrl, authHeader } = resolveFunctionsAuth(null);
    const secret =
      (typeof Deno !== "undefined" && Deno.env.get("PAYMENT_EVENTS_SECRET")) ??
        "";
    if (!baseUrl) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }

    try {
      console.log("[admin][payment] dispatch", {
        id,
        newStatus,
        hasSecret: Boolean(secret && secret.length > 0),
        hasAuth: Boolean(authHeader && authHeader.length > 0),
        baseUrl,
      });
    } catch (_e) {
      /* ignore log error */
    }

    const res = await fetch(
      `${baseUrl}/order_request/events/payments/order_status`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          ...(secret ? { "x-payments-signature": secret } : {}),
          ...(authHeader ? { authorization: authHeader } : {}),
        },
        body: JSON.stringify({
          orderRequestId: id,
          chargeId: "manual-ui",
          newStatus,
          invoiceUrl: null,
          occurredAt: new Date().toISOString(),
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
      console.log("[admin][payment] response", {
        status: res.status,
        ok: res.ok,
        body: data,
      });
    } catch (_e) {
      /* ignore log error */
    }
    if (!res.ok) {
      // propagar mensagem mais clara quando a Edge responder texto simples
      const primary = (data as Record<string, unknown>)["error"] ??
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

export default function ApiAdminOrderPayment() {
  return null;
}
