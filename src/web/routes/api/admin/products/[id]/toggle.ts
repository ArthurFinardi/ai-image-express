import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../../core/infra/auth/session.server.ts";
import { ProductsService } from "../../../../../features/products/domain/services/products.service.impl.ts";
import { createProductsRepository } from "../../../../../features/products/data/repository/products.repository.ts";

export const handler: Handlers = {
  async PATCH(req, ctx) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("product")) {
      return new Response("Forbidden", { status: 403 });
    }

    const { id } = ctx.params as { id: string };
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const payload = await req.json().catch(
      () => ({} as Record<string, unknown>),
    );
    const active = Boolean((payload as Record<string, unknown>).active);
    const service = new ProductsService(createProductsRepository());
    try {
      await service.toggleActive(id, active);
      const item = await service.getById(id);
      return new Response(JSON.stringify({ ok: true, item }), {
        headers: { "content-type": "application/json" },
      });
    } catch (_e) {
      return new Response(JSON.stringify({ error: "Falha ao atualizar" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAdminProductToggle() {
  return null;
}
