import { type Handlers, type PageProps } from "../../deps.ts";
import { HomeView } from "../features/home/view/home.view.tsx";

interface HomeRouteData {
  count: number;
}

export const handler: Handlers<HomeRouteData> = {
  GET(req, ctx) {
    const url = new URL(req.url);
    const rawCount = Number(url.searchParams.get("count") ?? "0");
    const count = Number.isFinite(rawCount) ? Math.trunc(rawCount) : 0;

    return ctx.render({
      count,
    });
  },
};

export default function IndexRoute({ data }: PageProps<HomeRouteData>) {
  return <HomeView count={data.count} />;
}
