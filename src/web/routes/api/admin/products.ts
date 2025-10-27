import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { ProductsService } from "../../../features/products/domain/services/products.service.impl.ts";
import { createProductsRepository } from "../../../features/products/data/repository/products.repository.ts";

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("product")) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim() || undefined;
    const page = url.searchParams.get("page");
    const pageSize = url.searchParams.get("pageSize");

    const service = new ProductsService(createProductsRepository());
    const items = await service.list({
      q,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      sort: "createdAt",
      order: "desc",
    });
    return new Response(JSON.stringify({ items }), {
      headers: { "content-type": "application/json" },
    });
  },

  async POST(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const roles = new Set((me.roles ?? []) as string[]);
    if (!roles.has("product")) {
      return new Response("Forbidden", { status: 403 });
    }

    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const title = String((body as Record<string, unknown>).title ?? "");
    const descriptionRaw = (body as Record<string, unknown>).description;
    const description = descriptionRaw == null ? null : String(descriptionRaw);
    // aceitar price (R$) ou priceCents
    const price = (body as Record<string, unknown>).price;
    const priceCentsRaw = (body as Record<string, unknown>).priceCents;
    const priceCents = priceCentsRaw != null
      ? Number(priceCentsRaw)
      : Math.round(Number(price ?? 0) * 100);

    const service = new ProductsService(createProductsRepository());
    try {
      const product = await service.create({
        title,
        description,
        priceCents,
      });
      return new Response(JSON.stringify({ ok: true, item: product }), {
        status: 201,
        headers: { "content-type": "application/json" },
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao criar";
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiAdminProducts() {
  return null;
}
