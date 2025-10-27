import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { ProductsService } from "../../../../features/products/domain/services/products.service.impl.ts";
import { createProductsRepository } from "../../../../features/products/data/repository/products.repository.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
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
    const service = new ProductsService(createProductsRepository());
    const item = await service.getById(id);
    if (!item) {
      return new Response(JSON.stringify({ error: "Produto não encontrado" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ item }), {
      headers: { "content-type": "application/json" },
    });
  },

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
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const payload: Record<string, unknown> = {};
    if ("title" in body) {
      payload.title = (body as Record<string, unknown>).title;
    }
    if ("description" in body) {
      payload.description = (body as Record<string, unknown>).description;
    }
    if ("priceCents" in body) {
      payload.priceCents = Number((body as Record<string, unknown>).priceCents);
    }
    if ("price" in body && !("priceCents" in body)) {
      const price = Number((body as Record<string, unknown>).price);
      if (Number.isFinite(price)) payload.priceCents = Math.round(price * 100);
    }
    const service = new ProductsService(createProductsRepository());
    try {
      const updated = await service.update(
        id,
        payload as unknown as {
          title?: string;
          description?: string | null;
          priceCents?: number;
          active?: boolean;
        },
      );
      return new Response(JSON.stringify({ ok: true, item: updated }), {
        headers: { "content-type": "application/json" },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao atualizar";
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAdminProductById() {
  return null;
}
