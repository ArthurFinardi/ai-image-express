import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";

export const handler: Handlers = {
  async POST(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    try {
      console.log("[admin][fulfillment][client]", body);
    } catch (_e) {
      /* ignore log error */
    }
    return new Response(null, { status: 204 });
  },
};

export default function ApiAdminFulfillmentClientLog() {
  return null;
}
