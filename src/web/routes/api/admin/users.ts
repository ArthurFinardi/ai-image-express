import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { AdminUsersService } from "../../../features/users/domain/services/admin.users.service.impl.ts";
import { createAdminUsersRepository } from "../../../features/users/data/repository/admin.users.repository.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("user")) return new Response("Forbidden", { status: 403 });

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim() || undefined;
    const limitStr = url.searchParams.get("limit") ?? undefined;
    const limit = limitStr != null ? Number(limitStr) : undefined;
    const svc = new AdminUsersService(createAdminUsersRepository());
    const list = await svc.list({ q, limit });
    return new Response(JSON.stringify(list), {
      headers: { "content-type": "application/json" },
      status: 200,
    });
  },
};

export default function ApiAdminUsers() {
  return null;
}
