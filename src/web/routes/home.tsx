import type { Handlers, PageProps } from "$fresh/server.ts";
import { loadHomeFeature } from "../features/home/index.ts";
import type {
  HomeSection,
  HomeViewModel,
} from "../features/home/presenter/model/home.model.ts";
import { HomePage } from "../features/home/index.ts";
import { getUserFromRequest } from "../../core/infra/auth/session.server.ts";
import { loadProductsFeature } from "../features/products/index.ts";
import { loadOrdersFeature } from "../features/orders/index.ts";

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
    if (section === "orders") {
      const q = url.searchParams.get("q") ?? undefined;
      const status = url.searchParams.get("status") ?? undefined;
      const fulfillmentStatus = url.searchParams.get("fulfillmentStatus") ??
        undefined;
      const orderId = url.searchParams.get("orderId") ?? undefined;
      const page = url.searchParams.get("page") ?? undefined;
      const pageSize = url.searchParams.get("pageSize") ?? undefined;
      const { vm: ordersVm } = await loadOrdersFeature({
        q: q ?? undefined,
        status: status ?? undefined,
        fulfillmentStatus: fulfillmentStatus ?? undefined,
        orderId: orderId ?? undefined,
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined,
      });
      return ctx.render({ ...vm, section, ordersVm });
    }
    return ctx.render({ ...vm, section });
  },
};

export default function HomeRoute(props: PageProps<HomeViewModel>) {
  return <HomePage {...props.data} />;
}
