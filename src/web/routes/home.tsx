import type { Handlers, PageProps } from "$fresh/server.ts";
import { loadHomeFeature } from "../features/home/index.ts";
import type {
  HomeSection,
  HomeViewModel,
} from "../features/home/presenter/model/home.model.ts";
import { HomePage } from "../features/home/index.ts";
import { getUserFromRequest } from "../../core/infra/auth/session.server.ts";
import { loadProductsFeature } from "../features/products/index.ts";

export const handler: Handlers<HomeViewModel> = {
  async GET(req, ctx) {
    const user = await getUserFromRequest(req);
    if (!user) {
      const url = new URL(req.url);
      url.pathname = "/";
      return Response.redirect(url, 307);
    }
    const roles = new Set((user.roles ?? []) as string[]);
    // Regra: somente quem tem role 'system' acessa /home
    if (!roles.has("system")) {
      const next = new URL(req.url);
      next.search = "";
      // Se não possui role 'chat', direciona para /site; caso contrário, para /
      next.pathname = roles.has("chat") ? "/" : "/site";
      return Response.redirect(next, 307);
    }
    const { vm } = await loadHomeFeature();
    const url = new URL(req.url);
    const sectionParam = url.searchParams.get("section") ?? "dashboard";
    const allowed: HomeSection[] = [
      "dashboard",
      "orders",
      "chat",
      "settings",
      "products",
      "users",
    ];
    const section = allowed.includes(sectionParam as HomeSection)
      ? sectionParam as HomeSection
      : "dashboard";
    // Regras de acesso por seção
    const sectionRoleMap: Record<HomeSection, string | null> = {
      dashboard: null, // já passou por 'system'
      chat: "service",
      products: "product",
      orders: "orders",
      settings: "configs",
      users: "user",
    };
    const needed = sectionRoleMap[section];
    if (needed && !roles.has(needed)) {
      const next = new URL(req.url);
      next.pathname = "/home";
      next.searchParams.delete("section");
      return Response.redirect(next, 307);
    }
    const accept = (req.headers.get("accept") ?? "").toLowerCase();
    const wantsJson = accept.includes("application/json");
    if (section === "products") {
      const q = url.searchParams.get("q") ?? undefined;
      const page = url.searchParams.get("page") ?? undefined;
      const pageSize = url.searchParams.get("pageSize") ?? undefined;
      const product = url.searchParams.get("product") ?? undefined;
      const { vm: productsVm } = await loadProductsFeature({
        q: q ?? undefined,
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined,
        product: product ?? undefined,
      });
      if (wantsJson && product) {
        // Responder somente detalhes para islands
        return new Response(
          JSON.stringify({ item: productsVm.selected ?? null }),
          { headers: { "content-type": "application/json" } },
        );
      }
      if (wantsJson && !product) {
        return new Response(
          JSON.stringify({ items: productsVm.items ?? [] }),
          { headers: { "content-type": "application/json" } },
        );
      }
      return ctx.render({ ...vm, section, productsVm });
    }
    return ctx.render({ ...vm, section });
  },
  async POST(req, _ctx) {
    const user = await getUserFromRequest(req);
    if (!user) {
      const url = new URL(req.url);
      url.pathname = "/";
      return Response.redirect(url, 307);
    }
    const roles = new Set((user.roles ?? []) as string[]);
    // Somente 'system' pode efetuar ações em /home
    if (!roles.has("system")) {
      const next = new URL(req.url);
      next.search = "";
      next.pathname = roles.has("chat") ? "/" : "/site";
      return Response.redirect(next, 307);
    }
    const url = new URL(req.url);
    const section = url.searchParams.get("section");
    if (section !== "products") {
      return new Response("Not Found", { status: 404 });
    }
    // Requer role específica para a seção "products"
    if (!roles.has("product")) {
      const next = new URL(req.url);
      next.pathname = "/home";
      next.searchParams.delete("section");
      return Response.redirect(next, 307);
    }
    const form = await req.formData();
    const action = String(form.get("action") ?? "");
    // Use service directly
    const { ProductsService } = await import(
      "../features/products/domain/services/products.service.impl.ts"
    );
    const { createProductsRepository } = await import(
      "../features/products/data/repository/products.repository.ts"
    );
    const service = new ProductsService(createProductsRepository());

    const accept = (req.headers.get("accept") ?? "").toLowerCase();
    const wantsJson = accept.includes("application/json");

    if (action === "products.create") {
      const title = String(form.get("title") ?? "");
      const descriptionRaw = form.get("description");
      const description = descriptionRaw != null
        ? String(descriptionRaw)
        : undefined;
      const price = Number(form.get("price") ?? 0);
      const product = await service.create({
        title,
        description: description ?? null,
        priceCents: Math.round(price * 100),
      });
      if (wantsJson) {
        const item = {
          id: product.id,
          title: product.title,
          priceCents: product.priceCents,
          active: product.active,
        };
        return new Response(JSON.stringify({ ok: true, item }), {
          headers: { "content-type": "application/json" },
          status: 201,
        });
      } else {
        const next = new URL(req.url);
        next.searchParams.set("section", "products");
        return Response.redirect(next, 303);
      }
    }

    if (action === "products.update") {
      const id = String(form.get("id") ?? "");
      const title = form.get("title");
      const price = form.get("price");
      const descriptionRaw = form.get("description");
      const payload: {
        title?: string;
        priceCents?: number;
        description?: string | null;
      } = {};
      if (title != null) payload.title = String(title);
      if (descriptionRaw !== null) payload.description = String(descriptionRaw);
      if (price != null) payload.priceCents = Math.round(Number(price) * 100);
      await service.update(id, payload);
      if (wantsJson) {
        const updated = await service.getById(id);
        if (!updated) {
          return new Response(JSON.stringify({ ok: false }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }
        const item = {
          id: updated.id,
          title: updated.title,
          priceCents: updated.priceCents,
          active: updated.active,
        };
        return new Response(JSON.stringify({ ok: true, item }), {
          headers: { "content-type": "application/json" },
        });
      } else {
        const next = new URL(req.url);
        next.searchParams.set("section", "products");
        next.searchParams.set("product", id);
        return Response.redirect(next, 303);
      }
    }

    if (action === "products.toggle") {
      const id = String(form.get("id") ?? form.get("product") ?? "");
      const current = await service.getById(id);
      if (current) {
        await service.toggleActive(id, !current.active);
      }
      if (wantsJson) {
        const updated = await service.getById(id);
        if (!updated) {
          return new Response(JSON.stringify({ ok: false }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }
        const item = {
          id: updated.id,
          title: updated.title,
          priceCents: updated.priceCents,
          active: updated.active,
        };
        return new Response(JSON.stringify({ ok: true, item }), {
          headers: { "content-type": "application/json" },
        });
      } else {
        const next = new URL(req.url);
        next.searchParams.set("section", "products");
        next.searchParams.set("product", id);
        return Response.redirect(next, 303);
      }
    }

    return new Response("Bad Request", { status: 400 });
  },
};

export default function HomeRoute(props: PageProps<HomeViewModel>) {
  return <HomePage {...props.data} />;
}
