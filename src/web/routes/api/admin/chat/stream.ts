import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { AdminPresenceService } from "../../../../features/chat/domain/services/admin.presence.service.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("service")) {
      return new Response("Forbidden", { status: 403 });
    }

    const svc = new AdminPresenceService();
    return svc.stream(req);
  },
};

export default function ApiAdminChatStream() {
  return null;
}
