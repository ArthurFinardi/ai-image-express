import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminOrdersRealtimeService } from "../../../../features/orders/domain/services/admin.orders.service.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }
    const svc = new AdminOrdersRealtimeService();
    return svc.stream(req);
  },
};

export default function ApiAdminOrdersStream() {
  return null;
}
