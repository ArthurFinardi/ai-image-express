import type { Handlers, PageProps } from "$fresh/server.ts";
import { loadHomeFeature } from "../features/home/index.ts";
import type {
  HomeSection,
  HomeViewModel,
} from "../features/home/view/home.model.ts";
import { HomePage } from "../features/home/index.ts";
import { getUserFromRequest } from "../features/auth/data/infra/session.server.ts";
import { loadProductsFeature } from "../features/products/index.ts";

export const handler: Handlers<HomeViewModel> = {
  async GET(req, ctx) {
    const user = await getUserFromRequest(req);
    if (!user) {
      const url = new URL(req.url);
      url.pathname = "/";
      return Response.redirect(url, 307);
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
    ];
    const section = allowed.includes(sectionParam as HomeSection)
      ? sectionParam as HomeSection
      : "dashboard";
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
      return ctx.render({ ...vm, section, productsVm });
    }
    return ctx.render({ ...vm, section });
  },
  async POST(req, ctx) {
    const user = await getUserFromRequest(req);
    if (!user) {
      const url = new URL(req.url);
      url.pathname = "/";
      return Response.redirect(url, 307);
    }
    const url = new URL(req.url);
    const section = url.searchParams.get("section");
    if (section !== "products") {
      return new Response("Not Found", { status: 404 });
    }
    const form = await req.formData();
    const action = String(form.get("action") ?? "");
    const { ProductsPanel } = await import("../features/products/index.ts");
    // Use service directly
    const { ProductsService } = await import(
      "../features/products/domain/products.service.ts"
    );
    const { createProductsRepository } = await import(
      "../features/products/data/products.repository.ts"
    );
    const service = new ProductsService(createProductsRepository());

    if (action === "products.create") {
      const title = String(form.get("title") ?? "");
      const price = Number(form.get("price") ?? 0);
      const product = await service.create({
        title,
        priceCents: Math.round(price * 100),
      });
      const next = new URL(req.url);
      next.searchParams.set("section", "products");
      next.searchParams.set("product", product.id);
      return Response.redirect(next, 303);
    }

    if (action === "products.update") {
      const id = String(form.get("id") ?? "");
      const title = form.get("title");
      const price = form.get("price");
      const payload: any = {};
      if (title != null) payload.title = String(title);
      if (price != null) payload.priceCents = Math.round(Number(price) * 100);
      await service.update(id, payload);
      const next = new URL(req.url);
      next.searchParams.set("section", "products");
      next.searchParams.set("product", id);
      return Response.redirect(next, 303);
    }

    if (action === "products.toggle") {
      const id = String(form.get("id") ?? form.get("product") ?? "");
      const current = await service.getById(id);
      if (current) {
        await service.toggleActive(id, !current.active);
      }
      const next = new URL(req.url);
      next.searchParams.set("section", "products");
      next.searchParams.set("product", id);
      return Response.redirect(next, 303);
    }

    return new Response("Bad Request", { status: 400 });
  },
};

export default function HomeRoute(props: PageProps<HomeViewModel>) {
  return <HomePage {...props.data} />;
}
