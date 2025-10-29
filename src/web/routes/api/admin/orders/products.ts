import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import { ProductsService } from "../../../../features/products/domain/services/products.service.impl.ts";
import { createProductsRepository } from "../../../../features/products/data/repository/products.repository.ts";

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("orders") && !roles.has("system")) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim() || undefined;
    const svc = new ProductsService(createProductsRepository());
    const items = await svc.list({
      q,
      page: 1,
      pageSize: 50,
      sort: "createdAt",
      order: "desc",
    });
    const minimal = items.map((p) => ({
      id: p.id,
      title: p.title,
      priceCents: p.priceCents,
    }));
    return new Response(JSON.stringify({ items: minimal }), {
      headers: { "content-type": "application/json" },
      status: 200,
    });
  },
};

export default function ApiAdminOrdersProducts() {
  return null;
}
