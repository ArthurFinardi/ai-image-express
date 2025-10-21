import type { Handlers, PageProps } from "$fresh/server.ts";
import { loadHomeFeature } from "../features/home/index.ts";
import type {
  HomeSection,
  HomeViewModel,
} from "../features/home/view/home.model.ts";
import { HomePage } from "../features/home/index.ts";
import { getUserFromRequest } from "../features/auth/data/infra/session.server.ts";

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
    const allowed: HomeSection[] = ["dashboard", "orders", "chat", "settings"];
    const section = allowed.includes(sectionParam as HomeSection)
      ? sectionParam as HomeSection
      : "dashboard";
    return ctx.render({ ...vm, section });
  },
};

export default function HomeRoute(props: PageProps<HomeViewModel>) {
  return <HomePage {...props.data} />;
}
