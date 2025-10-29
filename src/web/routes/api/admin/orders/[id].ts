import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { createOrdersRepository } from "../../../../features/orders/data/repository/orders.repository.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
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

    const repo = createOrdersRepository();
    const order = await repo.getById(id);
    if (!order) {
      return new Response(JSON.stringify({ error: "Pedido não encontrado" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
    const [items, logs] = await Promise.all([
      repo.getItemsByOrder(id),
      repo.logsForOrder(id),
    ]);
    return new Response(
      JSON.stringify({ order, items, logs }),
      { headers: { "content-type": "application/json" } },
    );
  },
};

export default function ApiAdminOrderById() {
  return null;
}
