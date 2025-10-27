import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { AdminDashboardService } from "../../../features/dashboard/domain/services/admin.dashboard.service.impl.ts";

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    // /home já exige 'system', então aqui retornamos 403 apenas por consistência
    if (!roles.has("system")) return new Response("Forbidden", { status: 403 });

    const url = new URL(req.url);
    const svc = new AdminDashboardService();
    const overview = await svc.getOverview({
      period: url.searchParams.get("period"),
      roles: [...roles],
      origin: `${url.protocol}//${url.host}`,
      cookie: req.headers.get("cookie"),
    });
    return new Response(JSON.stringify(overview), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminDashboard() {
  return null;
}
